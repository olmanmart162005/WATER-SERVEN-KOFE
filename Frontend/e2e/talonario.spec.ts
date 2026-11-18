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
  await db.exec("CREATE OR REPLACE FUNCTION fn_hoy() RETURNS date LANGUAGE sql STABLE AS $$ SELECT date '2026-06-15' $$");
  conexionId = (await seedConexion(db, { juntaId: 1, codigo: "REC-1", mesesVencidos: 3 })).conexionId
  await seedConexion(db, { juntaId: 2, codigo: "REC-1", mesesVencidos: 3 })
  access = (await app.inject({ method: "POST", url: "/auth/login", payload: { login: "demo.admin_a", password: await demoPassword() } })).json().accessToken
  await page.route("http://localhost:3101/**", route => route.continue({ url: route.request().url().replace("http://localhost:3101", apiBase) }))
})
async function entrar(page: Page, user = "demo.admin_a") {
  await page.goto("/login")
  await page.getByLabel("Usuario o correo").fill(user)
  await page.getByLabel("Contraseña", { exact: true }).fill(await demoPassword())
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click()
  await page.getByRole("button", { name: "Entrar a Demo Junta A", exact: true }).click()
  await page.goto("/abonados/conexiones/REC-1?junta=1&tab=talonarios")
}

for (const mode of ["light", "dark"] as const) {
  test(`Talonario virtual: doce meses reales, año e impresión 375px ${mode}`, async ({ page }, testInfo) => {
    await db.exec("INSERT INTO tarifas(tipo_tarifa_id,monto_mensual,vigente_desde) SELECT tipo_tarifa_id,100.00,'2020-01-01' FROM tipos_tarifa WHERE junta_id=1");
    await db.exec("INSERT INTO cuentas_bancarias(junta_id,tipo,alias) VALUES(1,'caja','Caja talonario')");
    const pago = await app.inject({ method: "POST", url: "/juntas/1/pagos", headers: { authorization: `Bearer ${access}` }, payload: { conexionId, monto: "100.00", metodo: "efectivo" } });
    expect(pago.statusCode).toBe(201);
    await page.setViewportSize({ width: 375, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(m => localStorage.setItem("preferencias-diseno", JSON.stringify({ mode: m, preset: "blue" })), mode);
    await entrar(page);
    const talonario = page.getByRole("region", { name: "Talonario virtual", exact: true });
    await expect(talonario).toBeVisible();
    await expect(talonario.locator('[data-cupon]')).toHaveCount(12);
    await expect(talonario.locator('[data-cupon="2026-03"]')).toContainText("Pagado");
    await expect(talonario.getByText(`Recibo ${pago.json().numeroRecibo}`, { exact: true })).toBeVisible();
    await expect(talonario.locator('[data-cupon="2026-04"]')).toContainText("Pendiente");
    await expect(talonario.locator('[data-cupon="2026-07"]')).toContainText("Estimado");
    await expect(talonario).toContainText("L 200.00");
    await expect(page.getByRole("tab", { name: "Asistencias", exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`talonario-${mode}.png`), fullPage: true, animations: "disabled" });
    await page.evaluate(() => { window.print = () => { document.documentElement.dataset.impreso = "si" } });
    await talonario.getByRole("button", { name: "Imprimir / Guardar PDF", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-impreso", "si");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator('[data-slot="sidebar"]')).toBeHidden();
    await expect(talonario.getByRole("button", { name: "Imprimir / Guardar PDF", exact: true })).toBeHidden();
    await expect(talonario.locator('[data-cupon]')).toHaveCount(12);
    expect(await talonario.locator('[data-cupon]').first().evaluate(el => getComputedStyle(el).breakInside)).toBe("avoid");
    await page.emulateMedia({ media: "screen" });
    await talonario.getByLabel("Año", { exact: true }).click();
    await page.getByRole("option", { name: "2025", exact: true }).click();
    await expect(talonario.locator('[data-cupon="2025-01"]')).toContainText("Sin emitir");
    await expect(talonario).toContainText("L 0.00");
  });
}

test("Talonario sin cobros.ver informa sin consultar el recurso", async ({ page }) => {
  await db.exec("INSERT INTO roles_permisos SELECT 3,permiso_id FROM permisos WHERE codigo IN ('abonados.ver','conexiones.ver')");
  const llamadas: string[] = [];
  page.on("request", r => { if (/\/talonario(?:\?|$)/.test(r.url())) llamadas.push(r.url()) });
  await entrar(page, "demo.tesorero");
  await expect(page.getByRole("alert")).toContainText("No tenés permisos para ver el talonario");
  expect(llamadas).toEqual([]);
});
