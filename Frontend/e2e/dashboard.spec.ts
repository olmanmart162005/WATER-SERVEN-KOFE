import { test, expect, type Page } from "@playwright/test"
import { createRequire } from "node:module"
import { demoPassword, irA, reiniciarDatos } from "./fixtures"
import { buildApp } from "../../Backend/src/app"
import { hashPassword } from "../../Backend/src/security/crypto"
import { SecurityRepository } from "../../Backend/src/security/repository"
import { SecurityService } from "../../Backend/src/security/service"
import { LocalSecurityPool } from "../../Backend/scripts/local-security-db"
import { initializeDevelopmentFixture, seedDevelopmentFixture } from "../../Backend/scripts/development-fixture"
import { seedConexion } from "../../Backend/test/cobros-fixture"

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
  await reiniciarDatos(db)
  await seedDevelopmentFixture(db, hash)
  await page.route("http://localhost:3101/**", route => route.continue({ url: route.request().url().replace("http://localhost:3101", apiBase) }))
})

async function entrar(page: Page, user = "demo.admin_a") {
  await page.goto("/login")
  await page.getByLabel("Usuario o correo").fill(user)
  await page.getByLabel("Contraseña", { exact: true }).fill(await demoPassword())
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click()
  await page.getByRole("button", { name: "Entrar a Demo Junta A", exact: true }).click()
  await page.goto("/dashboard?junta=1")
}

async function sembrar() {
  const a = await seedConexion(db, { juntaId: 1, codigo: "DASH-1", mesesVencidos: 3, nombre: "Ana Dashboard" })
  const b = await seedConexion(db, { juntaId: 1, codigo: "DASH-2", mesesVencidos: 4, nombre: "Beto Dashboard" })
  await db.query("UPDATE conexiones SET estado='suspendida' WHERE conexion_id=$1", [b.conexionId])
  const calle = (await db.query<{ id: number }>("INSERT INTO calles(sector_id,nombre) VALUES($1,'Calle Dashboard') RETURNING calle_id AS id", [a.sectorId])).rows[0]!
  await db.query("UPDATE conexiones SET calle_id=$2 WHERE conexion_id=$1", [a.conexionId, calle.id])
  const c = await seedConexion(db, { juntaId: 1, codigo: "DASH-3", mesesVencidos: 0 })
  // Pagos reales y cuadrados; pendiente sí cuenta, rechazado y anulado no cuentan.
  for (const [dia, monto, estado] of [[1, "110.10", "no_requerida"], [2, "30.25", "pendiente"], [2, "888.00", "rechazado"], [2, "999.00", "anulado"]]) {
    await db.exec("BEGIN")
    const cargo = (await db.query<{ id: number }>(`INSERT INTO cargos(junta_id,conexion_id,tipo,monto,fecha_emision,fecha_vencimiento,usuario_id)
      VALUES(1,$1,'multa',$2::numeric,fn_hoy(),fn_hoy()+30,2) RETURNING cargo_id AS id`, [c.conexionId, monto])).rows[0]!
    const pago = (await db.query<{ id: number }>(`INSERT INTO pagos(conexion_id,numero_recibo,fecha_pago,total,metodo,referencia_comprobante,usuario_id,estado_verificacion)
      VALUES($1,$2,date_trunc('month',fn_hoy())::date+$3::int-1,$4::numeric,'transferencia','REF',2,$5) RETURNING pago_id AS id`,
      [c.conexionId, `D-${monto}`, dia, monto, estado === "anulado" || estado === "rechazado" ? "pendiente" : estado])).rows[0]!
    await db.query("INSERT INTO pago_detalle(pago_id,conexion_id,cargo_id,monto_aplicado) VALUES($1,$2,$3,$4::numeric)", [pago.id, c.conexionId, cargo.id, monto])
    await db.exec("COMMIT")
    if (estado === "rechazado") await db.query("UPDATE pagos SET estado_verificacion='rechazado',verificado_por=2,verificado_en=now() WHERE pago_id=$1", [pago.id])
    if (estado === "anulado") await db.query("UPDATE pagos SET estado='anulado',anulado_por=2,anulado_en=now(),motivo_anulacion='Prueba' WHERE pago_id=$1", [pago.id])
  }
}

