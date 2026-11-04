# Water 7 — Sprint 1: backend security

## §G
Auth, sesiones revocables, usuarios, RBAC multi-junta funcionales sobre API Fastify existente.

## §C
- Node 24, TypeScript, Fastify, Zod, Drizzle, PostgreSQL/Neon.
- Rama `feature/auth-rbac-users`; API base Miguel integrada.
- DBA revisa/aplica SQL en development/qa; agente prepara SQL, pruebas locales; cero DDL en Neon.
- Roles globales: edición solo superadmin; asignación por junta limitada por catálogo habilitado & permisos actor.
- Frontend: usuario autoriza conectar solo su bloque auth/RBAC/usuarios; CRUD juntas/catálogos & otros módulos fuera alcance. QA/despliegue pendientes; SMTP producción requiere configuración.
- Preparación local autorizada en `feature/auth-rbac-users`; pedir & esperar permiso antes de cada commit, creación de rama o cambio en GitHub; sin push automático.

## §I
- I.auth: `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/me`, `/auth/change-password`, `/auth/forgot-password`, `/auth/reset-password`.
- I.admin: `/juntas`, `/juntas/:juntaId/usuarios`, `/juntas/:juntaId/usuarios/:usuarioId/roles`, `/roles`, `/permisos`, `/juntas/:juntaId/roles`.
- I.db: propuesta `Backend/database/proposals/001_security.sql`; repositorio PostgreSQL transaccional; tokens SHA-256; password Argon2id.
- I.config: `DATABASE_URL`, `JWT_SECRET`, TTL configurables, cookie refresh HttpOnly, orígenes permitidos, SMTP o buzón local development.
- I.errors: formato Miguel `{error:{code,message,details?}}`; OpenAPI Zod.
- I.frontend: React/Vite; `VITE_API_URL`; sesión en memoria, refresh cookie, guards & contexto junta autorizado.
- I.ci: Husky pre-commit → `npm run check:commit`; GitHub Actions push/PR → backend, frontend & E2E; instalación raíz + subproyectos.
- I.protection: `.github/rulesets/main.json` importable; guía activación & cierre sprint; aplicación remota requiere admin & plan compatible.

## §V
V1: credencial inválida/inactivo → 401 genérico; hashes/tokens privados ausentes respuestas/logs.
V2: JWT verifica firma, algoritmo, issuer, audience, exp, sesión activa & usuario activo; logout invalida acceso inmediatamente.
V3: refresh rotación atómica; reutilización token consumido revoca sesión; token inventado no revoca sesión ajena.
V4: aislamiento junta & permiso comprobados servidor; membresía/junta inactiva → rechazo; permisos no confiados JWT.
V5: roles/permisos globales modificables solo superadmin; asignación ! whitelist & privilegios actor; administrador no modifica cuenta global compartida ni es_superadmin.
V6: recuperación respuesta genérica, token hash, expiración, uso único; cambio/reset revoca sesiones & tokens reset.
V7: cambios sensibles & bitácora misma transacción; fallo revierte operación; no secretos en detalle.
V8: flag cambio inicial bloquea operaciones hasta cambiar contraseña; login/refresh/me/logout/cambio permiten completar flujo.
V9: cookie refresh HttpOnly; Secure producción; mutaciones cookie validan Origin; login/recuperación limitados; respuestas auth no-store.
V10: migración probada en PostgreSQL local embebido; ninguna migración aplicada en Neon; constraints whitelist y tokens probadas.
V11: FK compuestas e índices generados ! orden/expresiones canónicos pg_constraint/pg_index; snapshot SQL reconstruye PostgreSQL local.
V12: enlace recuperación ! misma versión credencial vigente; cambios externos invalidan enlaces previos.
V13: frontend guarda access token solo memoria; refresh serializado dentro/entre pestañas; logout invalida API & limpia estado; reload restaura cookie.
V14: contexto junta cambia → descartar datos previos; UI muestra solo contexto autorizado; backend conserva V4.
V15: formularios conectados esperan respuesta API; error conserva edición & muestra causa segura; éxito solo tras persistencia.
V16: integración limitada I.auth/I.admin; cero registro público, CRUD juntas/catálogos o módulos futuros nuevos.
V17: E2E usa PostgreSQL/puertos locales exclusivos; no consume cupos ni modifica cuentas de la demo manual; rate limit real permanece probado en backend.
V18: actualizar cliente auth por HMR → cerrar canal anterior & recargar documento; contexto y cliente comparten sesión vigente; login posterior funcional.
V19: pre-commit falla → commit rechazado; CI falla → check rojo; CI sin secretos/Neon, sin migraciones externas; E2E en datos aislados.
V20: E2E transición asíncrona ! sincronizar petición & render; ausencia de datos anteriores probada con respuesta siguiente retenida, sin pausas fijas.

