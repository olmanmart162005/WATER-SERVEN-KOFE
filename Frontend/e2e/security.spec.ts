import { test, expect, type Page, type APIRequestContext } from "@playwright/test"
import { readFile, readdir } from "node:fs/promises"
import { randomUUID } from "node:crypto"

async function demoPassword() {
  return (JSON.parse(await readFile(new URL("../../Backend/.local/security-e2e/credentials.json", import.meta.url), "utf8")) as { password: string }).password
}
const apiBase = "http://localhost:3101"
const origin = "http://localhost:5184"
const temporary = "Temporal.Prueba.2026!"
const unique = () => `e2e.${randomUUID().replaceAll("-", "").slice(0, 14)}`
async function signIn(page: Page, username = "demo.admin_a", password?: string) {
  await page.goto("/login")
  await page.getByLabel("Usuario o correo").fill(username)
  await page.getByLabel("Contraseña", { exact: true }).fill(password ?? await demoPassword())
  await expect(page.getByRole("button", { name: "Iniciar sesión", exact: true })).toBeEnabled()
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click()
  await expect(page).toHaveURL(/\/(juntas|cambiar-contrasena)$/)
}
async function enterA(page: Page) {
  await page.getByRole("button", { name: "Entrar a Demo Junta A", exact: true }).click()
  await expect(page).toHaveURL(/\/usuarios\?junta=1/)
  await expect(page.getByRole("table")).toBeVisible()
  await expect(page.getByText("Cargando usuarios…")).toHaveCount(0)
}
async function signOut(page: Page, email = "demo.admin_a@example.test") {
  await page.getByRole("button", { name: new RegExp(email.replaceAll(".", "\\.")) }).click()
  await page.getByRole("menuitem", { name: "Cerrar sesión", exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
}
async function apiLogin(request: APIRequestContext) {
  const response = await request.post(`${apiBase}/auth/login`, { headers: { Origin: origin }, data: { login: "demo.admin_a", password: await demoPassword() } })
  expect(response.ok()).toBeTruthy()
  return (await response.json()).accessToken as string
}
async function createAccount(request: APIRequestContext) {
  const token = await apiLogin(request)
  const username = unique()
  const response = await request.post(`${apiBase}/juntas/1/usuarios`, { headers: { Authorization: `Bearer ${token}`, Origin: origin },
    data: { username, email: `${username}@example.test`, name: username, password: temporary, roleIds: [2] } })
  expect(response.status()).toBe(201)
  return { ...(await response.json()), username, email: `${username}@example.test` } as { id: number; username: string; email: string }
}

test("V13: protege rutas anónimas y muestra credenciales incorrectas sin navegar", async ({ page }) => {
  await page.goto("/usuarios")
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel("Usuario o correo").fill("demo.admin_a")
  await page.getByLabel("Contraseña", { exact: true }).fill("incorrecta")
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click()
  await expect(page.getByRole("alert").filter({ hasText: "Credenciales inválidas" })).toContainText("Credenciales inválidas")
  await expect(page).toHaveURL(/\/login$/)
  await page.goto("/registro")
  await expect(page.getByText("Las cuentas son creadas por un administrador de tu junta.")).toBeVisible()
})

test("V13: login real, recarga con cookie y logout efectivo", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await signIn(page)
  await enterA(page)
  await expect(page.getByRole("row").filter({ hasText: "demo.admin_a@example.test" })).toBeVisible()
  await page.reload()
  await expect(page.getByRole("row").filter({ hasText: "demo.admin_a@example.test" })).toBeVisible()
  const storage = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }))
  expect(storage).not.toContain("accessToken")
  expect(storage).not.toContain("refreshToken")
  expect(storage).not.toContain(await demoPassword())
  await signOut(page)
  await page.goto("/usuarios")
  await expect(page).toHaveURL(/\/login$/)
  expect(errors).toEqual([])
})

