# Water 7 — Sprint 1: backend security

## §G
Cerrar Backend sprint 1: seguridad + juntas/configuración/catálogos + bitácora integrados contra contrato DBA vigente.

## §C
- Node 24, TypeScript, Fastify, Zod, Drizzle, PostgreSQL/Neon.
- Rama autorizada `feature/adaptacion-seguridad-bd-development`, desde develop; cero ramas/commits/push sin permiso expreso.
- DBA revisa/aplica SQL en development/qa; agente prepara SQL, pruebas locales; cero DDL en Neon.
- Modelo DBA: usuarios.junta_id, usuarios_roles & roles por junta; superadmin exacto global, admin_jN administra usuarios/roles asignados de N; demás roles sin administración. Permisos fijos backend, sin catálogo mutable.
- Usuario autoriza completar localmente bloques Astrid & Miguel; frontend sigue limitado auth/RBAC/usuarios. QA/despliegue requieren configuración coordinada; cero mutaciones GitHub ni DDL/DML Neon del agente.
- Preparación local autorizada en `feature/auth-rbac-users`; pedir & esperar permiso antes de cada commit, creación de rama o cambio en GitHub; sin push automático.

## §I
- I.auth: `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/me`, `/auth/change-password`, `/auth/forgot-password`, `/auth/reset-password`.
- I.admin: cuentas de una junta, estado en `/juntas/:juntaId/usuarios/:usuarioId/estado`, asignación local de roles, roles por junta & `/permisos` solo lectura; perfiles con nombres separados.
- I.db: `Backend/src/db/generated-development/` + `Backend/database/reference/development-behavior.sql`; contrato DBA 28 tablas; consultas parametrizadas y transacciones; sin DDL/DML cloud del agente.
- I.config: `NODE_ENV` selecciona `DATABASE_URL_DEV`/`DATABASE_URL_PROD` y sus `DATABASE_URL_DIRECT_DEV`/`DATABASE_URL_DIRECT_PROD`; `JWT_SECRET`, TTL, cookies y correo por entorno.
- I.errors: formato Miguel `{error:{code,message,details?}}`; OpenAPI Zod.
- I.frontend: React/Vite; `VITE_API_URL`; sesión en memoria, refresh cookie, guards & contexto junta autorizado.
- I.ci: Husky pre-commit → `npm run check:commit`; GitHub Actions push/PR → backend, frontend & E2E; instalación raíz + subproyectos.
- I.protection: `.github/rulesets/main.json` importable; guía activación & cierre sprint; aplicación remota requiere admin & plan compatible.
- I.sprint1: juntas/configuración/sectores/calles/tipos-tarifa/tarifas & bitácora HTTP; servicios/repositorios SQL dentro transacción autenticada; calendario pendiente contrato DBA.
- I.docs: README.md inicio/estado; docs/GUIA_TECNICA.md contratos/pruebas/cierre/despliegue; documentación/reglas Frontend conservadas, solo enlaces corregidos.

## §V
V1: credencial inválida/inactivo → 401 genérico; hashes/tokens privados ausentes respuestas/logs.
V2: JWT verifica firma, algoritmo, issuer, audience, exp, sesión activa & usuario activo; logout invalida acceso inmediatamente.
V3: refresh rotación atómica; reutilización token consumido revoca sesión; token inventado no revoca sesión ajena.
V4: aislamiento junta & política comprobados servidor; cuenta/junta/rol inactivos → rechazo correspondiente; permisos no confiados JWT.
V5: roles pertenecen a junta; solo superadmin crea/edita catálogo; admin asigna roles activos de su junta, nunca superadmin ni su propio acceso; cuentas no se trasladan entre juntas.
V6: recuperación respuesta genérica, token hash, expiración, uso único; cambio/reset revoca sesiones & tokens reset.
V7: cambios sensibles & bitácora misma transacción; fallo revierte operación; no secretos en detalle.
V8: flag cambio inicial bloquea operaciones hasta cambiar contraseña; login/refresh/me/logout/cambio permiten completar flujo.
V9: cookie refresh HttpOnly; Secure producción; mutaciones cookie validan Origin; login/recuperación limitados; respuestas auth no-store.
V10: snapshot DBA probado en PostgreSQL embebido; agente no aplica DDL/DML a Neon; FK compuestas de usuarios_roles y tokens verificadas.
V11: FK compuestas e índices generados ! orden/expresiones canónicos pg_constraint/pg_index; snapshot SQL reconstruye PostgreSQL local.
V12: enlace recuperación ! misma versión credencial vigente; cambios externos invalidan enlaces previos.
V13: frontend guarda access token solo memoria; refresh serializado dentro/entre pestañas; logout invalida API & limpia estado; reload restaura cookie.
V14: contexto junta cambia → descartar datos previos; UI muestra solo contexto autorizado; backend conserva V4.
V15: formularios conectados esperan respuesta API; error conserva edición & muestra causa segura; éxito solo tras persistencia.
V16: integración Backend I.auth/I.admin/I.sprint1; frontend auth/RBAC/usuarios; cero registro público ni módulos futuros.
V17: E2E usa PostgreSQL/puertos locales exclusivos; no consume cupos ni modifica cuentas de la demo manual; rate limit real permanece probado en backend.
V18: actualizar cliente auth por HMR → cerrar canal anterior & recargar documento; contexto y cliente comparten sesión vigente; login posterior funcional.
V19: pre-commit falla → commit rechazado; CI falla → check rojo; CI sin secretos/Neon, sin migraciones externas; E2E en datos aislados.
V20: E2E transición asíncrona ! sincronizar petición & render; ausencia de datos anteriores probada con respuesta siguiente retenida, sin pausas fijas.

