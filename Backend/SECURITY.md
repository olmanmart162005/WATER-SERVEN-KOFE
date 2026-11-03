# Seguridad — contrato de integración del sprint 1

## Estado

Backend implementado y probado localmente. La ejecución contra Neon requiere que DBA revise y aplique
`database/proposals/001_security.sql`, cargue semillas y confirme development/qa. El agente no aplicó DDL
en Neon. Frontend debe conectar formularios y guards; despliegue y aprobación QA siguen pendientes.

Mientras tanto se puede utilizar la API local aislada:

```bash
npm ci
npm run dev:security-demo
# En otra terminal:
npm run smoke:security-demo
```

Swagger: <http://localhost:3001/docs>. Usuarios y contraseña aleatoria compartida de demostración:
`.local/security-demo/credentials.json`. Usuarios: `demo.root` (superadmin), `demo.admin_a`,
`demo.lector` (lectura en ambas juntas), `demo.admin_b`. PostgreSQL embebido persiste solo en
`.local/security-demo/postgres`. Los enlaces de recuperación se escriben en `.local/security-demo/mail`.
La demo escucha en loopback y no carga ni utiliza `DATABASE_URL` de Neon.

## Sesión

`POST /auth/login` recibe `{ "login": "usuario o correo", "password": "..." }` y devuelve:

```json
{
  "accessToken": "JWT",
  "expiresIn": 900,
  "user": { "id": 2, "username": "usuario", "email": "usuario@example.test", "name": "Nombre", "active": true, "superadmin": false, "mustChangePassword": false },
  "juntas": [{ "id": 1, "name": "Junta A", "roles": [{ "id": 1, "name": "Administrador" }], "permissions": ["usuarios.ver"] }]
}
```

El refresh token se entrega exclusivamente en cookie `water7_refresh`, HttpOnly, Path `/auth`,
Secure en producción y SameSite configurable. Access token en memoria del frontend; enviarlo como
`Authorization: Bearer <accessToken>`. No guardar contraseñas, hashes ni refresh tokens en el estado
de las tablas de usuarios. Usar `credentials: 'include'` en login y refresh.

Cada petición protegida consulta sesión, versión de credenciales y estado del usuario. Los permisos
y la membresía se consultan para la junta solicitada. Cambiar la junta en el cliente no concede acceso.
Un superadmin puede listar todas las juntas; para los demás se devuelven sus membresías activas.

Por defecto: JWT 15 minutos, sesión absoluta 8 horas, inactividad 30 minutos y recuperación 15 minutos.
Variables: `AUTH_ACCESS_SECONDS`, `AUTH_SESSION_SECONDS`, `AUTH_IDLE_SECONDS`, `AUTH_RESET_SECONDS`.
Los límites son configurables; deben validarse con QA. Refresh rota dentro de una transacción, conserva
hashes consumidos y revoca la sesión completa si un token consumido se reutiliza. Frontend debe
serializar refresh concurrentes (una promesa compartida y coordinación entre pestañas), evitando reutilizar el mismo token.

`POST /auth/refresh` y `POST /auth/logout` requieren un `Origin` de `CORS_ORIGINS`; es la protección
adicional para las operaciones con cookie. Login rechaza orígenes presentes que no estén permitidos.
No hay refresh token en el cuerpo JSON. Logout exige el access token; al vencer, refrescar primero
si la sesión sigue activa. Un 401 final limpia el estado del cliente y redirige a login.

Si `mustChangePassword=true`, solo se permite consultar `/auth/me`, refrescar, cerrar sesión y cambiar
contraseña. Después del cambio/reset se revocan todas las sesiones y se requiere un nuevo login.
No hay registro público: las cuentas son creadas por usuarios autorizados dentro de una junta.

## Endpoints

Todas las rutas usan los errores estándar de la API. Las respuestas privadas llevan `Cache-Control: no-store`.

