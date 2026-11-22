import { expect, test, type Page } from "@playwright/test"
import { demoPassword } from "./fixtures"

// Propuesta del módulo Conciliación con datos de ejemplo: se comprueba el recorrido, no cifras del servidor.
async function entrar(page: Page) {
  await page.goto("/login")
  await page.getByLabel("Usuario o correo").fill("demo.root")
  await page.getByLabel("Contraseña", { exact: true }).fill(await demoPassword())
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click()
  await page.getByRole("button", { name: "Entrar a Demo Junta A", exact: true }).click()
}

test("Conciliación: historial, detalle con el reporte auxiliar y reportes", async ({ page }) => {
  await entrar(page)
  await page.goto("/finanzas/conciliacion?junta=1")
  await expect(page.getByRole("heading", { level: 1, name: "Conciliación", exact: true })).toBeVisible()
  await expect(page.getByText("Datos de ejemplo", { exact: true })).toBeVisible()
  // El historial distingue la vigente, la reemplazada y la desactualizada.
  await expect(page.getByText("Reemplazada", { exact: true })).toBeVisible()
  await expect(page.getByText("Desactualizada", { exact: true }).first()).toBeVisible()
  await page.getByRole("link", { name: "Octubre 2026", exact: true }).click()
  await expect(page.getByRole("heading", { level: 1, name: /Conciliación de Octubre 2026/ })).toBeVisible()
  // Columnas del reporte, en el orden del DBA, y el saldo inicial en Debe.
  const encabezados = await page.getByRole("table").last().getByRole("columnheader").allTextContents()
  expect(encabezados).toEqual(["Banco", "Cuenta", "Fecha", "Concepto", "Debe", "Haber", "Saldo"])
  await expect(page.getByRole("row").filter({ hasText: "Saldo inicial" }).first()).toContainText("Efectivo")
  await expect(page.getByText("Totales del reporte")).toBeVisible()
  await page.getByRole("link", { name: "Historial de conciliaciones", exact: true }).click()
  await page.getByRole("tab", { name: "Reportes" }).click()
  await expect(page.getByRole("heading", { name: "¿Se cobra lo que se emite?" })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Indicadores clave" })).toBeVisible()
  await expect(page.locator('[data-slot="card"]')).toHaveCount(0)
})

test("Conciliación: el asistente avanza solo cuando cada paso está en orden", async ({ page }) => {
  await entrar(page)
  await page.goto("/finanzas/conciliacion/nueva?junta=1")
  await expect(page.getByRole("heading", { level: 1, name: "Nueva conciliación", exact: true })).toBeVisible()
  // El servidor de desarrollo puede recargar la página al descubrir dependencias nuevas: se espera a que se calme.
  await page.waitForLoadState("networkidle")
  const siguiente = page.getByRole("button", { name: "Siguiente", exact: true })
  // Paso 1: sin cuentas no se avanza.
  const cuentas = page.getByRole("checkbox")
  for (const c of await cuentas.all()) await c.uncheck()
  await expect(siguiente).toBeDisabled()
  await expect(page.getByText("Elige al menos una cuenta.")).toBeVisible()
  for (const c of await cuentas.all()) await c.check()
  await siguiente.click()
  await expect(page.getByRole("heading", { name: "¿Con cuánto empezamos?" })).toBeVisible()
  await siguiente.click()
  // Paso 3: los pagos sin verificar bloquean hasta decidir.
  await expect(siguiente).toBeDisabled()
  await page.getByRole("checkbox", { name: /Prefiero dejarlos fuera/ }).check()
  await siguiente.click()
  // Paso 4: los movimientos sin categoría bloquean hasta corregirlos.
  await expect(siguiente).toBeDisabled()
  await page.getByRole("button", { name: "Ya lo corregí (ejemplo)" }).first().click()
  await page.getByRole("button", { name: "Ya lo corregí (ejemplo)" }).first().click()
  await siguiente.click()
  // Paso 5 (opcional): el modal explica qué se hace con los datos y la plantilla se puede saltar.
  await expect(page.getByRole("heading", { name: /Extracto del banco/ })).toBeVisible()
  await page.getByRole("button", { name: "Generar plantilla con IA" }).click()
  const modal = page.getByRole("dialog", { name: "Generar plantilla con IA" })
  await expect(modal.getByText("No lleva nombres ni DNI")).toBeVisible()
  await modal.locator("#docs-banco").setInputFiles({ name: "extracto.exe", mimeType: "application/octet-stream", buffer: Buffer.from("x") })
  await expect(modal.getByRole("alert")).toContainText("formato no admitido")
  await modal.locator("#docs-banco").setInputFiles({ name: "voucher.png", mimeType: "image/png", buffer: Buffer.from("x") })
  await expect(modal.getByRole("list", { name: "Archivos elegidos" })).toContainText("voucher.png")
  await page.keyboard.press("Escape")
  await siguiente.click()
  // Paso 6: una diferencia se avisa pero no bloquea.
  const real = page.getByRole("textbox", { name: /Saldo real de Efectivo/ })
  await real.fill("2000.00")
  await expect(page.getByText(/Hay una diferencia de/)).toBeVisible()
  await siguiente.click()
  // Paso 7: resumen con lo que pasará y confirmación.
  await expect(page.getByRole("heading", { name: "Qué pasará al conciliar" })).toBeVisible()
  await page.getByRole("button", { name: "Atrás", exact: true }).click()
  await expect(page.getByRole("heading", { name: "¿Cuánto hay de verdad?" })).toBeVisible()
  await siguiente.click()
  await page.getByRole("button", { name: "Conciliar noviembre", exact: true }).click()
  await expect(page).toHaveURL(/\/finanzas\/conciliacion$/)
})