test("Dashboard: cifras y gráfico reales, traducciones y acceso a suspensión en Abonados", async ({ page }) => {
  await sembrar()
  await entrar(page)
  const cifra = (nombre: string) => page.getByRole("group", { name: nombre, exact: true }).locator("p").nth(1)
  await expect(page.locator('[data-slot="card"]')).toHaveCount(0)
  // El Dashboard se abre desde el menú lateral y queda marcado como la pantalla actual.
  await expect(page.getByRole("link", { name: "Dashboard", exact: true })).toHaveAttribute("aria-current", "page")
  await expect(cifra("Abonados")).toHaveText("3")
  await expect(cifra("Conexiones morosas")).toHaveText("2")
  await expect(cifra("Deben suspenderse")).toHaveText("1")
  await expect(cifra("Deuda en mensualidades")).toContainText("700.00")
  await expect(page.getByRole("row").filter({ hasText: "DASH-2" })).toContainText("Suspendida")
  await expect(page.getByRole("row").filter({ hasText: "DASH-2" })).toContainText("Ya suspendida")
  await expect(page.getByRole("row").filter({ hasText: "DASH-2" }).getByRole("cell").nth(2)).toHaveText("—")
  const fila = page.getByRole("row").filter({ hasText: "DASH-1" })
  await expect(fila).toContainText("Calle Dashboard")
  await expect(fila).toContainText("Activa")
  await expect(fila).toContainText("Debe suspenderse")
  await expect(page.getByText(/Pagos registrados \(incluye pendientes de verificar\)/)).toBeVisible()
  const grafico = page.locator('[data-slot="chart"]')
  await expect(grafico.locator(".recharts-area-curve")).toBeVisible()
  // El eje puede omitir etiquetas por espacio; recorrer los puntos por teclado
  // comprueba los datos trazados y su tooltip sin depender de esa presentación.
  const lienzo = grafico.getByRole("application")
  await lienzo.focus()
  for (const [indice, total] of [[0, "110.10"], [1, "30.25"]] as const) {
    if (indice > 0) await lienzo.press("ArrowRight")
    await expect(grafico.locator(".recharts-tooltip-wrapper")).toContainText(total)
    await expect(grafico.locator(".recharts-tooltip-wrapper")).not.toContainText("888.00")
    await expect(grafico.locator(".recharts-tooltip-wrapper")).not.toContainText("999.00")
  }
  await fila.getByRole("button", { name: "Suspender", exact: true }).click()
  await expect(page).toHaveURL(/\/abonados\?mora=suspender&junta=1/)
  await page.getByRole("button", { name: "Acciones de la conexión DASH-1", exact: true }).click(); await page.getByRole("menuitem", { name: "Suspender conexión", exact: true }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
})


test("Dashboard: pendientes de hoy con su enlace y las cifras llevan a Abonados", async ({ page }) => {
  await sembrar()
  await entrar(page)
  const pendientes = page.getByRole("region", { name: "Pendientes de hoy" })
  await expect(pendientes).toContainText("1 pago por verificar")
  await expect(pendientes.getByRole("link", { name: /Verificar pagos/ })).toHaveAttribute("href", /\/cobros\/verificar/)
  await expect(pendientes).toContainText("1 conexión a suspender por mora")
  await expect(pendientes.getByRole("link", { name: /Ver en Abonados/ })).toHaveAttribute("href", /\/abonados\?mora=suspender/)
  await expect(pendientes.getByRole("link", { name: /Generar mensualidades|Asignar tarifa/ }).first()).toBeVisible()
  await expect(pendientes).toContainText("No hay reclamos abiertos")
  await page.getByRole("group", { name: "Conexiones morosas", exact: true }).getByRole("link").click()
  await expect(page).toHaveURL(/\/abonados\?mora=mora/)
  await expect(page.getByRole("row").filter({ hasText: "DASH-1" })).toBeVisible()
})

test("M-01 menú y títulos: nombres comprensibles (Generar mensualidades, Cierre de cuentas, Destino contable)", async ({ page }) => {
  await sembrar()
  await entrar(page, "demo.root")
  await irA(page, "Cobros", "Generar mensualidades")
  await expect(page.getByRole("heading", { level: 1, name: "Generar mensualidades", exact: true })).toBeVisible()
  await expect(page.getByText("Cobros · Generar mensualidades", { exact: true })).toBeVisible()
  await irA(page, "Finanzas", "Cierre de cuentas")
  await expect(page.getByRole("heading", { level: 1, name: "Cierre de cuentas", exact: true })).toBeVisible()
  await irA(page, "Finanzas", "Categorías y destino contable")
  await expect(page.getByRole("heading", { level: 1, name: "Categorías y destino contable", exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Destino de los cargos", exact: true }).click()
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Destino contable de los cargos", exact: true })).toBeVisible()
  // Los nombres técnicos anteriores ya no aparecen en el menú.
  for (const viejo of ["Emisión masiva", "Saldos de corte", "Categorías y mapeo"]) await expect(page.getByRole("link", { name: viejo, exact: true })).toHaveCount(0)
})

test("Dashboard: el selector de mes cambia solo los pagos y pide ?mes= al servidor", async ({ page }) => {
  await sembrar()
  await entrar(page)
  await expect(page.getByRole("group", { name: "Abonados", exact: true })).toContainText("3")
  const consulta = page.waitForResponse(r => /\/dashboard\?/.test(r.url()) && /^\d{4}-\d{2}$/.test(new URL(r.url()).searchParams.get("mes") ?? ""))
  await page.getByRole("combobox", { name: "Mes de los pagos" }).click()
  await page.getByRole("option").nth(1).click()
  expect((await consulta).status()).toBe(200)
  await expect(page.getByText("Sin pagos registrados", { exact: true })).toBeVisible()
  await expect(page.getByRole("group", { name: "Abonados", exact: true })).toContainText("3")
})

test("V14 Dashboard: cambiar junta descarta tarjetas, gráfico y tabla antes de responder", async ({ page }) => {
  await sembrar()
  await entrar(page, "demo.root")
  await expect(page.getByText("DASH-1", { exact: true })).toBeVisible()
  let liberar!: () => void
  const pendiente = new Promise<void>(resolve => { liberar = resolve })
  let retenida!: () => void
  const interceptada = new Promise<void>(resolve => { retenida = resolve })
  await page.route("**/juntas/2/dashboard**", async route => { retenida(); await pendiente; await route.fallback() })
  try {
    await page.getByRole("button", { name: "Cambiar de junta", exact: true }).click()
    await page.getByRole("option", { name: "Demo Junta B", exact: true }).click()
    await interceptada
    await expect(page.getByRole("status").filter({ hasText: "Cargando el dashboard" })).toBeVisible()
    await expect(page.getByText("DASH-1", { exact: true })).toHaveCount(0)
    await expect(page.getByRole("group", { name: "Abonados", exact: true })).toHaveCount(0)
    await expect(page.locator('[data-slot="chart"]')).toHaveCount(0)
  } finally { liberar() }
  await expect(page.getByText("Sin pagos registrados", { exact: true })).toBeVisible()
  await expect(page.getByText("Sin conexiones morosas", { exact: true })).toBeVisible()
})

test("V4 Dashboard: sin cobros.ver muestra aviso y hace cero peticiones", async ({ page }) => {
  const peticiones: string[] = []
  page.on("request", r => { if (r.resourceType() !== "document" && /\/juntas\/\d+\/dashboard/.test(r.url())) peticiones.push(r.url()) })
  await entrar(page, "demo.tesorero")
  await expect(page.getByRole("alert")).toContainText("No tienes permisos para ver el dashboard")
  expect(peticiones).toEqual([])
  await expect(page.locator('[data-slot="chart"]')).toHaveCount(0)
})

test("Dashboard: fallo recuperable y vacío real sin cifras ficticias", async ({ page }) => {
  const patron = "**/juntas/1/dashboard**"
  await page.route(patron, route => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "Dashboard temporalmente no disponible" } }) }))
  await entrar(page)
  await expect(page.getByRole("alert")).toContainText("Dashboard temporalmente no disponible")
  await expect(page.getByRole("group", { name: "Abonados", exact: true })).toHaveCount(0)
  await page.unroute(patron)
  const respuesta = page.waitForResponse(r => /\/juntas\/1\/dashboard/.test(r.url()))
  await page.getByRole("button", { name: "Reintentar", exact: true }).click()
  expect((await respuesta).status()).toBe(200)
  await expect(page.getByText("Sin pagos registrados", { exact: true })).toBeVisible()
  await expect(page.getByText("Sin conexiones morosas", { exact: true })).toBeVisible()
  await expect(page.getByRole("group", { name: "Abonados", exact: true }).locator("p").nth(1)).toHaveText("0")
  await expect(page.getByRole("button", { name: "Suspender", exact: true })).toHaveCount(0)
})

