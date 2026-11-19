import { test,expect,type Page,type APIRequestContext } from '@playwright/test'
import {randomUUID} from 'node:crypto'
import { demoPassword, aviso } from "./fixtures"
const base='http://localhost:3101'
async function token(request:APIRequestContext,user='demo.admin_a'){
  const result=await request.post(`${base}/auth/login`,{data:{login:user,password:await demoPassword()}})
  expect(result.ok()).toBeTruthy();return (await result.json()).accessToken as string
}
async function enter(page:Page,user='demo.admin_a'){
  await page.goto('/login');await page.getByLabel('Usuario o correo').fill(user)
  await page.getByLabel('Contraseña',{exact:true}).fill(await demoPassword())
  await page.getByRole('button',{name:'Iniciar sesión',exact:true}).click()
  await page.getByRole('button',{name:'Entrar a Demo Junta A',exact:true}).click()
  await page.getByRole('link',{name:'Roles y permisos',exact:true}).click()
  await expect(page.getByText('Cargando roles…')).toHaveCount(0)
}
test('matriz real conserva edición ante fallo y concede acceso parcial después de iniciar sesión',async({page,request,browser})=>{
  await enter(page)
  await page.getByRole('button',{name:'Editar rol Administrador demo',exact:true}).click()
  await expect(page.getByRole('button',{name:'Guardar rol',exact:true})).toBeDisabled()
  await expect(page.getByText(/Este rol es de solo lectura/)).toBeVisible()
  await page.getByRole('button',{name:'Cancelar',exact:true}).click()
  await page.getByRole('button',{name:'Nuevo rol',exact:true}).click()
  const code=`lector_${randomUUID().slice(0,8)}`
  // M-06: el código técnico ya no se pide; el servidor lo deriva del nombre.
  await expect(page.getByLabel('Código del rol',{exact:true})).toHaveCount(0)
  await page.getByLabel('Nombre del rol',{exact:true}).fill(code)
  const checkbox=page.getByRole('checkbox',{name:'abonados.ver',exact:true})
  await checkbox.focus();await page.keyboard.press('Space');await expect(checkbox).toBeChecked()
  await page.route('**/roles/*/permisos',route=>route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({error:{code:'CONFLICT',message:'Conflicto de prueba'}})}))
  await page.getByRole('button',{name:'Guardar rol',exact:true}).click()
  await expect(page.getByRole('alert')).toHaveText('Conflicto de prueba')
  await expect(checkbox).toBeChecked();await expect(page.getByLabel('Nombre del rol',{exact:true})).toHaveValue(code)
  await page.unroute('**/roles/*/permisos')
  await page.getByRole('button',{name:'Guardar rol',exact:true}).click()
  await expect(aviso(page,"Rol guardado")).toBeVisible()
  const access=await token(request),headers={Authorization:`Bearer ${access}`}
  const roles=await (await request.get(`${base}/juntas/1/roles`,{headers})).json()
  const role=roles.find((r:{name:string})=>r.name===code)
  expect(role.permissions).toEqual(['abonados.ver'])
  const username=`parcial_${randomUUID().slice(0,8)}`,temporary='Temporal.E2E.2026!',password='Definitiva.E2E.2026!'
  const created=await request.post(`${base}/juntas/1/usuarios`,{headers,data:{dni:String(8300000000000n+BigInt(Date.now()%100000000000)),username,email:`${username}@example.test`,firstName:'Lector',lastName:'Parcial',password:temporary,roleIds:[role.id]}})
  expect(created.status()).toBe(201)
  const login=await request.post(`${base}/auth/login`,{data:{login:username,password:temporary}})
  const session=await login.json()
  expect((await request.post(`${base}/auth/change-password`,{headers:{Authorization:`Bearer ${session.accessToken}`},data:{currentPassword:temporary,newPassword:password}})).ok()).toBeTruthy()
  const context=await browser.newContext(),reader=await context.newPage()
  try{
    await reader.goto('/login');await reader.getByLabel('Usuario o correo').fill(username);await reader.getByLabel('Contraseña',{exact:true}).fill(password)
    await reader.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await reader.getByRole('button',{name:'Entrar a Demo Junta A',exact:true}).click()
    await expect(reader.getByRole('link',{name:'Usuarios',exact:true})).toHaveCount(0)
    await expect(reader.getByRole('link',{name:'Roles y permisos',exact:true})).toHaveCount(0)
    await reader.goto('/abonados?junta=1');await expect(reader.getByRole('heading',{name:'Abonados y conexiones',exact:true})).toBeVisible()
    await expect(reader.getByRole('button',{name:'Nuevo abonado',exact:true})).toHaveCount(0)
  }finally{await context.close()}
})
test('M-05 el drawer de roles pregunta antes de descartar cambios, incluidos permisos marcados',async({page})=>{
  await enter(page)
  await page.getByRole('button',{name:'Nuevo rol',exact:true}).click()
  const dialog=page.getByRole('dialog'),confirmacion=page.getByRole('alertdialog')
  await dialog.getByRole('button',{name:'Cancelar',exact:true}).click()
  await expect(dialog).toBeHidden()
  await expect(confirmacion).toHaveCount(0)
  await page.getByRole('button',{name:'Nuevo rol',exact:true}).click()
  const checkbox=page.getByRole('checkbox',{name:'abonados.ver',exact:true})
  await checkbox.focus();await page.keyboard.press('Space');await expect(checkbox).toBeChecked()
  await page.keyboard.press('Escape')
  await expect(confirmacion).toContainText('¿Descartar los cambios?')
  await confirmacion.getByRole('button',{name:'Seguir editando',exact:true}).click()
  await expect(checkbox).toBeChecked()
  await dialog.getByRole('button',{name:'Cancelar',exact:true}).click()
  await confirmacion.getByRole('button',{name:'Descartar cambios',exact:true}).click()
  await expect(dialog).toBeHidden()
})

