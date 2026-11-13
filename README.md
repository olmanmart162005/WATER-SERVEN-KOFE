# Water 7 — Gestión de juntas de agua

Proyecto universitario de Seminario de Vinculación. Contiene frontend React, API Fastify y acceso a PostgreSQL en Neon. El plan de entregas Water 7 sigue siendo la referencia del equipo.

## Documentación

| Documento | Para qué sirve |
| --- | --- |
| **Este README** | Instalación, inicio rápido y estado general |
| **[RULES.md](RULES.md)** | Reglas de trabajo del equipo: carriles por área, permisos, pull requests, QA. **Leer antes de contribuir** |
| **[Guía técnica](docs/GUIA_TECNICA.md)** | API, seguridad, BD, pruebas, pendientes y despliegue |
| **[SPEC.md](SPEC.md)** | Contrato del producto: objetivo, restricciones, interfaces, invariantes y bugs |
| **[Bitácora](docs/BITACORA.md)** | Historial de cambios, lo más reciente arriba |
| **[docs/solicitudes/](docs/solicitudes/)** | Solicitudes de traspaso entre áreas, una carpeta por área destino |
| **[docs/analisis/](docs/analisis/)** | Análisis completos, una carpeta por área, con timestamp en el nombre |

`CLAUDE.md`, `AGENTS.md`, `FORMAT.md`, `Frontend/CLAUDE.md` y las carpetas de skills son instrucciones para herramientas de IA.

La documentación propia de [Frontend](Frontend/README.md) y sus lineamientos se conservan por separado.

## Estado del sprint 1

| Bloque | Estado registrado |
| --- | --- |
| API base | Fastify, Zod, CORS, errores estándar y OpenAPI integrados |
| Seguridad | Login/logout, refresh, recuperación, cambio inicial, perfil, usuarios y roles por junta |
| Operaciones Backend | Juntas, configuración, sectores, calles, tipos/tarifas, calendario de distribución y bitácora integrados |
| Auditoría | Escritor común; modificación y bitácora en una transacción, con actor/junta/IP |
| Frontend conectado | Autenticación, perfil, usuarios/roles, juntas/configuración, catálogos, calendario y bitácora |
| Base de development | Referencia del 5 de noviembre: 31 tablas, 291 columnas de tablas y 14 vistas; introspección y comprobación de arranque en solo lectura |
| Última verificación registrada | 163 pruebas backend y 20 E2E aprobadas; tipos, lint y compilaciones correctos, con advertencias existentes de frontend |

**No está cerrada todavía la aceptación del sprint.** Falta validar los recorridos con las cuentas de Neon, el login de aplicación, el correo real, la concurrencia y QA. Las pantallas operativas y la programación del calendario ya consumen la API; su validación automática usa una base local aislada. Registro público sigue pendiente de definición; abonados y pagos corresponden a otros sprints.

