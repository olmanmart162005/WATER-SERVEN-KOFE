# Water 7 — Sistema de gestión de juntas de agua

Proyecto universitario de Seminario de Vinculación para apoyar la gestión de juntas de agua. El repositorio contiene el frontend, la API, las pruebas y las propuestas de cambios de base de datos.

El trabajo se organiza por sprints. En esta rama, el bloque conectado del sprint 1 incluye autenticación, sesiones, recuperación y cambio de contraseña, perfil, usuarios, roles, permisos y asignaciones por junta.

## Stack

| Capa | Tecnologías |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS y componentes shadcn/ui |
| Backend | Node.js 24, Fastify, TypeScript, Zod y OpenAPI |
| Base de datos | PostgreSQL en Neon; Drizzle para esquema e introspección y `pg` para consultas transaccionales de seguridad |
| Seguridad | JWT, refresh en cookie HttpOnly, Argon2id y autorización por junta |
| Verificación | Vitest, PostgreSQL embebido PGlite, Playwright, Oxlint, Husky y GitHub Actions |

## Requisitos e instalación

Necesitás **Node.js 24**, npm y Git. Ejecutá desde la raíz:

```sh
npm ci
npm run setup
```

El primer comando instala las herramientas compartidas y activa el hook de Git. El segundo instala las dependencias de `Backend` y `Frontend` usando sus respectivos archivos de bloqueo.

Después de actualizar dependencias en una rama, repetí la instalación correspondiente. Cada integrante debe ejecutar `npm ci` en la raíz para activar las verificaciones de sus propios commits.

## Levantar el entorno local

La demo utiliza una base PostgreSQL embebida con datos sintéticos. No requiere Docker, una conexión a Neon ni aplicar cambios en la base compartida.

1. Si todavía no tenés `Frontend/.env.local`, crealo a partir de `Frontend/.env.example`. Debe contener:

   ```dotenv
   VITE_API_URL=http://localhost:3001
   ```

2. En una terminal, levantá la API de demostración:

   ```sh
   npm --prefix Backend run dev:security-demo
   ```

3. En otra terminal, levantá el frontend:

   ```sh
   npm --prefix Frontend run dev -- --host localhost --port 5174 --strictPort
   ```

| Servicio | Dirección |
| --- | --- |
| Login | http://localhost:5174/login |
| Documentación interactiva de la API | http://localhost:3001/docs/ |
| Estado de la API | http://localhost:3001/health |

La primera ejecución genera `Backend/.local/security-demo/credentials.json`. Copiá su campo `password` para iniciar sesión; el campo `jwtSecret` es interno.

| Cuenta | Acceso de demostración |
| --- | --- |
| `demo.root` | Superadministrador de la plataforma |
| `demo.admin_a` | Administración de usuarios en la Junta A |
| `demo.admin_b` | Administración de usuarios en la Junta B |
| `demo.lector` | Consulta de usuarios y roles en ambas juntas |

La demo conserva los datos entre reinicios. Para probar cambios de contraseña, creá una cuenta nueva y conservá las cuentas iniciales. La recuperación escribe el correo en `Backend/.local/security-demo/mail/`; su propiedad `url` abre el formulario de recuperación.

El listado de juntas permite elegir contexto. El CRUD de juntas, los catálogos operativos y los módulos de abonados y pagos quedan fuera de esta integración. Las cuentas se crean por administradores; no hay registro público.

## Conexión con Neon

La demo local y la API configurada para Neon son entornos distintos. Para usar Neon, seguí el [README del backend](Backend/README.md) y configurá `Backend/.env` a partir de su ejemplo, incluyendo la conexión y el secreto JWT.

La integración de seguridad depende de que DBA revise y aplique la [propuesta SQL](Backend/database/proposals/001_security.sql) en los entornos correspondientes. Antes de levantar la API real, verificá su disponibilidad con:

```sh
npm --prefix Backend run security:check
```