| Método y ruta | Entrada / autorización |
| --- | --- |
| `POST /auth/login` | `login`, `password`; 401 genérico si no existe, falla o está inactivo |
| `POST /auth/refresh` | Cookie + Origin permitido |
| `POST /auth/logout` | Bearer + Origin permitido; revoca sesión |
| `GET /auth/me` | Cuenta y membresías activas |
| `PATCH /auth/me` | `{name}`; perfil propio |
| `POST /auth/change-password` | `{currentPassword,newPassword}` |
| `POST /auth/forgot-password` | `{email}`; respuesta 202 genérica |
| `POST /auth/reset-password` | `{token,newPassword}`; uso único y versión de credenciales vigente |
| `GET /juntas` | Juntas accesibles; no implementa CRUD de Astrid |
| `GET /juntas/:juntaId/usuarios` | `usuarios.ver`; query `limit` 1–100, `offset` |
| `POST /juntas/:juntaId/usuarios` | `usuarios.crear` y `usuarios.asignar_roles`; `{username,email,name,password,roleIds}` |
| `PATCH /juntas/:juntaId/usuarios/:usuarioId/membresia` | `usuarios.editar`; `{active}` |
| `PUT /juntas/:juntaId/usuarios/:usuarioId/roles` | `usuarios.asignar_roles`; `{roleIds}` |
| `GET /juntas/:juntaId/roles` | `roles.ver`; roles habilitados |
| `PUT /juntas/:juntaId/roles` | Solo superadmin; `{roleIds}`; no retira roles que conservan referencias |
| `GET /roles` | Solo superadmin; catálogo global |
| `POST /roles` | Solo superadmin; `{code,name,description?}` |
| `PUT /roles/:rolId` | Solo superadmin; `{code,name,description?}` |
| `PUT /roles/:rolId/permisos` | Solo superadmin; `{permissionIds}` |
| `GET /permisos` | Solo superadmin |
| `POST /permisos` | Solo superadmin; `{code,description?}` |
| `PATCH /permisos/:permisoId` | Solo superadmin; `{description}`; código inmutable |
| `GET /usuarios` | Solo superadmin; cuentas globales con `limit`, `offset` |
| `PATCH /usuarios/:usuarioId` | Solo superadmin; campos opcionales `username,email,name,active,superadmin`; revoca sesiones del destinatario |

