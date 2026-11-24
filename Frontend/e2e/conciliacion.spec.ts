import { expect, test, type Page } from "@playwright/test"
import { createRequire } from "node:module"
import { demoPassword, reiniciarDatos } from "./fixtures"
import { buildApp } from "../../Backend/src/app"
import { hashPassword } from "../../Backend/src/security/crypto"
import { SecurityRepository } from "../../Backend/src/security/repository"
import { SecurityService } from "../../Backend/src/security/service"
import { LocalSecurityPool } from "../../Backend/scripts/local-security-db"
import { initializeDevelopmentFixture, seedDevelopmentFixture } from "../../Backend/scripts/development-fixture"

// Módulo Conciliación contra la API real (SQL 028 en PGlite): historial, asistente, detalle, reemplazo y reportes.
const backendRequire = createRequire(new URL("../../Backend/package.json", import.meta.url))
const { PGlite } = backendRequire("@electric-sql/pglite") as typeof import("../../Backend/node_modules/@electric-sql/pglite/dist/index.js")
const { btree_gist } = backendRequire("@electric-sql/pglite/contrib/btree_gist") as typeof import("../../Backend/node_modules/@electric-sql/pglite/dist/contrib/btree_gist.js")
let db: InstanceType<typeof PGlite>
let app: Awaited<ReturnType<typeof buildApp>>
let apiBase: string
let hash: string

test.beforeAll(async () => {
  db = new PGlite({ extensions: { btree_gist } })
  await initializeDevelopmentFixture(db)
  hash = await hashPassword(await demoPassword())
  const service = await SecurityService.create(new SecurityRepository(new LocalSecurityPool(db)), "testing-secret-with-at-least-thirty-two-bytes", { async sendReset() {} })
  app = await buildApp({ nodeEnv: "test", host: "127.0.0.1", port: 0, corsOrigins: ["http://localhost:5184"], bodyLimit: 1048576, exposeErrors: false }, {
    security: { service, secureCookie: false, sameSite: "lax", allowedOrigins: ["http://localhost:5184"], rateLimitMax: 1000 },
  })
  apiBase = (await app.listen({ host: "127.0.0.1", port: 0 })).replace("127.0.0.1", "localhost")
})
test.afterAll(async () => { try { await app?.close() } finally { await db?.close() } })
test.beforeEach(async ({ page }) => {
  // El historial de conciliaciones es inmutable (triggers BEFORE TRUNCATE): se omiten solo en este reinicio (B62).
  await reiniciarDatos(db)
  await seedDevelopmentFixture(db, hash)
  await db.query("INSERT INTO cuentas_bancarias(junta_id,tipo,alias) VALUES($1,$2,$3)", [1, "caja", "Caja de prueba"])
  await page.route("http://localhost:3101/**", route => route.continue({ url: route.request().url().replace("http://localhost:3101", apiBase) }))
})

async function entrar(page: Page, user = "demo.admin_a") {
  await page.goto("/login")
  await page.getByLabel("Usuario o correo").fill(user)
  await page.getByLabel("Contraseña", { exact: true }).fill(await demoPassword())
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click()
  await page.getByRole("button", { name: "Entrar a Demo Junta A", exact: true }).click()
}

/** Recorre el asistente con la caja hasta el último paso, escribiendo el arqueo indicado. */
async function asistenteHastaConfirmar(page: Page, arqueo: string) {
  const siguiente = page.getByRole("button", { name: "Siguiente", exact: true })
  await expect(page.getByRole("heading", { level: 1, name: "Nueva conciliación", exact: true })).toBeVisible()
  const cuenta = page.getByRole("combobox", { name: "Cuenta", exact: true })
  if (!(await cuenta.textContent())?.includes("Caja de prueba")) {
    await cuenta.click()
    await page.getByRole("option", { name: /Caja de prueba/ }).click()
  }
  // Si el periodo no continúa el último cierre, el asistente ofrece la fecha correcta.
  const sugerida = page.getByRole("button", { name: /^Empezar el / })
  await expect(siguiente.or(sugerida).first()).toBeVisible()
  if (await sugerida.isVisible()) await sugerida.click()
  await expect(siguiente).toBeEnabled()
  await siguiente.click()
  await expect(page.getByRole("heading", { name: "¿Con cuánto empezamos?" })).toBeVisible()
  await siguiente.click()
  await expect(page.getByText("No hay pagos pendientes de verificar en el periodo.")).toBeVisible()
  await siguiente.click()
  await expect(page.getByRole("heading", { name: "Movimientos del periodo" })).toBeVisible()
  await siguiente.click()
  // La caja se concilia con el efectivo contado (arqueo); sin escribirlo no se avanza.
  await expect(siguiente).toBeDisabled()
  await page.getByRole("textbox", { name: /Efectivo contado \(arqueo\)/ }).fill(arqueo)
  await siguiente.click()
  await expect(page.getByRole("heading", { name: "Revisa antes de conciliar" })).toBeVisible()
}