La [solicitud DBA](Backend/database/proposals/SOLICITUD_DBA_SPRINT1.md) explica cada cambio y su propósito. Las pruebas automáticas utilizan bases locales aisladas y no necesitan credenciales de Neon. No se deben versionar archivos `.env`, contraseñas ni datos de `Backend/.local/`.

## Verificaciones y pruebas

Desde la raíz:

| Comando | Qué ejecuta |
| --- | --- |
| `npm run check` | Las mismas verificaciones del hook de commit |
| `npm run check:backend` | Tipos TypeScript, pruebas de API/SQL y compilación del backend |
| `npm run check:frontend` | Lint, tipos TypeScript y compilación del frontend |
| `npm run test:e2e` | Pruebas completas de navegador con Playwright |

Para las pruebas de navegador, instalá Chromium una vez:

```sh
cd Frontend
npx playwright install chromium
cd ..
npm run test:e2e
```

También podés usar Chrome instalado. En PowerShell:

```powershell
$env:PLAYWRIGHT_CHANNEL="chrome"
npm run test:e2e
```

Playwright levanta y apaga una API en el puerto **3101** y un frontend en el **5184**. Ambos puertos deben estar disponibles. Los datos quedan en `Backend/.local/security-e2e/`, separados de la demo manual. No necesitás iniciar los servidores de prueba a mano.

La [guía de pruebas manuales](Backend/PRUEBAS_MANUALES_SPRINT1.md) describe los recorridos desde las pantallas y Swagger, con los resultados esperados.

## Commits y pull requests

Trabajamos en ramas `feature/...` y proponemos los cambios mediante pull request.

Antes de cada commit, **Husky** ejecuta `npm run check:commit`. Si una prueba, revisión de tipos, lint o compilación devuelve un error, Git cancela el commit. El hook verifica el estado actual del árbol de trabajo; revisá los archivos que vas a incluir. Las pruebas de navegador se ejecutan en CI y también pueden correrse manualmente con el comando anterior.

El workflow [CI](.github/workflows/ci.yml) se ejecuta al hacer push y al abrir, reabrir o actualizar un pull request:

| Check | Verificaciones |
| --- | --- |
| `Backend` | Tipos, pruebas de API/SQL y compilación |
| `Frontend` | Lint, tipos y compilación |
| `E2E` | Flujos de navegador con Chromium; comienza si pasan los dos checks anteriores |

Si fallan las pruebas de navegador, la ejecución conserva sus reportes, capturas y trazas como artefacto `playwright-failure` durante 7 días. No se requieren secretos de base de datos para este workflow.

Para que un fallo **bloquee el merge**, un administrador debe configurar una regla de protección para la rama de destino y exigir los checks `Backend`, `Frontend` y `E2E`. El workflow por sí solo publica los resultados. Los hooks locales pueden omitirse; CI vuelve a verificar los cambios en GitHub.

La regla está preparada para importar en [`.github/rulesets/main.json`](.github/rulesets/main.json). La [guía de activación y cierre del sprint](docs/CI_Y_CIERRE_SPRINT1.md) detalla el procedimiento y los bloqueos comprobados de permisos y plan del repositorio privado. Versionar el JSON no activa la protección remota.

Referencias de configuración: [Husky](https://typicode.github.io/husky/get-started.html) y [Playwright en CI](https://playwright.dev/docs/ci-intro).

## Estructura y documentación

```text
Backend/                 API, seguridad, acceso a datos y pruebas
  database/proposals/    Propuestas SQL y coordinación con DBA
Frontend/                Aplicación web y pruebas de navegador
.github/workflows/       Verificación automática en GitHub Actions
.husky/                  Hook de verificación antes del commit
SPEC.md                  Alcance, reglas y tareas de implementación
```

- [Backend: instalación y contrato de la API](Backend/README.md)
- [Frontend: desarrollo y configuración](Frontend/README.md)
- [Seguridad: sesiones, permisos y restricciones](Backend/SECURITY.md)
- [Pruebas manuales del sprint 1](Backend/PRUEBAS_MANUALES_SPRINT1.md)
- [Solicitud para DBA](Backend/database/proposals/SOLICITUD_DBA_SPRINT1.md)
