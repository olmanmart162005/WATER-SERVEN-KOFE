import { test, expect, type Page, type APIRequestContext } from "@playwright/test"
import { readFile } from "node:fs/promises"
import { randomUUID } from "node:crypto"
import {demoPassword, irA} from "./fixtures"

const apiBase = "http://localhost:3101"
async function opcion(page: Page, nombre: string, item: string) {
  await page.getByRole("button", { name: `Opciones de ${nombre}`, exact: true }).click()
  await page.getByRole("menuitem", { name: item, exact: true }).click()
}
const unique = () => `Prueba ${randomUUID().slice(0, 8)}`
const password = demoPassword
async function signIn(page: Page, user = "demo.admin_a") {
  await page.goto("/login")
  await page.getByLabel("Usuario o correo").fill(user)
  await page.getByLabel("Contraseña", { exact: true }).fill(await password())
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click()
  await expect(page).toHaveURL(/\/juntas$/)
  await expect(page.getByRole("button", { name: "Entrar a Demo Junta A", exact: true })).toBeVisible()
}
async function catalogos(page: Page) {
  await page.getByRole("button", { name: "Entrar a Demo Junta A", exact: true }).click()
  await irA(page, "Catálogos", "Sectores")
  await expect(page.getByRole("button", { name: "Nuevo sector", exact: true }).first()).toBeEnabled()
  await expect(page.getByText("Cargando catálogos…", { exact: true })).toHaveCount(0)
}
async function token(request: APIRequestContext) {
  const response = await request.post(`${apiBase}/auth/login`, { headers: { Origin: "http://localhost:5184" }, data: { login: "demo.root", password: await password() } })
  expect(response.status()).toBe(200)
  return (await response.json()).accessToken as string
}
async function sector(request: APIRequestContext, access: string, junta: number, nombre: string) {
  const response = await request.post(`${apiBase}/juntas/${junta}/sectores`, { headers: { Authorization: `Bearer ${access}` }, data: { nombre } })
  expect(response.status(), await response.text()).toBe(201)
}

test("V29: sector/calle persisten y un error conserva el formulario para reintentar", async ({ page }) => {
  const nombre = unique(), calle = unique()
  await signIn(page)
  await catalogos(page)
  await page.getByRole("button", { name: "Nuevo sector", exact: true }).first().click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Nombre del sector").fill(nombre)
  await page.route("**/juntas/1/sectores", route => route.request().method() === "POST" ? route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "Fallo de prueba al guardar" } }) }) : route.continue())
  await dialog.getByRole("button", { name: "Crear sector", exact: true }).click()
  await expect(dialog.getByRole("alert")).toContainText("Fallo de prueba")
  await expect(dialog.getByLabel("Nombre del sector")).toHaveValue(nombre)
  await page.unroute("**/juntas/1/sectores")
  await dialog.getByRole("button", { name: "Crear sector", exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole("row").filter({ hasText: nombre })).toBeVisible()
  await irA(page, "Catálogos", "Calles")
  await page.getByRole("button", { name: "Nueva calle", exact: true }).first().click()
  await dialog.getByLabel("Nombre de la calle").fill(calle)
  await expect(dialog.getByRole("button", { name: "Crear calle", exact: true })).toBeDisabled()
  await dialog.getByRole("combobox").click()
  await page.getByRole("option", { name: nombre, exact: true }).click()
  await dialog.getByRole("button", { name: "Crear calle", exact: true }).click()
  await expect(dialog).toBeHidden()
  const row = page.getByRole("row").filter({ hasText: calle })
  await expect(row).toContainText(nombre)
  await row.getByRole("button", { name: `Desactivar ${calle}`, exact: true }).click()
  await expect(row).toContainText("Inactiva")
  await page.reload()
  await expect(page.getByText("Cargando catálogos…", { exact: true })).toHaveCount(0)
  await expect(page.getByRole("row").filter({ hasText: calle })).toContainText("Inactiva")
})