test("Dashboard: cobros.ver sin cobros.suspender no ofrece suspender", async ({ page }) => {
  await sembrar()
  // Se cambia el rol antes del login, sin invalidar una sesión de navegador.
  await db.exec("DELETE FROM roles_permisos WHERE rol_id=2 AND permiso_id=(SELECT permiso_id FROM permisos WHERE codigo='cobros.suspender')")
  await entrar(page)
  await expect(page.getByText("DASH-1", { exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: "Suspender", exact: true })).toHaveCount(0)
})

test("Tutorial: cada módulo principal tiene un botón «?» junto a su título que abre el modal y devuelve el foco", async ({ page }) => {
  await entrar(page)
  const modulos: [string, string, string][] = [
    ["/dashboard", "Resumen de la junta", "Resumen de la junta"],
    ["/abonados", "Abonados", "Abonados"],
    ["/conexiones", "Conexiones", "Conexiones"],
    ["/cobros/caja", "Caja", "Caja"],
    ["/finanzas/cuentas", "Cuentas y fondos", "Cuentas y fondos"],
    ["/finanzas/saldos", "Cierre de cuentas", "Cierre de cuentas"],
    ["/finanzas/conciliacion", "Conciliación", "Conciliación"],
    ["/catalogos", "Sectores", "Sectores"],
    ["/catalogos/tarifas", "Tarifas", "Tarifas"],
    ["/calendario", "Calendario", "Calendario"],
    ["/bitacora", "Bitácora", "Bitácora"],
    ["/usuarios", "Miembros de la junta", "Miembros de la junta"],
    ["/roles-y-permisos", "Roles y permisos", "Roles y permisos"],
  ]
  for (const [ruta, titulo, nombre] of modulos) {
    await page.goto(`${ruta}?junta=1`)
    // Algunas pantallas repiten el título en la barra superior: el que importa es el del contenido (el último).
    const encabezado = page.getByRole("heading", { level: 1, name: titulo, exact: true }).last()
    await expect(encabezado).toBeVisible()
    const boton = page.getByRole("button", { name: `Ver el tutorial de ${nombre}`, exact: true })
    await expect(boton).toBeVisible()
    // Al lado del título: en la misma línea y pegado a él.
    const t = (await encabezado.boundingBox())!, c = (await boton.boundingBox())!
    expect(Math.abs((t.y + t.height / 2) - (c.y + c.height / 2))).toBeLessThan(20)
    expect(c.x - (t.x + t.width)).toBeLessThan(24)
    await boton.click()
    const modal = page.getByRole("dialog", { name: `Tutorial: ${nombre}` })
    await expect(modal).toBeVisible()
    await expect(modal.getByRole("status")).toContainText("aún no está disponible")
    await page.keyboard.press("Escape")
    await expect(modal).toBeHidden()
    await expect(boton).toBeFocused()
  }
})