test("V14/V20: lector cambia junta sin mostrar registros del contexto anterior", async ({ page }) => {
  await signIn(page, "demo.lector")
  await enterA(page)
  await expect(page.getByRole("row").filter({ hasText: "demo.admin_a@example.test" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Nuevo usuario", exact: true })).toHaveCount(0)
  let releaseResponse!: () => void
  const responseGate = new Promise<void>((resolve) => { releaseResponse = resolve })
  await page.route("**/juntas/2/usuarios*", async (route) => { await responseGate; await route.continue() })
  const nextRequest = page.waitForRequest((request) => request.method() === "GET" && new URL(request.url()).pathname === "/juntas/2/usuarios")
  try {
    await page.getByRole("button", { name: "Cambiar de junta", exact: true }).click()
    await page.getByRole("menuitem", { name: "Demo Junta B", exact: true }).click()
    await nextRequest
    await expect(page).toHaveURL(/junta=2/)
    // La URL puede cambiar antes del render. Verificamos la tabla mientras B sigue pendiente.
    await expect(page.getByText("Cargando usuarios…", { exact: true })).toBeVisible()
    await expect(page.getByRole("row").filter({ hasText: "demo.admin_a@example.test" })).toHaveCount(0)
    await expect(page.getByRole("row").filter({ hasText: "demo.admin_b@example.test" })).toHaveCount(0)
  } finally {
    releaseResponse()
  }
  await expect(page.getByRole("row").filter({ hasText: "demo.admin_b@example.test" })).toBeVisible()
  await expect(page.getByRole("row").filter({ hasText: "demo.admin_a@example.test" })).toHaveCount(0)
  await page.getByRole("link", { name: "Roles y permisos", exact: true }).click()
  await expect(page.getByRole("button", { name: "Nuevo rol", exact: true })).toHaveCount(0)
})

test("V15/V21: crea cuenta, conserva errores de red y exige cambiar contraseña temporal", async ({ page }) => {
  await signIn(page)
  await enterA(page)
  await page.getByRole("button", { name: "Nuevo usuario", exact: true }).click()
  const username = unique()
  await page.getByLabel("Nombre completo", { exact: true }).fill("Persona de prueba")
  await page.getByLabel("Correo", { exact: true }).fill(`${username}@example.test`)
  await page.getByLabel("Nombre de usuario", { exact: true }).fill(username)
  await page.getByRole("checkbox", { name: "Lector demo", exact: true }).check()
  await page.getByLabel("Contraseña temporal", { exact: true }).fill(temporary)
  await page.route("**/juntas/1/usuarios", (route) => route.request().method() === "POST" ? route.abort() : route.continue())
  await page.getByRole("button", { name: "Registrar usuario", exact: true }).click()
  await expect(page.getByRole("alert").filter({ hasText: "No se pudo conectar" })).toContainText("No se pudo conectar")
  await expect(page.getByLabel("Nombre de usuario", { exact: true })).toHaveValue(username)
  await page.unroute("**/juntas/1/usuarios")
  let releaseReload!: () => void
  const reloadGate = new Promise<void>((resolve) => { releaseReload = resolve })
  await page.route("**/juntas/1/usuarios*", async (route) => {
    if (route.request().method() === "GET") await reloadGate
    await route.continue()
  })
  try {
    await page.getByRole("button", { name: "Registrar usuario", exact: true }).click()
    // La confirmación y la carga de la tabla comparten role=status deliberadamente.
    await expect(page.getByRole("status").filter({ hasText: "Cargando usuarios…" })).toBeVisible()
    await expect(page.getByRole("status").filter({ hasText: "Usuario registrado" })).toContainText("Usuario registrado")
  } finally {
    releaseReload()
  }
  await expect(page.getByText("Cargando usuarios…", { exact: true })).toHaveCount(0)
  await page.unroute("**/juntas/1/usuarios*")
  await signOut(page)
  await signIn(page, username, temporary)
  await expect(page.getByText("Actualizá tu contraseña temporal para continuar.")).toBeVisible()
  const next = "Nueva.Prueba.2026!"
  await page.getByLabel("Contraseña actual", { exact: true }).fill(temporary)
  await page.getByLabel("Nueva contraseña", { exact: true }).fill(next)
  await page.getByLabel("Confirmar contraseña", { exact: true }).fill("distinta")
  await expect(page.getByRole("button", { name: "Cambiar contraseña", exact: true })).toBeDisabled()
  await page.getByLabel("Confirmar contraseña", { exact: true }).fill(next)
  await expect(page.getByText("Las contraseñas coinciden.", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Cambiar contraseña", exact: true }).click()
  await expect(page.getByRole("status").filter({ hasText: "Contraseña actualizada" })).toContainText("Contraseña actualizada")
  await signIn(page, username, next)
  await enterA(page)
  await expect(page.getByRole("button", { name: "Nuevo usuario", exact: true })).toHaveCount(0)
})

test("V15: recupera una cuenta desde el correo local y el formulario real", async ({ page, request }) => {
  const account = await createAccount(request)
  await page.goto("/olvide-contrasena")
  await page.getByLabel("Correo electrónico", { exact: true }).fill(account.email)
  await page.getByRole("button", { name: "Enviar enlace", exact: true }).click()
  await expect(page.getByRole("status").filter({ hasText: "Si la cuenta está disponible" })).toContainText("Si la cuenta está disponible")
  const directory = new URL("../../Backend/.local/security-e2e/mail/", import.meta.url)
  let resetUrl: string | undefined
  await expect.poll(async () => {
    for (const file of await readdir(directory)) {
      const mail = JSON.parse(await readFile(new URL(file, directory), "utf8"))
      if (mail.email === account.email) resetUrl = mail.url
    }
    return Boolean(resetUrl)
  }).toBeTruthy()
  await page.goto(resetUrl!)
  await expect(page).not.toHaveURL(/token=/)
  await page.getByLabel("Nueva contraseña", { exact: true }).fill("Recuperada.Prueba.2026!")
  await page.getByLabel("Confirmar contraseña", { exact: true }).fill("Recuperada.Prueba.2026!")
  await page.getByRole("button", { name: "Cambiar contraseña", exact: true }).click()
  await expect(page.getByRole("status").filter({ hasText: "Contraseña actualizada" })).toContainText("Contraseña actualizada")
  await signIn(page, account.username, "Recuperada.Prueba.2026!")
  await expect(page).toHaveURL(/\/juntas$/)
})

test("V15: perfil guarda el nombre en la API y lo conserva al recargar", async ({ page, request }) => {
  const login = await request.post(`${apiBase}/auth/login`, { data: { login: "demo.admin_b", password: await demoPassword() }, headers: { Origin: origin } })
  expect(login.ok()).toBeTruthy()
  const body = await login.json()
  const changedName = `Nombre UI ${unique()}`
  try {
    await signIn(page, "demo.admin_b")
    await page.goto("/mi-perfil")
    await page.getByLabel("Nombre completo", { exact: true }).fill(changedName)
    await page.getByRole("button", { name: "Guardar datos", exact: true }).click()
    await expect(page.getByRole("status").filter({ hasText: "Nombre actualizado" })).toHaveText("Nombre actualizado")
    await page.reload()
    await expect(page.getByLabel("Nombre completo", { exact: true })).toHaveValue(changedName)
  } finally {
    await request.patch(`${apiBase}/auth/me`, { headers: { Authorization: `Bearer ${body.accessToken}` }, data: { name: body.user.name } }).catch(() => {})
  }
})

test("V15: superadmin crea rol, asigna permisos y lo habilita para la junta", async ({ page }) => {
  await signIn(page, "demo.root")
  await enterA(page)
  await page.getByRole("link", { name: "Roles y permisos", exact: true }).click()
  await page.getByRole("button", { name: "Nuevo rol", exact: true }).click()
  const code = unique().replaceAll(".", "_").toUpperCase()
  const name = `Rol ${code}`
  await page.getByLabel("Código del rol", { exact: true }).fill(code)
  await page.getByLabel("Nombre del rol", { exact: true }).fill(name)
  await page.getByRole("checkbox", { name: /usuarios\.ver/ }).check()
  await page.getByRole("button", { name: "Guardar rol", exact: true }).click()
  await expect(page.getByRole("status").filter({ hasText: "Rol guardado" })).toHaveText("Rol guardado")
  await expect(page.getByRole("row").filter({ hasText: code })).toContainText("usuarios.ver")
  await page.reload()
  await expect(page.getByRole("row").filter({ hasText: code })).toBeVisible()
  await page.getByRole("tab", { name: "Roles de esta junta", exact: true }).click()
  await page.getByRole("checkbox", { name, exact: true }).check()
  await page.getByRole("button", { name: "Guardar roles habilitados", exact: true }).click()
  await expect(page.getByRole("status").filter({ hasText: "Roles habilitados actualizados" })).toHaveText("Roles habilitados actualizados")
  await page.reload()
  await page.getByRole("tab", { name: "Roles de esta junta", exact: true }).click()
  await expect(page.getByRole("checkbox", { name, exact: true })).toBeChecked()
})

test("V13: un 401 recuperable refresca la sesión y reintenta una consulta", async ({ page }) => {
  await signIn(page)
  await enterA(page)
  let intercepted = false
  await page.route("**/juntas/1/usuarios*", async (route) => {
    if (!intercepted) { intercepted = true; await route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: { code: "UNAUTHORIZED", message: "Sesión vencida" } }) }) }
    else await route.continue()
  })
  await page.reload()
  await expect(page.getByRole("row").filter({ hasText: "demo.admin_a@example.test" })).toBeVisible()
  expect(intercepted).toBeTruthy()
})

test("V15: administra roles de miembro, baja local y cuenta global", async ({ page, request }) => {
  const account = await createAccount(request)
  await signIn(page, "demo.root")
  await enterA(page)
  const search = page.getByRole("textbox", { name: "Buscar usuarios en esta página" })
  // La búsqueda está limitada a la página; la cuenta más reciente puede estar al final.
  while (!(await page.getByRole("row").filter({ hasText: account.email }).count())) {
    await page.getByRole("button", { name: "Siguiente", exact: true }).click()
    await expect(page.getByText("Cargando usuarios…")).toHaveCount(0)
  }
  await search.fill(account.username)
  await page.getByRole("button", { name: `Acciones de ${account.username}`, exact: true }).click()
  await page.getByRole("menuitem", { name: "Editar roles", exact: true }).click()
  await expect(page.getByRole("checkbox", { name: "Lector demo", exact: true })).toBeChecked()
  await page.getByRole("checkbox", { name: "Administrador demo", exact: true }).check()
  await page.getByRole("button", { name: "Guardar cambios", exact: true }).click()
  await expect(page.getByRole("row").filter({ hasText: account.email })).toContainText("Administrador demo")
  page.once("dialog", (dialog) => dialog.accept())
  await page.getByRole("button", { name: `Acciones de ${account.username}`, exact: true }).click()
  await page.getByRole("menuitem", { name: "Desactivar acceso", exact: true }).click()
  await expect(page.getByRole("row").filter({ hasText: account.email })).toContainText("Sin acceso")
  await page.getByRole("tab", { name: "Cuentas globales", exact: true }).click()
  await expect(page.getByText("Cargando usuarios…")).toHaveCount(0)
  while (!(await page.getByRole("row").filter({ hasText: account.email }).count())) {
    await page.getByRole("button", { name: "Siguiente", exact: true }).click()
    await expect(page.getByText("Cargando usuarios…")).toHaveCount(0)
  }
  await search.fill(account.username)
  await page.getByRole("button", { name: `Acciones de ${account.username}`, exact: true }).click()
  await page.getByRole("menuitem", { name: "Editar cuenta global", exact: true }).click()
  await expect(page.getByRole("switch", { name: "Superadministrador", exact: true })).not.toBeChecked()
  await page.getByLabel("Nombre completo", { exact: true }).fill("Cuenta editada desde UI")
  await page.getByRole("switch", { name: "Cuenta global activa", exact: true }).uncheck()
  await page.getByRole("button", { name: "Guardar cambios", exact: true }).click()
  await expect(page.getByRole("row").filter({ hasText: account.email })).toContainText("Cuenta editada desde UI")
  await expect(page.getByRole("row").filter({ hasText: account.email })).toContainText("Inactiva")
})

test("V15: crea permiso y actualiza su descripción conservando el código", async ({ page }) => {
  await signIn(page, "demo.root")
  await enterA(page)
  await page.getByRole("link", { name: "Roles y permisos", exact: true }).click()
  await page.getByRole("tab", { name: "Permisos", exact: true }).click()
  await page.getByRole("button", { name: "Nuevo permiso", exact: true }).click()
  const code = unique()
  await page.getByLabel("Código del permiso", { exact: true }).fill(code)
  await page.getByLabel("Descripción del permiso", { exact: true }).fill("Permiso de prueba UI")
  await page.getByRole("button", { name: "Guardar permiso", exact: true }).click()
  await expect(page.getByRole("row").filter({ hasText: code })).toContainText("Permiso de prueba UI")
  await page.getByRole("button", { name: `Editar permiso ${code}`, exact: true }).click()
  await expect(page.getByLabel("Código del permiso", { exact: true })).toHaveAttribute("readonly", "")
  await page.getByLabel("Descripción del permiso", { exact: true }).fill("Descripción corregida UI")
  await page.getByRole("button", { name: "Guardar permiso", exact: true }).click()
  await expect(page.getByRole("row").filter({ hasText: code })).toContainText("Descripción corregida UI")
})

test("V13: dos pestañas restauran sesión y logout limpia ambas", async ({ page, context }) => {
  await signIn(page)
  await enterA(page)
  const second = await context.newPage()
  await second.goto("/usuarios?junta=1")
  await expect(second.getByRole("row").filter({ hasText: "demo.admin_a@example.test" })).toBeVisible()
  await Promise.all([page.reload(), second.reload()])
  await expect(page.getByRole("table")).toBeVisible()
  await expect(second.getByRole("table")).toBeVisible()
  await signOut(page)
  await expect(second).toHaveURL(/\/login$/)
})