test("Conciliación: caja con arqueo, detalle real, reemplazo explícito e historial", async ({ page }) => {
  await entrar(page)
  await page.goto("/finanzas/conciliacion?junta=1")
  await expect(page.getByRole("heading", { level: 1, name: "Conciliación", exact: true })).toBeVisible()
  await expect(page.getByText("Sin conciliaciones")).toBeVisible()
  await expect(page.getByText("Datos de ejemplo")).toHaveCount(0)

  await page.getByRole("link", { name: "Nueva conciliación" }).click()
  await asistenteHastaConfirmar(page, "0.00")
  const generar = page.waitForResponse(r => r.url().endsWith("/juntas/1/conciliaciones") && r.request().method() === "POST")
  await page.getByRole("button", { name: "Conciliar", exact: true }).click()
  const creada = await generar
  expect(creada.status()).toBe(201)
  expect(creada.request().headers()["idempotency-key"]).toMatch(/^[0-9a-f-]{36}$/)
  const primera = (await creada.json()) as { conciliacionId: string }

  // Detalle con el reporte auxiliar en el orden acordado y la caja que cuadra.
  await expect(page).toHaveURL(new RegExp(`/finanzas/conciliacion/${primera.conciliacionId}$`))
  await expect(page.getByRole("heading", { level: 1, name: /Conciliación del/ })).toBeVisible()
  await expect(page.getByText("Vigente", { exact: true })).toBeVisible()
  const encabezados = await page.getByRole("table").last().getByRole("columnheader").allTextContents()
  expect(encabezados).toEqual(["Banco", "Cuenta", "Fecha", "Concepto", "Debe", "Haber", "Saldo"])
  await expect(page.getByText("Totales del reporte")).toBeVisible()

  // Volver a generar exige confirmar el reemplazo de la vigente.
  await page.getByRole("link", { name: "Volver a generar" }).click()
  await asistenteHastaConfirmar(page, "0.00")
  const confirmar = page.getByRole("checkbox", { name: new RegExp(`Reemplazar la conciliación vigente n.º ${primera.conciliacionId}`) })
  await expect(confirmar).toBeChecked()
  const reemplazo = page.waitForResponse(r => r.url().endsWith("/juntas/1/conciliaciones") && r.request().method() === "POST")
  await page.getByRole("button", { name: "Conciliar", exact: true }).click()
  expect((await reemplazo).status()).toBe(201)
  expect(JSON.parse((await reemplazo).request().postData() ?? "{}").reemplazaId).toBe(primera.conciliacionId)

  await page.getByRole("link", { name: "Historial de conciliaciones" }).click()
  await expect(page.getByRole("row").filter({ hasText: "Reemplazada" })).toHaveCount(1)
  await expect(page.getByRole("row").filter({ hasText: "Vigente" })).toHaveCount(1)
})

