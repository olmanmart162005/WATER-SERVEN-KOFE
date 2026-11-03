# Water 7 — Sprint 1: backend security

## §G
Auth, sesiones revocables, usuarios, RBAC multi-junta funcionales sobre API Fastify existente.

## §C
- Node 24, TypeScript, Fastify, Zod, Drizzle, PostgreSQL/Neon.
- Rama `feature/auth-rbac-users`; API base Miguel integrada.
- DBA revisa/aplica SQL en development/qa; agente prepara SQL, pruebas locales; cero DDL en Neon.
- Roles globales: edición solo superadmin; asignación por junta limitada por catálogo habilitado & permisos actor.
- Frontend integración & despliegue QA: otros equipos; SMTP producción requiere configuración.
- Usuario autoriza avance autónomo; sin push ni mensajes externos.

## §I
- I.auth: `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/me`, `/auth/change-password`, `/auth/forgot-password`, `/auth/reset-password`.
- I.admin: `/juntas`, `/juntas/:juntaId/usuarios`, `/juntas/:juntaId/usuarios/:usuarioId/roles`, `/roles`, `/permisos`, `/juntas/:juntaId/roles`.
- I.db: propuesta `Backend/database/proposals/001_security.sql`; repositorio PostgreSQL transaccional; tokens SHA-256; password Argon2id.
- I.config: `DATABASE_URL`, `JWT_SECRET`, TTL configurables, cookie refresh HttpOnly, orígenes permitidos, SMTP o buzón local development.
- I.errors: formato Miguel `{error:{code,message,details?}}`; OpenAPI Zod.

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

## §T
id|status|task|cites
T1|x|solicitud DBA, SQL, contrato permisos; PostgreSQL embebido verificado|I.db,V5,V10
T2|x|dependencias, cripto, config & repositorio SQL; typecheck verificado|I.config,V1,V3,V7
T3|x|auth HTTP, sesiones, recuperación, cambio password; pruebas locales|I.auth,V1,V2,V3,V6,V8,V9,V12
T4|x|usuarios, roles, permisos, asignaciones por junta; pruebas locales|I.admin,V4,V5,V7
T5|x|68 pruebas DB/API, build, humo HTTP demo & documentación integración|V1,V2,V3,V4,V5,V6,V7,V8,V9,V10,V11,V12

## §B
id|date|cause|fix
B1|2026-11-03|fixture ejecutaba SQL introspectado comentado; cero tablas creadas|V10: extraer DDL solo en PostgreSQL embebido
B2|2026-11-03|contrato previo convertía HTTP 429 en 400; rate limit requiere 429|V9: ampliar código estándar & regresión
B3|2026-11-03|resultados SQL sin DTO genérico no satisfacían esquema Zod|I.errors: DTO explícitos; typecheck
B4|2026-11-03|Drizzle pull desordenaba columnas FK compuestas & operator classes índices|V11: normalizar desde catálogo; probar reconstrucción SQL completa
B5|2026-11-03|builder rate-limit sin statusCode llegaba como 500 al error handler|V9: usar error nativo 429 & serialización común
B6|2026-11-03|token recuperación sin versión sobrevivía cambio externo credenciales|V12: vincular versión & prueba SQL externa