test('cambio de junta descarta matriz y drawer accesible en cuatro anchos y ambos temas',async({page},testInfo)=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await enter(page,'demo.root')
  await page.getByRole('button',{name:'Nuevo rol',exact:true}).click()
  await page.getByLabel('Nombre del rol',{exact:true}).fill('No conservar entre juntas')
  await page.getByRole('button',{name:'Cancelar',exact:true}).click()
  await page.getByRole('alertdialog').getByRole('button',{name:'Descartar cambios',exact:true}).click()
  await page.getByRole('button',{name:'Cambiar de junta',exact:true}).click()
  await page.getByRole('menuitem',{name:'Demo Junta B',exact:true}).click()
  await expect(page).toHaveURL(/junta=2/)
  await expect(page.getByText('Cargando roles…')).toHaveCount(0)
  await page.getByRole('button',{name:'Nuevo rol',exact:true}).click()
  await expect(page.getByLabel('Nombre del rol',{exact:true})).toHaveValue('')
  for(const theme of ['light','dark'])for(const width of [375,768,1024,1440]){
    await page.setViewportSize({width,height:900})
    await page.evaluate(theme=>document.documentElement.classList.toggle('dark',theme==='dark'),theme)
    await expect(page.getByRole('button',{name:'Guardar rol',exact:true})).toBeVisible()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    await page.screenshot({path:testInfo.outputPath(`roles-${theme}-${width}.png`),animations:'disabled'})
  }
})
test('permisos no poseídos deshabilitados y rechazo real del servidor al forzar asignación',async({page,request})=>{
  const root=await token(request,'demo.root'),headers={Authorization:`Bearer ${root}`}
  const roles=await (await request.get(`${base}/juntas/1/roles`,{headers})).json()
  const admin=roles.find((r:{code:string})=>r.code==='admin_j1')
  const original=admin.permissions as string[]
  expect((await request.put(`${base}/roles/${admin.id}/permisos`,{headers,data:{permisos:original.filter(p=>p!=='finanzas.ver')}})).ok()).toBeTruthy()
  try{
    await enter(page)
    await page.getByRole('button',{name:'Nuevo rol',exact:true}).click()
    await expect(page.getByRole('checkbox',{name:'finanzas.ver (no posees este permiso)',exact:true})).toBeDisabled()
    const access=await token(request)
    const response=await request.put(`${base}/roles/3/permisos`,{headers:{Authorization:`Bearer ${access}`},data:{permisos:['finanzas.ver']}})
    expect(response.status()).toBe(403)
  }finally{expect((await request.put(`${base}/roles/${admin.id}/permisos`,{headers,data:{permisos:original}})).ok()).toBeTruthy()}
})
