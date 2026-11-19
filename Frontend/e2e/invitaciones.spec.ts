import { test, expect, type Page } from "@playwright/test"
import { createRequire } from "node:module"
import { demoPassword } from "./fixtures"
import { buildApp } from "../../Backend/src/app"
import { hashPassword } from "../../Backend/src/security/crypto"
import { SecurityRepository } from "../../Backend/src/security/repository"
import { SecurityService } from "../../Backend/src/security/service"
import { LocalSecurityPool } from "../../Backend/scripts/local-security-db"
import { initializeDevelopmentFixture, seedDevelopmentFixture } from "../../Backend/scripts/development-fixture"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { randomUUID } from "node:crypto"

const requireBackend = createRequire(new URL("../../Backend/package.json", import.meta.url))
const { PGlite } = requireBackend("@electric-sql/pglite") as typeof import("../../Backend/node_modules/@electric-sql/pglite/dist/index.js")
const { btree_gist } = requireBackend("@electric-sql/pglite/contrib/btree_gist") as typeof import("../../Backend/node_modules/@electric-sql/pglite/dist/contrib/btree_gist.js")
let db: InstanceType<typeof PGlite>
let app: Awaited<ReturnType<typeof buildApp>>
let apiBase: string
let hash: string
let correoArchivo: URL

test.beforeAll(async () => {
  db = new PGlite({ extensions: { btree_gist } })
  await initializeDevelopmentFixture(db)
  hash = await hashPassword(await demoPassword())
  const service = await SecurityService.create(new SecurityRepository(new LocalSecurityPool(db)), "testing-secret-with-at-least-thirty-two-bytes", { async sendReset() {} })
  app = await buildApp({ nodeEnv: "test", host: "127.0.0.1", port: 0, corsOrigins: ["http://localhost:5184"], bodyLimit: 1048576, exposeErrors: false }, { security: { service, secureCookie: false, sameSite: "lax", allowedOrigins: ["http://localhost:5184"], rateLimitMax: 1000 }, invitacionesMailer: { async enviar(mail) { const carpeta = new URL("../../Backend/.local/mail/", import.meta.url); await mkdir(carpeta, { recursive: true }); correoArchivo = new URL(`invitacion-e2e-${randomUUID()}.txt`, carpeta); await writeFile(correoArchivo, `Para: ${mail.email}\nhttp://localhost:5184/invitacion/${mail.token}`, { mode: 0o600 }) } } })
  apiBase = (await app.listen({ host: "127.0.0.1", port: 0 })).replace("127.0.0.1", "localhost")
})
test.afterAll(async () => { try { app?.server.closeAllConnections(); await app?.close() } finally { await db?.close() } })
test.beforeEach(async ({ page }) => {
  await db.exec("TRUNCATE public.usuarios,public.juntas,public.roles RESTART IDENTITY CASCADE")
  await seedDevelopmentFixture(db, hash)
  await page.route("http://localhost:3101/**", route => route.continue({ url: route.request().url().replace("http://localhost:3101", apiBase) }))
})
async function entrar(page: Page, user = "demo.admin_a") {
  await page.goto("/login")
  await page.getByLabel("Usuario o correo").fill(user)
  await page.getByLabel("Contraseña", { exact: true }).fill(await demoPassword())
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click()
  await page.getByRole("button", { name: "Entrar a Demo Junta A", exact: true }).click()
  await page.goto("/usuarios/invitaciones?junta=1")
}