test("Conciliación: un primer cierre que deja movimientos fuera se explica en claro y sugiere desde cuándo empezar", async ({ page }) => {
  await entrar(page)
  // La caja ya tiene un movimiento anterior al día elegido y ninguna conciliación: el servidor responde «movimientos_previos».
  const cuenta = (await db.query<{ cuenta_id: number }>("SELECT cuenta_id FROM cuentas_bancarias WHERE alias='Caja de prueba'")).rows[0]!.cuenta_id
  const categoria = (await db.query<{ categoria_id: number }>("INSERT INTO categorias_financieras(nombre,tipo) VALUES('Ingreso de prueba','ingreso') RETURNING categoria_id")).rows[0]!.categoria_id
  const usuario = (await db.query<{ usuario_id: number }>("SELECT usuario_id FROM usuarios WHERE usuario='demo.admin_a'")).rows[0]!.usuario_id
  await db.query("INSERT INTO movimientos(categoria_id,cuenta_id,fecha,monto,descripcion,usuario_id) VALUES($1,$2,'2026-09-15',100,'Movimiento antiguo',$3)", [categoria, cuenta, usuario])
  await page.goto("/finanzas/conciliacion/nueva?junta=1&desde=2026-11-01&hasta=2026-11-20")
  await page.getByRole("combobox", { name: "Cuenta", exact: true }).click()
  await page.getByRole("option", { name: /Caja de prueba/ }).click()
  await expect(page.getByText(/aún no tiene ninguna conciliación y ya tiene movimientos desde el/)).toBeVisible()
  // Nunca el código técnico del servidor.
  await expect(page.getByText("movimientos_previos")).toHaveCount(0)
  const sugerida = page.getByRole("button", { name: /^Empezar el / })
  await expect(sugerida).toBeVisible()
  await expect(page.getByRole("button", { name: "Siguiente", exact: true })).toBeDisabled()
  await sugerida.click()
  await expect(page.getByLabel("Desde")).toHaveValue("2026-09-15")
  await expect(page.getByText(/aún no tiene ninguna conciliación/)).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Siguiente", exact: true })).toBeEnabled()
})

test("Conciliación: los pagos pendientes bloquean el asistente y no hay opción de dejarlos fuera", async ({ page }) => {
  await entrar(page)
  // La previa real ya se prueba en Backend; aquí se fuerza un pago pendiente para comprobar el bloqueo en la interfaz.
  await page.route("http://localhost:3101/juntas/1/conciliaciones/previa?**", async route => {
    const real = await route.fetch({ url: route.request().url().replace("http://localhost:3101", apiBase) })
    const cuerpo = await real.json()
    cuerpo.pagosPorVerificar = [{ pagoId: "7", numeroRecibo: "R-000007", fecha: cuerpo.cuentas[0]?.siguienteDesde ?? "2026-11-01", abonado: "Abonado de prueba", metodo: "transferencia", monto: "150.00" }]
    await route.fulfill({ response: real, json: cuerpo })
  })
  await page.goto("/finanzas/conciliacion/nueva?junta=1")
  const siguiente = page.getByRole("button", { name: "Siguiente", exact: true })
  await page.getByRole("combobox", { name: "Cuenta", exact: true }).click()
  await page.getByRole("option", { name: /Caja de prueba/ }).click()
  const sugerida = page.getByRole("button", { name: /^Empezar el / })
  await expect(siguiente.or(sugerida).first()).toBeVisible()
  if (await sugerida.isVisible()) await sugerida.click()
  await siguiente.click()
  await siguiente.click()
  await expect(page.getByRole("cell", { name: "R-000007" })).toBeVisible()
  await expect(siguiente).toBeDisabled()
  await expect(page.getByText("Verifica los pagos pendientes y vuelve a revisar.")).toBeVisible()
  await expect(page.getByText(/dejarlos fuera/i)).toHaveCount(0)
})

test("Conciliación: el superadministrador consulta pero no genera; los reportes no inventan ceros", async ({ page }) => {
  await entrar(page, "demo.root")
  await page.goto("/finanzas/conciliacion?junta=1")
  await expect(page.getByRole("heading", { level: 1, name: "Conciliación", exact: true })).toBeVisible()
  await expect(page.getByRole("link", { name: "Nueva conciliación" })).toHaveCount(0)
  await page.getByRole("tab", { name: "Reportes" }).click()
  await expect(page.getByRole("heading", { name: "Indicadores clave" })).toBeVisible()
  // Sin conciliaciones no hay meses con cobertura completa: los indicadores quedan «No disponible» con su motivo.
  await expect(page.getByText("No disponible").first()).toBeVisible()
  await page.goto("/finanzas/conciliacion/nueva?junta=1")
  await expect(page.getByRole("alert")).toContainText("El superadministrador no genera conciliaciones")
})