V21: E2E avisos ! selector por rol & mensaje; éxito comprobado mientras tabla recarga con otro status visible.

V22: NODE_ENV elige exclusivamente DEV o PROD; falta conexión del destino → error sin secretos, nunca fallback entre entornos.
V23: privilegios derivados solo de rol activo superadmin exacto o admin_jN con N igual junta_id; rol desconocido → cero permisos.
V24: nombres/apellidos separados; sin cuentas compartidas, permisos mutables ni asignación a junta ajena; formularios/contratos reflejan modelo.
V25: fixtures reconstruyen las 28 tablas y triggers DBA; E2E sin credenciales cloud.
V26: rutas sprint1 → sesión/rol/junta verificados & operación/auditoría misma transacción; permisos desconocidos denegados; sin callbacks opcionales en runtime.
V27: SQL usa contrato actual: configuración en juntas, calles vía sector, tarifas vía tipo; validación rangos/fechas/importes & conflictos SQL seguros.
V28: calendario sin almacenamiento DBA → dependencia explícita; nunca persistencia simulada, DDL cloud ni tabla inventada en runtime.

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

T14|x|preparar corrección avisos E2E en rama original; verificar antes de pedir permiso para commit|I.frontend,V15,V17,V21

T15|x|selector conexiones DEV/PROD y pruebas; scripts/Drizzle/runtime|I.config,V22
T16|x|introspección canónica development y fixture DBA local|I.db,V10,V11,V25
T17|x|adaptar API auth, cuentas, roles y política fija|I.auth,I.admin,V1,V2,V3,V4,V5,V6,V7,V8,V9,V12,V23,V24
T18|x|adaptar formularios, roles y estado de cuenta|I.frontend,V13,V14,V15,V24
T19|x|regresión API/E2E y documentación; verificación cloud solo lectura|I.db,I.ci,V17,V22,V23,V24,V25
T20|x|adaptar repositorios y contratos juntas/configuración/catálogos; calendario aplazado por usuario|I.sprint1,V10,V11,V27,V28
T21|x|integrar rutas protegidas, política administrativa & auditoría atómica|I.sprint1,I.auth,V4,V5,V7,V8,V26
T22|x|13 pruebas SQL/HTTP app ensamblada, conflictos, aislamiento, rollback & readiness completa|I.sprint1,V1,V4,V7,V10,V26,V27
T23|x|153 backend, frontend lint/tipos/build & 12 E2E aprobados; contrato y límites documentados|I.ci,I.sprint1,V15,V17,V19,V28
T24|.|aceptación Neon/correo/QA con cuentas autorizadas; depende entorno/equipo|I.config,I.sprint1,V6,V9,V10
T25|x|consolidar documentación Backend en dos guías; 9 documentos retirados, reglas Frontend conservadas & enlaces/anclas verificados|I.docs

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
B12|2026-11-04|Drizzle emitió unknown como constructor para bytea en tres columnas|V11: normalizador define customType bytea y verificación de tipos
B13|2026-11-04|SQL introspectado creaba vista financiera antes de su dependencia|V11: ordenar vistas por dependencias y reconstruir snapshot completo
B14|2026-11-04|contratos/tests antiguos admitían calle sin sector, USD & vencimiento 30; helper perdió tipos opcionales|V27: ajustar a BD vigente; tipos explícitos y regresión SQL/HTTP
B15|2026-11-04|comillas SQL anidadas rompieron compilación de test binario|corrección mecánica literal; V27 existente, sin regla nueva
B16|2026-11-04|default HNL rellenó PATCH vacío & autodesactivación se evaluó antes de permiso|V26/V27: default solo PUT; permiso de estado antes de regla negocio; regresión HTTP
B17|2026-11-04|params compartidos publicaron registroId opcional en rutas sin ese segmento|I.errors/V26: esquema params por ruta, IDs obligatorios & regresión OpenAPI
B18|2026-11-04|tsx no arrancó en sandbox Windows: uv_os_get_passwd ENOMEM|limitación entorno, sin cambio producto; E2E fuera sandbox: 12 aprobadas