test("Invitaciones: invitar, correo local, aceptar sin sesión y entrar con cuenta nueva", async ({ page, browser }) => {
  await entrar(page)
  await page.getByRole("button", { name: "Invitar usuario", exact: true }).first().click()
  await page.getByLabel("Correo de la persona", { exact: true }).fill("invitada@example.test")
  await page.getByRole("dialog").getByRole("checkbox").first().check()
  await page.getByRole("button", { name: "Enviar invitación", exact: true }).click()
  await expect(page.getByRole("dialog")).toBeHidden()
  expect((await db.query("SELECT count(*)::int AS total FROM invitaciones")).rows).toEqual([{ total: 1 }])
  await expect(page.getByText("invitada@example.test", { exact: true }).first()).toBeVisible()
  const correo = await readFile(correoArchivo, "utf8")
  const enlace = correo.match(/http:\/\/localhost:5184\/invitacion\/[A-Za-z0-9_-]+/)![0]
  const contexto = await browser.newContext({ viewport: { width: 375, height: 900 } })
  try {
    const invitada = await contexto.newPage()
    await invitada.route("http://localhost:3101/**", r => r.continue({ url: r.request().url().replace("http://localhost:3101", apiBase) }))
    await invitada.goto(enlace)
    await expect(invitada.getByRole("heading", { name: /Demo Junta A/ })).toBeVisible()
    await invitada.getByLabel("DNI", { exact: true }).fill("8500000008888")
    await invitada.getByLabel("Primer nombre", { exact: true }).fill("María")
    await invitada.getByLabel("Primer apellido", { exact: true }).fill("Invitada")
    await invitada.getByLabel("Nombre de usuario", { exact: true }).fill("persona.invitada")
    await invitada.getByLabel("Contraseña", { exact: true }).fill(await demoPassword())
    await invitada.getByLabel("Confirmar contraseña", { exact: true }).fill(await demoPassword())
    expect(await invitada.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await invitada.getByRole("button", { name: "Crear mi cuenta", exact: true }).click()
    await expect(invitada.getByRole("heading", { name: "Tu cuenta está lista", exact: true })).toBeVisible()
    await invitada.getByRole("link", { name: "Iniciar sesión", exact: true }).click()
    await invitada.getByLabel("Usuario o correo").fill("persona.invitada")
    await invitada.getByLabel("Contraseña", { exact: true }).fill(await demoPassword())
    await invitada.getByRole("button", { name: "Iniciar sesión", exact: true }).click()
    await expect(invitada.getByRole("button", { name: "Entrar a Demo Junta A", exact: true })).toBeVisible()
    await invitada.goto(enlace)
    await expect(invitada.getByRole("heading", { name: "Invitación no disponible", exact: true })).toBeVisible()
  } finally { await contexto.close() }
})

test("Invitaciones: 409 conserva formulario, reenvío429 y revocación invalidan enlace genéricamente", async ({ page }) => {
  await entrar(page)
  await page.getByRole("button", { name: "Invitar usuario", exact: true }).first().click()
  await page.getByLabel("Correo de la persona", { exact: true }).fill("revocada@example.test")
  await page.getByRole("dialog").getByRole("checkbox").first().check()
  const patron = "**/juntas/1/invitaciones"
  await page.route(patron, r => r.request().method() === "POST" ? r.fulfill({ status: 409, contentType: "application/json", body: JSON.stringify({ error: { code: "CONFLICT", message: "Invitación pendiente existente" } }) }) : r.fallback())
  await page.getByRole("button", { name: "Enviar invitación", exact: true }).click()
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("pendiente existente")
  await expect(page.getByLabel("Correo de la persona", { exact: true })).toHaveValue("revocada@example.test")
  await page.unroute(patron)
  await page.getByRole("button", { name: "Enviar invitación", exact: true }).click()
  await expect(page.getByRole("dialog")).toBeHidden()
  let enlace = (await readFile(correoArchivo, "utf8")).match(/http:\/\/localhost:5184\/invitacion\/[A-Za-z0-9_-]+/)![0]
  await page.getByRole("button", { name: "Reenviar invitación", exact: true }).click()
  await expect(page.getByRole("alert")).toContainText("60")
  // Solo el fixture simula el tiempo transcurrido; no esperar ni cambiar el límite real.
  await db.exec("ALTER TABLE invitaciones DISABLE TRIGGER trg_invitaciones_guarda")
  try { await db.exec("UPDATE invitaciones SET ultimo_envio_en=now()-interval '61 seconds'") }
  finally { await db.exec("ALTER TABLE invitaciones ENABLE TRIGGER trg_invitaciones_guarda") }
  const reenvio = page.waitForResponse(r => /\/invitaciones\/\d+\/reenvio$/.test(r.url()))
  await page.getByRole("button", { name: "Reenviar invitación", exact: true }).click()
  expect((await reenvio).status()).toBe(200)
  const anterior = new URL(enlace).pathname.replace("/invitacion/", "/invitaciones/")
  expect((await app.inject(anterior)).statusCode).toBe(404)
  enlace = (await readFile(correoArchivo, "utf8")).match(/http:\/\/localhost:5184\/invitacion\/[A-Za-z0-9_-]+/)![0]
  page.once("dialog", d => d.accept())
  await page.getByRole("button", { name: "Revocar invitación", exact: true }).click()
  await expect(page.getByText("Revocada", { exact: true }).first()).toBeVisible()
  await page.goto(enlace)
  await expect(page.getByRole("heading", { name: "Invitación no disponible", exact: true })).toBeVisible()
})

test("Invitaciones sin permiso: aviso y cero consultas de usuarios o invitaciones", async ({ page }) => {
  const llamadas: string[] = []
  page.on("request", r => { if (/\/juntas\/1\/(usuarios|invitaciones)(?:[/?]|$)/.test(r.url())) llamadas.push(r.url()) })
  await entrar(page, "demo.tesorero")
  await expect(page.getByRole("alert")).toContainText("No tienes permisos")
  expect(llamadas).toEqual([])
})

test("Invitaciones: error de roles ofrece reintento y conserva correo y mensaje", async ({ page }) => {
  await page.route("**/juntas/1/roles", route => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "Catálogo de roles no disponible" } }) }))
  await entrar(page)
  await page.getByRole("button", { name: "Invitar usuario", exact: true }).first().click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Correo de la persona", { exact: true }).fill("recuperable@example.test")
  await dialog.getByLabel("Mensaje (opcional)", { exact: true }).fill("Conservar invitación")
  await expect(dialog.getByRole("alert")).toContainText("Catálogo de roles no disponible")
  await expect(dialog.getByRole("button", { name: "Enviar invitación", exact: true })).toBeDisabled()
  await page.unroute("**/juntas/1/roles")
  await dialog.getByRole("button", { name: "Reintentar roles", exact: true }).click()
  await expect(dialog.getByRole("checkbox").first()).toBeVisible()
  await expect(dialog.getByLabel("Correo de la persona", { exact: true })).toHaveValue("recuperable@example.test")
  await expect(dialog.getByLabel("Mensaje (opcional)", { exact: true })).toHaveValue("Conservar invitación")
  await dialog.getByRole("checkbox").first().check()
  await dialog.getByRole("button", { name: "Enviar invitación", exact: true }).click()
  await expect(dialog).toBeHidden()
  expect((await db.query("SELECT correo FROM invitaciones")).rows).toEqual([{ correo: "recuperable@example.test" }])
})
