# Frontend — Juntas de Agua

Aplicación React y TypeScript construida con Vite, Tailwind CSS y componentes shadcn/ui. El bloque de seguridad del sprint 1 consume la API: login, perfil, recuperación, usuarios, roles, permisos y selección de junta.

La instalación completa, las cuentas de demostración y las verificaciones de commits y pull requests están en el [README del repositorio](../README.md).

## Desarrollo local

Desde la raíz del repo, instalá las dependencias y levantá primero la API demo:

```sh
npm ci
npm run setup
npm --prefix Backend run dev:security-demo
```

Creá `Frontend/.env.local` a partir de `.env.example` si todavía no existe. La demo usa:

```dotenv
VITE_API_URL=http://localhost:3001
```

En otra terminal, desde la raíz:

```sh
npm --prefix Frontend run dev -- --host localhost --port 5174 --strictPort
```

Abrí http://localhost:5174/login. Los archivos `.env.local` y las credenciales generadas están excluidos de Git.

## Scripts

Estos comandos se ejecutan dentro de `Frontend`:

| Comando | Uso |
| --- | --- |
| `npm run dev` | Servidor de desarrollo; agregá los argumentos de puerto indicados arriba para la demo |
| `npm run build` | Revisión de tipos y compilación para producción |
| `npm run lint` | Revisión de código con Oxlint |
| `npm run preview` | Vista local de una compilación; necesita una API configurada |
| `npm run test:e2e` | Pruebas Playwright con API y base local aisladas |

Para instalar el navegador de pruebas: `npx playwright install chromium`. En Linux de CI se utiliza `npx playwright install --with-deps chromium`. Playwright gestiona sus servidores en los puertos 3101 y 5184; no utiliza la demo manual ni Neon.

En CI se rechazan pruebas marcadas con `test.only` y se genera un reporte HTML. Si la suite falla, GitHub Actions conserva el diagnóstico durante 7 días.

## Sesión y alcance

El access token se conserva en memoria y la cookie HttpOnly restaura la sesión al recargar. Los menús y las rutas reflejan permisos; el backend verifica la autorización en cada operación.

La selección de junta establece el contexto. Las pantallas de juntas/configuración, catálogos, calendario de distribución y bitácora ya consumen la API, con accesos según permisos y sin datos simulados en esas pantallas. Calendario permite programar/editar/cancelar turnos por fecha y generarlos desde el ciclo DBA; la ejecución real de turnos queda fuera de esta integración. Abonados y pagos también quedan fuera. El [contrato de seguridad](../docs/GUIA_TECNICA.md#seguridad) y la [guía manual](../docs/GUIA_TECNICA.md#pruebas-manuales) describen los flujos disponibles.

## Módulos de Cobros, Finanzas, Tarifas y Servicio (documentación para QA)

Las pantallas de **Cobros** (cargos, emisión masiva, caja, pagos por verificar, morosos), **Finanzas** (cuentas, libro de movimientos, saldos de corte, categorías y mapeo, informes), **Tarifa por conexión** e **Interrupciones y Mantenimientos** se construyen contra un contrato acordado con Backend ([`docs/solicitudes/backend/`](../docs/solicitudes/backend/)). Mientras Backend no publica esos endpoints, **solo en desarrollo** muestran datos de demostración en memoria, con la insignia «Datos de demostración»; nada se envía al servidor y no existen en una compilación de producción (excepción temporal a SPEC V29, tarea T32).

Qué hace cada pantalla, sus flujos, reglas, criterios de aceptación y casos de prueba están en **[`docs/`](docs/README.md)**. Empezá por [Cómo probar](docs/qa/00-como-probar.md).

## Modelo DBA vigente

Cada cuenta pertenece a una sola junta. Los formularios separan primer/segundo nombre y primer/segundo
apellido. La edición de roles muestra capacidades de solo lectura; no hay catálogo mutable de permisos.
Superadmin administra la plataforma y admin_jN administra usuarios de N. Tesorero, secretario,
fontanero, cobrador y códigos desconocidos no tienen administración de usuarios/roles.

La demo actual usa `Backend/.local/security-demo-development/` y los E2E usan
`Backend/.local/security-e2e-<UUID>/`, nueva por ejecución. Las carpetas anteriores se conservan y no se convierten automáticamente.