Contraseñas nuevas: 12–128 caracteres, Argon2id (19 MiB, 2 iteraciones, paralelismo 1),
siguiendo el mínimo de [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
Login admite hashes bcrypt existentes y los actualiza a Argon2id tras verificar correctamente.
Los cuerpos son estrictos: un campo inesperado, por ejemplo `superadmin` al crear un usuario de junta,
produce 400. IDs y roles repetidos se rechazan. Usuario y correo son únicos sin distinción de
mayúsculas ni espacios externos. Un login con `@` se interpreta como correo.

## Reglas de administración

Los roles son globales. Administradores de junta solo asignan roles de `junta_roles_asignables`
cuyos permisos estén contenidos en sus propios permisos de esa junta. No pueden cambiar su propia
membresía ni gestionar membresías de superadministradores o de privilegios superiores.
Un administrador puede crear una cuenta nueva; vincular una cuenta global existente a una nueva
junta requiere superadmin. El correo o nombre de una cuenta existente no se usa para apropiarse de ella.

Las bajas son por membresía. Nombre de perfil propio y edición global de cuentas tienen endpoints
separados. Un superadmin no puede desactivar ni retirar su propio privilegio mediante edición global.
No se implementa eliminación física de cuentas/roles referenciados: se conservan trazabilidad y FK.

Cada cambio de seguridad y el registro en `bitacora` comparten transacción. Los detalles contienen
identificadores de roles/permisos o nombres de campos afectados, sin contraseñas ni tokens.
Coordinar con Miguel este punto para reutilizar su componente transversal cuando esté disponible.

## Integración con otros módulos

`SecurityService.identity(accessToken)` valida el JWT. Para autorizar una operación de junta:
`service.authorize(identity, juntaId, 'catalogos.editar')`. Eso comprueba sesión, membresía y permiso.
El módulo igualmente debe filtrar cada consulta por `junta_id`; autorizar una junta no autoriza IDs de otra.
Registrar los permisos nuevos en el catálogo DBA. Para operaciones sensibles puede utilizarse
`service.withActor(identity, async (tx, user) => { ... })`, autorizando con `tx.authorize` y utilizando
la conexión transaccional del mismo `tx` para el cambio y su bitácora.

Astrid debe coordinar el listado `GET /juntas` ya implementado aquí para evitar registrar la misma ruta.
La edición de configuración y los catálogos operativos siguen en su módulo. Los datos de abonados y
cobros del frontend corresponden al sprint 2 y aún no están conectados por este cambio.

## Correo y despliegue

Sin SMTP en development se escriben correos `.eml` en `Backend/.local/mail/`; esa carpeta está
excluida de Git. Producción requiere `SMTP_HOST`, `SMTP_FROM` válido, `SMTP_PORT` y, si corresponde,
`SMTP_USER`/`SMTP_PASSWORD`. El transporte exige TLS. Los fallos invalidan el token generado y
mantienen la respuesta HTTP genérica; se emite un aviso sin direcciones ni secretos.

`AUTH_FRONTEND_URL` es un origen de `CORS_ORIGINS` y debe usar HTTPS en producción. Para frontend/API
en sitios diferentes, revisar `AUTH_COOKIE_SAME_SITE=none`, cookies Secure y las restricciones del navegador;
preferir dominios de despliegue compatibles. En QA verificar entrega real del correo y caducidad.

Rate limit por IP en login, refresh, cambio y recuperación: 10 peticiones/minuto por ruta. El almacén
actual está en memoria por proceso; antes de usar varias réplicas hay que compartir ese estado.

## Verificación y límites de esta entrega

Pruebas con PostgreSQL embebido PGlite (SQL y triggers reales), HTTP con Fastify y humo contra el
servidor demo. La prueba de refresh concurrente usa una conexión embebida serializada; QA todavía
debe repetir concurrencia y permisos contra PostgreSQL/Neon con conexiones separadas.

`npm audit` ya no reporta avisos altos/críticos después de actualizar Swagger UI y Vitest. Permanecen
avisos moderados transitivos de herramientas y archivos estáticos; revisar soluciones compatibles sin
aplicar downgrades automáticos. El frontend de seguridad ya está conectado y verificado mediante Playwright en local.
No se certifica el release hasta migración DBA, pruebas API/E2E contra Neon en QA y aprobación del equipo.

## Frontend conectado en este sprint

React consume los endpoints de autenticación, perfil, usuarios, roles, permisos y membresías.
`VITE_API_URL` configura el origen de la API. En local: frontend `http://localhost:5174`,
API demo `http://localhost:3001`. Para el servidor real, ajustar también `CORS_ORIGINS`
y `AUTH_FRONTEND_URL` al origen del frontend; configurar sus valores reales antes de desplegar.

El access token vive en memoria; recargar restaura la sesión con la cookie HttpOnly. El cliente
serializa refresh mediante Web Locks y sincroniza cierre/cambio de sesión entre pestañas con
BroadcastChannel. No almacena credenciales ni JWT en localStorage/sessionStorage; solo recuerda
el ID de junta, que valida contra las juntas accesibles al usuario. Guards y menús reflejan permisos;
la autorización definitiva siempre se realiza en el servidor.

No se habilita registro público. La creación de cuentas exige permisos de administración y obliga
al primer cambio de contraseña. Juntas se consulta para elegir contexto; no se conecta su CRUD,
catálogos, abonados ni pagos en este bloque. Ver la guía manual y `Frontend/e2e/security.spec.ts`.