El usuario asumió completar también los bloques pendientes de Astrid y Miguel. La integración anterior se fusionó en `develop`; la nueva conexión de pantallas (incluido el calendario) permanece local, pendiente de commit y PR a `develop`. Ver [lista única de pendientes y orden de cierre](docs/GUIA_TECNICA.md#cierre).

## Cómo trabajamos

- **Carriles:** Frontend, Backend, DBA, QA y Docs/CI. Cada quien modifica solo su área; si necesita algo de otra, abre una solicitud en `docs/solicitudes/<area>/`.
- **Ramas y PR:** todo desarrollo entra por pull request a `develop`, aceptado por el coordinador de Backend o Frontend. Solo la coordinadora de QA abre y acepta el PR de `develop` a `main`, tras validar. Nadie hace push directo.
- **IA:** no hace commits, PR ni cambios de infraestructura; pregunta ante la duda y planea antes de ejecutar. Detalle en [RULES.md](RULES.md).

## Stack

| Capa | Tecnologías |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| Backend | Node.js 24, TypeScript, Fastify 5, Zod, OpenAPI/Swagger |
| Datos | PostgreSQL en Neon, Drizzle ORM/Kit, pg y SQL parametrizado |
| Seguridad | JWT con jose, Argon2id, refresh HttpOnly y rate limiting |
| Correo | Nodemailer y SMTP |
| Pruebas y automatización | Vitest, PGlite, Playwright/Chromium, Oxlint, Husky y GitHub Actions |

## Instalar

Con Node.js 24, npm y Git, ejecutar desde la raíz:

```sh
npm ci
npm run setup
```

En PowerShell se puede usar `npm.cmd` si una política bloquea `npm.ps1`. Crear archivos de entorno desde los ejemplos solo si no existen; no sobrescribir credenciales locales. No versionar `.env`, `.env.local` ni `Backend/.local/`.

## Iniciar con Neon development

Configurar `Backend/.env` con `DATABASE_URL_DEV`, `DATABASE_URL_DIRECT_DEV` y `JWT_SECRET` privados. Usar `NODE_ENV=development`, `CORS_ORIGINS=http://localhost:5174,http://localhost:3000` y `AUTH_FRONTEND_URL=http://localhost:5174`. La [guía](docs/GUIA_TECNICA.md#configuracion) detalla todas las variables y la selección DEV/PROD.

En `Frontend/.env.local`:

```dotenv
VITE_API_URL=http://localhost:3000
```

Iniciar cada servicio en una terminal:

```sh
npm --prefix Backend run dev
```

```sh
npm --prefix Frontend run dev -- --host localhost --port 5174 --strictPort
```

| Servicio | URL |
| --- | --- |
| Login | http://localhost:5174/login |
| Swagger | http://localhost:3000/docs/ |
| OpenAPI JSON | http://localhost:3000/docs/json |
| Health | http://localhost:3000/health |

Usar las credenciales entregadas por DBA. La API no tiene página en `/`; un 404 allí no significa que el servidor esté apagado. Las cuentas se crean desde una sesión administradora, no mediante registro público.

## Iniciar demo sin Neon

Cambiar `VITE_API_URL` a `http://localhost:3001` y ejecutar `npm --prefix Backend run dev:security-demo`. Iniciar el frontend igual que arriba. Swagger queda en el puerto 3001.

La primera ejecución genera `Backend/.local/security-demo-development/credentials.json`. Copiar solo `password` para ingresar con `demo.root`, `demo.admin_a`, `demo.admin_b` o `demo.tesorero`; `jwtSecret` es interno. Esas cuentas pertenecen únicamente a la demo local. Ver [recorridos manuales](docs/GUIA_TECNICA.md#pruebas-manuales).

## Verificar

```sh
npm run check
npm run test:e2e
```

Para E2E, instalar Chromium una vez con `npx playwright install chromium` desde `Frontend/`. Playwright inicia API 3101 y frontend 5184 con PostgreSQL aislado; no utiliza Neon ni la demo manual.

Husky verifica backend/frontend antes del commit. [GitHub Actions](.github/workflows/ci.yml) ejecuta Backend, Frontend y E2E en push/PR. CI publica resultados; bloquear merges requiere reglas de protección activas. [Detalle de pruebas y CI](docs/GUIA_TECNICA.md#pruebas).

## Despliegue propuesto

Dos servicios Render, cada uno con frontend compilado y API: `develop` → QA/Neon QA y `main` → versión estable/Neon production. Aún requiere aprobación, empaquetado y configuración; no hay despliegue remoto preparado como parte de esta documentación. [Proceso, responsables y costos](docs/GUIA_TECNICA.md#despliegue).

## Estructura

```text
Backend/src/                    API, seguridad, módulos y auditoría
Backend/test/                   Pruebas unitarias y SQL/HTTP
Backend/src/db/generated-development/  Contrato DBA vigente
Backend/database/reference/     Comportamiento SQL para fixtures
Frontend/src/                   Interfaz React
Frontend/e2e/                   Pruebas Playwright
.github/workflows/              CI
.husky/                         Verificación antes del commit
RULES.md                        Reglas de trabajo del equipo
SPEC.md                         Contrato del producto: invariantes, tareas pendientes y bugs
docs/GUIA_TECNICA.md            Referencia técnica central
docs/BITACORA.md                Historial de cambios
docs/solicitudes/<area>/        Traspasos entre áreas
docs/analisis/<area>/           Análisis completos con timestamp
```
