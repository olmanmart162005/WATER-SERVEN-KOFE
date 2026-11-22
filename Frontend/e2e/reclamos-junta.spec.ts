import { test, expect, type Page } from "@playwright/test"
import { createRequire } from "node:module"
import { demoPassword } from "./fixtures"
import { buildApp } from "../../Backend/src/app"
import { hashPassword } from "../../Backend/src/security/crypto"
import { SecurityRepository } from "../../Backend/src/security/repository"
import { SecurityService } from "../../Backend/src/security/service"
import { LocalSecurityPool } from "../../Backend/scripts/local-security-db"
import { initializeDevelopmentFixture, seedDevelopmentFixture } from "../../Backend/scripts/development-fixture"
import { seedConexion } from "../../Backend/test/cobros-fixture"

const requireBackend = createRequire(new URL("../../Backend/package.json", import.meta.url))
const { PGlite } = requireBackend("@electric-sql/pglite") as typeof import("../../Backend/node_modules/@electric-sql/pglite/dist/index.js")
const { btree_gist } = requireBackend("@electric-sql/pglite/contrib/btree_gist") as typeof import("../../Backend/node_modules/@electric-sql/pglite/dist/contrib/btree_gist.js")
let db: InstanceType<typeof PGlite>
let app: Awaited<ReturnType<typeof buildApp>>
let apiBase: string
let hash: string
let access: string
let conexionId: number
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9e0AAAAASUVORK5CYII=", "base64")

test.beforeAll(async () => {
  db = new PGlite({ extensions: { btree_gist } })
  await initializeDevelopmentFixture(db)
  hash = await hashPassword(await demoPassword())
  const service = await SecurityService.create(new SecurityRepository(new LocalSecurityPool(db)), "testing-secret-with-at-least-thirty-two-bytes", { async sendReset() {} })
  app = await buildApp({ nodeEnv: "test", host: "127.0.0.1", port: 0, corsOrigins: ["http://localhost:5184"], bodyLimit: 1048576, exposeErrors: false }, { security: { service, secureCookie: false, sameSite: "lax", allowedOrigins: ["http://localhost:5184"], rateLimitMax: 1000 } })
  apiBase = (await app.listen({ host: "127.0.0.1", port: 0 })).replace("127.0.0.1", "localhost")
})
test.afterAll(async () => { try { app?.server.closeAllConnections(); await app?.close() } finally { await db?.close() } })
test.beforeEach(async ({ page }) => {
  await db.exec("TRUNCATE public.usuarios,public.juntas,public.roles RESTART IDENTITY CASCADE")
  await seedDevelopmentFixture(db, hash)
  conexionId = (await seedConexion(db, { juntaId: 1, codigo: "REC-1", mesesVencidos: 0 })).conexionId
  await seedConexion(db, { juntaId: 2, codigo: "REC-1", mesesVencidos: 0 })
  access = (await app.inject({ method: "POST", url: "/auth/login", payload: { login: "demo.admin_a", password: await demoPassword() } })).json().accessToken
  await page.route("http://localhost:3101/**", route => route.continue({ url: route.request().url().replace("http://localhost:3101", apiBase) }))
})
async function entrar(page: Page, user = "demo.admin_a") {
  await page.goto("/login")
  await page.getByLabel("Usuario o correo").fill(user)
  await page.getByLabel("Contraseña", { exact: true }).fill(await demoPassword())
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click()
  await page.getByRole("button", { name: "Entrar a Demo Junta A", exact: true }).click()
  await page.goto("/reclamos?junta=1")
}
async function crear(descripcion = "Fuga persistida") {
  const r = await app.inject({ method: "POST", url: "/juntas/1/reclamos", headers: { authorization: `Bearer ${access}` }, payload: { categoria: "reclamo", tipo: "fuga", descripcion, conexionId } })
  expect(r.statusCode, r.body).toBe(201)
  return r.json()
}
async function elegir(page: Page, campo: string, opcion: string) {
  await page.getByRole("dialog").getByLabel(campo, { exact: true }).click()
  await page.getByRole("option", { name: opcion, exact: true }).click()
}

async function crearEn(payload: object) {
  const r = await app.inject({ method: "POST", url: "/juntas/1/reclamos", headers: { authorization: `Bearer ${access}` }, payload })
  expect(r.statusCode, r.body).toBe(201)
  return r.json()
}

