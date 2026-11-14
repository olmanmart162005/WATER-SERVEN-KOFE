import {test,expect,type Page,type APIRequestContext} from "@playwright/test"
import {randomUUID} from "node:crypto"
import {demoPassword,aviso} from "./fixtures"

const apiBase="http://localhost:3101"
const nombre=()=>`Calendario ${randomUUID().slice(0,8)}`
const fechas=()=>{const hoy=new Date();const prefix=`${hoy.getFullYear()}-${String(hoy.getMonth()+1).padStart(2,"0")}`;return {desde:`${prefix}-01`,hasta:`${prefix}-07`}}
async function login(page:Page,user="demo.admin_a"){
 await page.goto("/login");await page.getByLabel("Usuario o correo").fill(user);await page.getByLabel("Contraseña",{exact:true}).fill(await demoPassword());await page.getByRole("button",{name:"Iniciar sesión",exact:true}).click();await expect(page).toHaveURL(/\/juntas$/)
 await page.getByRole("button",{name:"Entrar a Demo Junta A",exact:true}).click();await page.getByRole("link",{name:"Calendario",exact:true}).click();await expect(page.getByRole("heading",{name:"Calendario de distribución",exact:true})).toBeVisible()
}
async function rootToken(request:APIRequestContext){const r=await request.post(`${apiBase}/auth/login`,{headers:{Origin:"http://localhost:5184"},data:{login:"demo.root",password:await demoPassword()}});expect(r.status()).toBe(200);return (await r.json()).accessToken as string}
async function seedSector(request:APIRequestContext,token:string,junta:number,nombre:string){const r=await request.post(`${apiBase}/juntas/${junta}/sectores`,{headers:{Authorization:`Bearer ${token}`},data:{nombre}});expect(r.status()).toBe(201);return (await r.json()).sectorId as number}

test("V29/V32/V33: programa, conserva error, edita/cancela y genera ciclo sin duplicados",async({page,request})=>{
 test.slow() // 17 s en local (la más larga): en el CI, 2–3 veces más lento, rozaba el límite de 45 s
 const sector=nombre(),token=await rootToken(request),rango=fechas()
 await seedSector(request,token,1,sector);await login(page)
 await page.getByRole("button",{name:"Nuevo turno",exact:true}).click()
 const dialog=page.getByRole("dialog")
 await dialog.getByRole("combobox",{name:"Sector",exact:true}).click();await page.getByRole("option",{name:sector,exact:true}).click()
 await dialog.getByLabel("Fecha del turno").fill(rango.desde);await dialog.getByLabel("Hora de inicio",{exact:true}).fill("18:00");await dialog.getByLabel("Hora de finalización").fill("19:00");await dialog.getByLabel("Observaciones").fill("Turno manual verificable")
 await page.route("**/juntas/1/calendario",route=>route.request().method()==="POST"?route.fulfill({status:500,json:{error:{code:"INTERNAL_ERROR",message:"Fallo de prueba del calendario"}}}):route.continue())
 await dialog.getByRole("button",{name:"Crear turno",exact:true}).click();await expect(dialog.getByRole("alert")).toContainText("Fallo de prueba");await expect(dialog.getByLabel("Observaciones")).toHaveValue("Turno manual verificable")
 await page.unroute("**/juntas/1/calendario");await dialog.getByRole("button",{name:"Crear turno",exact:true}).click();await expect(dialog).toBeHidden()
 const evento=page.getByRole("button",{name:new RegExp(sector)}),detalle=page.getByRole("dialog",{name:/Turno de/})
 await evento.click();await expect(detalle).toContainText("Turno manual verificable")
 await detalle.getByRole("button",{name:/Editar turno/}).click();await dialog.getByLabel("Observaciones").fill("Observación persistida");await dialog.getByRole("button",{name:"Guardar turno",exact:true}).click();await expect(dialog).toBeHidden()
 await page.reload();await evento.click();await expect(detalle).toContainText("Observación persistida")
 await detalle.getByRole("button",{name:/Cancelar turno/}).click();await dialog.getByRole("button",{name:"Confirmar cancelación",exact:true}).click();await expect(dialog).toBeHidden()
 await evento.click();await expect(detalle).toContainText("Cancelada");await expect(detalle.getByRole("button",{name:/Editar turno/})).toBeDisabled();await expect(detalle.getByRole("button",{name:/Cancelar turno/})).toBeDisabled();await page.keyboard.press("Escape");await expect(detalle).toBeHidden()
 await page.getByRole("button",{name:"Configurar distribución",exact:true}).click();await dialog.getByLabel("Días del ciclo").fill("30");await dialog.getByLabel("Horas por turno").fill("1.00");await dialog.getByLabel("Fecha base",{exact:true}).fill(rango.desde);await dialog.getByRole("button",{name:"Guardar ciclo",exact:true}).click();await expect(dialog).toBeHidden()
 await page.getByRole("button",{name:"Generar turnos",exact:true}).click();await dialog.getByLabel("Desde",{exact:true}).fill(rango.desde);await dialog.getByLabel("Hasta",{exact:true}).fill(rango.hasta);await dialog.getByRole("button",{name:"Generar turnos",exact:true}).click();await expect(dialog).toBeHidden();await expect(aviso(page,"Generación completada")).toContainText("1 turnos nuevos")
 await expect(aviso(page,"1 turnos nuevos")).toHaveCount(0,{timeout:20_000})
 await page.getByRole("button",{name:"Generar turnos",exact:true}).click();await dialog.getByLabel("Desde",{exact:true}).fill(rango.desde);await dialog.getByLabel("Hasta",{exact:true}).fill(rango.hasta);await dialog.getByRole("button",{name:"Generar turnos",exact:true}).click();await expect(aviso(page,"0 turnos nuevos")).toBeVisible();await expect(dialog).toBeHidden()
})

test("V14/V32: cambio de junta oculta el calendario anterior mientras carga el siguiente",async({page,request})=>{
 const token=await rootToken(request),a=nombre(),b=nombre(),rango=fechas()
 for(const [junta,label] of [[1,a],[2,b]] as const){const sectorId=await seedSector(request,token,junta,label);const r=await request.post(`${apiBase}/juntas/${junta}/calendario`,{headers:{Authorization:`Bearer ${token}`},data:{sectorId,fecha:rango.desde,horaInicio:"20:00",horaFin:"21:00"}});expect(r.status()).toBe(201)}
 await login(page,"demo.root");await expect(page.getByRole("button",{name:new RegExp(a)})).toBeVisible()
 let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve})
 await page.route("**/juntas/2/calendario?*",async route=>{await gate;await route.continue()})
 try{await page.getByRole("button",{name:"Cambiar de junta",exact:true}).click();await page.getByRole("menuitem",{name:"Demo Junta B",exact:true}).click();await expect(page.getByText("Cargando calendario…",{exact:true})).toBeVisible();await expect(page.getByRole("button",{name:new RegExp(a)})).toHaveCount(0);release();await expect(page.getByRole("button",{name:new RegExp(b)})).toBeVisible()}finally{release()}
})