test("Tutorial: el enlace de YouTube se reconoce en todos sus formatos y solo se aceptan identificadores válidos", async ({ page }) => {
  await entrar(page)
  const ids = await page.evaluate(async () => {
    const { idDeYoutube } = await import("/src/lib/tutoriales.ts")
    return [
      "9CJLtzzUphU", "https://www.youtube.com/watch?v=9CJLtzzUphU&t=3s", "https://youtu.be/9CJLtzzUphU?si=x",
      "https://www.youtube.com/embed/9CJLtzzUphU", "https://www.youtube-nocookie.com/embed/9CJLtzzUphU", "https://www.youtube.com/shorts/9CJLtzzUphU",
      "https://otro-sitio.com/watch?v=9CJLtzzUphU", "javascript:alert(1)", "corto", "", null,
    ].map((v) => idDeYoutube(v as string | null))
  })
  expect(ids).toEqual(["9CJLtzzUphU", "9CJLtzzUphU", "9CJLtzzUphU", "9CJLtzzUphU", "9CJLtzzUphU", "9CJLtzzUphU", null, null, null, null, null])
})

test("Landing: el navbar recuerda la sesión y ofrece entrar al panel; sin sesión ofrece iniciar sesión", async ({ page }) => {
  const navbar = page.getByRole("navigation", { name: "Principal" })
  // Sin sesión.
  await page.goto("/")
  await expect(navbar.getByRole("link", { name: "Iniciar sesión", exact: true })).toBeVisible()
  await expect(navbar.getByRole("link", { name: "Crear cuenta", exact: true })).toBeVisible()
  await expect(navbar.getByRole("link", { name: "Ingresar al panel", exact: true })).toHaveCount(0)
  // Con sesión: se abre una sesión y se vuelve a la página de inicio recargándola (la cookie restaura la sesión).
  await entrar(page)
  await page.goto("/")
  await expect(navbar.getByRole("link", { name: "Ingresar al panel", exact: true })).toBeVisible()
  await expect(navbar.getByText("Sesión de demo.admin_a")).toBeVisible()
  await expect(navbar.getByRole("link", { name: "Iniciar sesión", exact: true })).toHaveCount(0)
  await expect(navbar.getByRole("link", { name: "Crear cuenta", exact: true })).toHaveCount(0)
  await navbar.getByRole("link", { name: "Ingresar al panel", exact: true }).click()
  await expect(page).toHaveURL(/\/juntas$/)
})

test("Landing: mientras se comprueba la sesión el navbar reserva el lugar y no parpadea entre «Iniciar sesión» y «Ingresar al panel»", async ({ page }) => {
  const navbar = page.getByRole("navigation", { name: "Principal" })
  await entrar(page)
  let liberar!: () => void
  const compuerta = new Promise<void>((resolve) => { liberar = resolve })
  await page.route("**/auth/refresh", async (route) => { await compuerta; await route.continue() })
  await page.goto("/")
  await expect(navbar.getByRole("status", { name: "Comprobando la sesión" })).toBeVisible()
  await expect(navbar.getByRole("link", { name: "Iniciar sesión", exact: true })).toHaveCount(0)
  await expect(navbar.getByRole("link", { name: "Ingresar al panel", exact: true })).toHaveCount(0)
  liberar()
  await expect(navbar.getByRole("link", { name: "Ingresar al panel", exact: true })).toBeVisible()
  await expect(navbar.getByRole("status", { name: "Comprobando la sesión" })).toHaveCount(0)
})