test("M-02 lista global: toda la junta con resumen, búsqueda en servidor, respuesta desde la lista y enlace a la ficha", async ({ page }) => {
  const otra = (await seedConexion(db, { juntaId: 1, codigo: "REC-2", mesesVencidos: 0 })).conexionId
  await crearEn({ categoria: "reclamo", tipo: "fuga", descripcion: "Fuga en REC-1", conexionId })
  await crearEn({ categoria: "reclamo", tipo: "sin_agua", descripcion: "Sin agua en REC-2", conexionId: otra })
  await crearEn({ categoria: "consulta", tipo: "otro", descripcion: "Consulta general sin conexión" })
  await entrar(page)
  await expect(page.getByRole("heading", { name: "Reclamos", exact: true, level: 1 })).toBeVisible()
  await expect(page.getByRole("button", { name: /^Ver reclamo #/ })).toHaveCount(3)
  await expect(page.getByRole("region", { name: "Resumen de reclamos" })).toContainText("3")
  await expect(page.getByRole("tab", { name: "Abiertos (3)", exact: true })).toBeVisible()
  await expect(page.getByRole("link", { name: "REC-1", exact: true })).toBeVisible()
  await expect(page.getByRole("link", { name: "REC-2", exact: true })).toBeVisible()
  await expect(page.getByText("Sin conexión", { exact: true })).toBeVisible()
  // La creación global queda fuera de esta lista: solo se registra desde la ficha.
  await expect(page.getByRole("button", { name: "Nuevo reclamo", exact: true })).toHaveCount(0)

  const consulta = page.waitForResponse(r => /\/reclamos\?/.test(r.url()) && new URL(r.url()).searchParams.get("q") === "REC-2")
  await page.getByLabel("Buscar reclamos", { exact: true }).fill("REC-2")
  expect((await consulta).status()).toBe(200)
  await expect(page.getByRole("button", { name: /^Ver reclamo #/ })).toHaveCount(1)
  // El conteo de los atajos es de toda la junta, no del filtro.
  await expect(page.getByRole("tab", { name: "Abiertos (3)", exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Limpiar", exact: true }).click()
  await expect(page.getByRole("button", { name: /^Ver reclamo #/ })).toHaveCount(3)

  await page.getByRole("button", { name: "Ver reclamo #2", exact: true }).click()
  await elegir(page, "Estado", "Resuelto")
  await page.getByLabel("Respuesta", { exact: true }).fill("Agua restablecida desde la lista")
  await page.getByRole("button", { name: "Guardar respuesta", exact: true }).click()
  await expect(page.getByRole("dialog")).toBeHidden()
  await expect(page.getByRole("tab", { name: "Abiertos (2)", exact: true })).toBeVisible()
  await expect(page.getByRole("tab", { name: "Resueltos (1)", exact: true })).toBeVisible()
  const respuesta = (await app.inject({ url: "/juntas/1/reclamos/2", headers: { authorization: `Bearer ${access}` } })).json()
  expect(respuesta).toMatchObject({ estado: "resuelto", respuesta: "Agua restablecida desde la lista" })

  const porEstado = page.waitForResponse(r => /\/reclamos\?/.test(r.url()) && new URL(r.url()).searchParams.get("estado") === "resuelto")
  await page.getByRole("tab", { name: "Resueltos (1)", exact: true }).click()
  expect((await porEstado).status()).toBe(200)
  await expect(page.getByRole("button", { name: /^Ver reclamo #/ })).toHaveCount(1)

  await page.getByRole("link", { name: "REC-2", exact: true }).click()
  await expect(page).toHaveURL(/\/abonados\/conexiones\/REC-2/)
})

test("M-02 acceso: el menú ofrece «Reclamos» con reclamos.ver y la ficha enlaza a la lista de la junta", async ({ page }) => {
  await crear("Fuga para el menú")
  await entrar(page)
  await expect(page.getByRole("link", { name: "Reclamos", exact: true })).toBeVisible()
  await page.goto("/abonados/conexiones/REC-1?junta=1&tab=reclamos")
  await page.getByRole("link", { name: "Ver los reclamos de toda la junta" }).click()
  await expect(page).toHaveURL(/\/reclamos\?junta=1/)
  await expect(page.getByRole("button", { name: "Ver reclamo #1", exact: true })).toBeVisible()
})

test("M-02 permisos: sin reclamos.ver no aparece «Reclamos» en el menú y la ruta no hace peticiones", async ({ page }) => {
  await crear("No debe verse")
  await db.query("INSERT INTO roles_permisos(rol_id,permiso_id) SELECT 3,permiso_id FROM permisos WHERE codigo=ANY($1::text[])", [["abonados.ver", "conexiones.ver"]])
  const peticiones: string[] = []
  page.on("request", r => { if (/\/juntas\/\d+\/reclamos(?:[/?]|$)/.test(r.url())) peticiones.push(r.url()) })
  await entrar(page, "demo.tesorero")
  await expect(page.getByRole("alert")).toContainText("No tienes permisos")
  await expect(page.getByText("No debe verse", { exact: true })).toHaveCount(0)
  await page.goto("/abonados?junta=1")
  await expect(page.getByRole("heading", { name: "Abonados", exact: true, level: 1 })).toBeVisible()
  await expect(page.getByRole("link", { name: "Reclamos", exact: true })).toHaveCount(0)
  expect(peticiones).toEqual([])
})

test("M-02 V14: cambiar de junta descarta la lista global antes de que llegue la siguiente respuesta", async ({ page }) => {
  await crear("Solo de la junta A")
  await entrar(page, "demo.root")
  await expect(page.getByText("Solo de la junta A", { exact: true })).toBeVisible()
  let liberar!: () => void
  const pendiente = new Promise<void>(resolve => { liberar = resolve })
  let retenida!: () => void
  const interceptada = new Promise<void>(resolve => { retenida = resolve })
  await page.route("**/juntas/2/reclamos?*", async route => { retenida(); await pendiente; await route.fallback() })
  try {
    await page.getByRole("button", { name: "Cambiar de junta", exact: true }).click()
    await page.getByRole("menuitem", { name: "Demo Junta B", exact: true }).click()
    await interceptada
    await expect(page.getByText("Solo de la junta A", { exact: true })).toHaveCount(0)
    await expect(page.getByRole("dialog")).toHaveCount(0)
  } finally { liberar() }
  await expect(page.getByText("Sin reclamos", { exact: true })).toBeVisible()
})