V21: E2E avisos ! selector por rol & mensaje; éxito comprobado mientras tabla recarga con otro status visible.

## §T
id|status|task|cites
T1|x|solicitud DBA, SQL, contrato permisos; PostgreSQL embebido verificado|I.db,V5,V10
T2|x|dependencias, cripto, config & repositorio SQL; typecheck verificado|I.config,V1,V3,V7
T3|x|auth HTTP, sesiones, recuperación, cambio password; pruebas locales|I.auth,V1,V2,V3,V6,V8,V9,V12
T4|x|usuarios, roles, permisos, asignaciones por junta; pruebas locales|I.admin,V4,V5,V7
T5|x|68 pruebas DB/API, build, humo HTTP demo & documentación integración|V1,V2,V3,V4,V5,V6,V7,V8,V9,V10,V11,V12
T6|x|cliente HTTP, sesión, refresh, guards & contexto junta|I.frontend,V2,V4,V8,V13,V14
T7|x|conectar login, cambio, recuperación & perfil|I.auth,V1,V6,V8,V9,V15,V16
T8|x|conectar usuarios, roles, permisos & asignaciones existentes|I.admin,V4,V5,V7,V14,V15,V16
T9|x|11 E2E navegador, regresión 68 backend & guía actualizada|V13,V14,V15,V16,V17
T10|x|corregir sesión tras HMR & regresión aislada navegador|I.frontend,V13,V18
T11|x|README repo, Husky verificado éxito/fallo, CI validado; 68 backend & 12 E2E Chromium modo CI|I.ci,V10,V17,V19
T12|x|regla main importable & guía; esquema oficial/checks/enlaces verificados; activación remota pendiente admin/plan/publicación|I.protection,V19
T13|x|E2E cambio junta: aislamiento durante carga, 15 repeticiones & suite 12/12 modo CI aprobados|I.frontend,V14,V17,V20

T14|~|preparar corrección avisos E2E en rama original; verificar antes de pedir permiso para commit|I.frontend,V15,V17,V21

## §B
id|date|cause|fix
B1|2026-11-03|fixture ejecutaba SQL introspectado comentado; cero tablas creadas|V10: extraer DDL solo en PostgreSQL embebido
B2|2026-11-03|contrato previo convertía HTTP 429 en 400; rate limit requiere 429|V9: ampliar código estándar & regresión
B3|2026-11-03|resultados SQL sin DTO genérico no satisfacían esquema Zod|I.errors: DTO explícitos; typecheck
B4|2026-11-03|Drizzle pull desordenaba columnas FK compuestas & operator classes índices|V11: normalizar desde catálogo; probar reconstrucción SQL completa
B5|2026-11-03|builder rate-limit sin statusCode llegaba como 500 al error handler|V9: usar error nativo 429 & serialización común
B6|2026-11-03|token recuperación sin versión sobrevivía cambio externo credenciales|V12: vincular versión & prueba SQL externa
B7|2026-11-03|E2E compartía demo manual & agotaba límite de sesiones; perfil bloqueado por 429|V17: puertos, DB & límite de pruebas aislados
B8|2026-11-03|E2E paginaba antes de finalizar carga inicial de miembros|V15 existente: esperar carga antes de buscar/paginar; sin nueva regla producto
B9|2026-11-03|HMR reemplazaba cliente auth mientras React conservaba suscripción anterior; login 200 volvía al formulario|V18: recarga controlada & cierre BroadcastChannel anterior
B10|2026-11-03|E2E leía DOM una vez tras cambio URL, antes de render React; carrera intermitente CI|V20: retener respuesta B, esperar carga & aserciones reintentables; conservar V14
B11|2026-11-04|selector status sin mensaje coincidía con confirmación & carga; strict mode CI|V21: filtrar por texto & retener recarga para regresión determinista