test("V29/V30/V31: tipo y tarifa inicial se guardan y una nueva tarifa cierra la anterior", async ({ page }) => {
  const nombre = unique()
  const year = new Date().getFullYear()
  await signIn(page)
  await catalogos(page)
  await irA(page, "Catálogos", "Tipos de tarifa")
  await page.getByRole("button", { name: "Nuevo tipo", exact: true }).first().click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Nombre", { exact: false }).fill(nombre)
  await dialog.getByRole("switch", { name: "Requiere cisterna", exact: true }).click()
  await dialog.getByLabel("Tarifa mensual").fill("110.50")
  await dialog.getByLabel("Vigente desde").fill(`${year}-01-01`)
  await dialog.getByRole("button", { name: "Crear tipo", exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole("row").filter({ hasText: nombre })).toContainText("110.50")
  await page.getByRole("row").filter({ hasText: nombre }).getByRole("button", { name: `Editar ${nombre}`, exact: true }).click()
  await expect(dialog.getByRole("switch", { name: "Requiere cisterna", exact: true })).toBeChecked()
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click()
  await irA(page, "Catálogos", "Tarifas")
  await page.getByRole("radio", { name: new RegExp(nombre) }).click()
  await page.getByRole("button", { name: "Nueva tarifa", exact: true }).first().click()
  await dialog.getByLabel("Monto mensual").fill("222.00")
  await dialog.getByLabel("Vigente desde").fill(`${year + 1}-01-01`)
  await dialog.getByRole("button", { name: "Crear tarifa", exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole("table").getByRole("row").filter({ hasText: "110.50" })).toContainText(`31/12/${year}`)
  await expect(page.getByRole("table").getByRole("row").filter({ hasText: "222.00" })).toContainText("Programada")
  await page.reload()
  await irA(page, "Catálogos", "Tipos de tarifa")
  await expect(page.getByRole("row").filter({ hasText: nombre })).toContainText("110.50")
})

test("V29: superadmin crea junta, edita datos/configuracion y cambia estado", async ({ page }) => {
  const nombre = unique()
  await signIn(page, "demo.root")
  await page.getByRole("button", { name: "Nueva junta", exact: true }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Nombre de la junta").fill(nombre)
  await dialog.getByRole("button", { name: "Crear junta", exact: true }).click()
  await expect(dialog).toBeHidden()
  await page.getByLabel("Buscar junta").fill(nombre)
  await opcion(page, nombre, "Editar datos")
  await dialog.getByLabel("Dirección").fill("Dirección persistida")
  await dialog.getByRole("button", { name: "Guardar cambios", exact: true }).click()
  await expect(dialog).toBeHidden()
  await opcion(page, nombre, "Configurar")
  await dialog.getByLabel("Costo de reconexión").fill("230.50")
  await dialog.getByLabel("Día de vencimiento mensual").fill("27")
  await dialog.getByRole("button", { name: "Guardar configuración", exact: true }).click()
  await expect(dialog).toBeHidden()
  await page.reload()
  await page.getByLabel("Buscar junta").fill(nombre)
  await opcion(page, nombre, "Editar datos")
  await expect(dialog.getByLabel("Dirección")).toHaveValue("Dirección persistida")
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click()
  await opcion(page, nombre, "Configurar")
  await expect(dialog.getByLabel("Costo de reconexión")).toHaveValue("230.50")
  await expect(dialog.getByLabel("Multa por inasistencia")).toHaveCount(0)
  await expect(dialog.getByLabel("Reposición de talonario")).toHaveCount(0)
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click()
  await opcion(page, nombre, "Desactivar junta")
  await expect(page.getByRole("button", { name: `Entrar a ${nombre}`, exact: true })).toBeDisabled()
  await opcion(page, nombre, "Activar junta")
  await expect(page.getByRole("button", { name: `Entrar a ${nombre}`, exact: true })).toBeEnabled()
})

test("V14/V29: cambiar junta descarta catalogos previos mientras espera la respuesta", async ({ page, request }) => {
  const access = await token(request), nombreA = unique(), nombreB = unique()
  await sector(request, access, 1, nombreA)
  await sector(request, access, 2, nombreB)
  await signIn(page, "demo.root")
  await catalogos(page)
  await expect(page.getByRole("row").filter({ hasText: nombreA })).toBeVisible()
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  await page.route("**/juntas/2/sectores", async route => { await gate; await route.continue() })
  try {
    await page.getByRole("button", { name: "Cambiar de junta", exact: true }).click()
    await page.getByRole("menuitem", { name: "Demo Junta B", exact: true }).click()
    await expect(page.getByText("Cargando catálogos…", { exact: true })).toBeVisible()
    await expect(page.getByRole("row").filter({ hasText: nombreA })).toHaveCount(0)
    release()
    await expect(page.getByRole("row").filter({ hasText: nombreB })).toBeVisible()
    await expect(page.getByRole("row").filter({ hasText: nombreA })).toHaveCount(0)
  } finally { release() }
})

test("V29: bitacora real filtra, pagina y exporta sin registros ficticios", async ({ page, request }) => {
  const access = await token(request)
  for (let index = 0; index < 27; index++) await sector(request, access, 1, unique())
  await signIn(page)
  await page.getByRole("button", { name: "Entrar a Demo Junta A", exact: true }).click()
  await page.getByRole("link", { name: "Bitácora", exact: true }).click()
  await expect(page.getByRole("table")).toBeVisible()
  // Una sola lista de acciones, agrupada por tipo y en texto legible (no el código).
  // Al elegir la acción se filtra solo (sin botón de «Filtrar»).
  const response = page.waitForResponse(r => r.url().includes("/juntas/1/bitacora?") && r.url().includes("accion=CREAR_SECTOR"))
  await page.getByRole("combobox", { name: "Acción de bitácora" }).click()
  await page.getByRole("option", { name: "Sector creado", exact: true }).click()
  await response
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(16)
  await expect(page.getByText("m.reyes", { exact: true })).toHaveCount(0)
  await page.getByRole("button", { name: "Siguiente", exact: true }).click()
  await expect(page.getByText(/^Página 2 de \d+$/)).toBeVisible()
  await expect(page.getByText("Cargando bitácora…", { exact: true })).toHaveCount(0)
  await page.getByRole("button", { name: "Anterior", exact: true }).click()
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(16)
  const downloading = page.waitForEvent("download")
  await page.getByRole("button", { name: "Exportar página", exact: true }).click()
  const download = await downloading
  const csv = await readFile((await download.path())!, "utf8")
  expect(csv.replace(/^\uFEFF/, "").split("\n")[0]).toBe('"Fecha y hora","Persona","Correo","Roles","Junta","Acción","Categoría","Módulo","Descripción","Tabla","Registro","IP"')
  expect(csv).toMatch(/"Sector creado","Creación","Catálogos","Sector n\.º \d+\.[^"]*","sectores"/)
  expect(csv).not.toContain("m.reyes")
  await page.getByRole("table").getByRole("row").filter({ hasText: "Sector creado" }).first().click()
  await expect(page.getByRole("dialog")).toContainText("Catálogos")
  await expect(page.getByRole("dialog")).toContainText("Sector creado")
})

test("V4/V29: rol sin administracion no entra a catalogos ni bitacora", async ({ page }) => {
  await signIn(page, "demo.tesorero")
  await expect(page.getByRole("button", { name: "Nueva junta", exact: true })).toHaveCount(0)
  await page.getByRole("button", { name: "Entrar a Demo Junta A", exact: true }).click()
  await expect(page.getByRole("link", { name: "Catálogos", exact: true })).toHaveCount(0)
  await expect(page.getByRole("link", { name: "Bitácora", exact: true })).toHaveCount(0)
  await expect(page.getByRole("link", { name: "Calendario", exact: true })).toHaveCount(0)
  for (const path of ["/catalogos?junta=1", "/bitacora?junta=1", "/calendario?junta=1"]) {
    await page.goto(path)
    await expect(page.getByRole("alert")).toContainText("No tenés permisos")
  }
})
