# Bitácora

Registro cronológico del trabajo. **Lo más reciente va arriba.** Reglas en `RULES.md` §10.

Formato de entrada nueva:

```
### AAAA-MM-DD · <área> · <título corto>
- Qué cambió:
- Por qué / quién lo pidió:
- Archivos:
- Verificación:
- Bloqueos / solicitudes abiertas:
```

Cuando este archivo crezca, archivar meses anteriores en `docs/bitacora/AAAA-MM.md`.

---

### 2026-11-12 · Backend · Contratos de Cobros alineados con Frontend
- Qué cambió: la API operativa adopta los contratos de Frontend. Permisos unificados en 26 (10 de administración, 3 de abonados, 4 de conexiones, 5 de cobros, 2 de finanzas y 2 de servicio; los de finanzas y servicio se adelantan sin endpoints). Rutas renombradas: pagos se registra con `POST /pagos` (con `conexionId` en el cuerpo) y se anula o verifica por `POST …/anulacion` y `…/verificacion`; la suspensión y la reconexión pasan a `POST …/suspension` y `…/reconexion`; los cargos se anulan por `POST …/anulacion`. Se retiran las rutas antiguas (7 combinaciones responden `404 Ruta no encontrada:`). Abonados, conexiones y pagos devuelven `{ items, total }` con filtros y orden estable. Respuestas de pagos y reconexión con la forma exacta del contrato (dinero con 2 decimales, fechas civiles, instantes ISO). Quedan 23 endpoints operativos.
- Por qué / quién lo pidió: coordinación Backend; unificar antes de que exista un consumidor y evitar compatibilidad posterior.
- Archivos: Backend/src/security/policy.ts; Backend/src/modules/operacion/{abonados,conexiones,cargos,pagos}.*; pruebas de operación y Backend/test/fase1-contratos.test.ts; docs/solicitudes/frontend/2026-11-12T11-40-00-respuesta-alineacion-contratos-cobros.md.
- Verificación: tipos correctos; 248 pruebas aprobadas y 7 omitidas por requerir PostgreSQL real, en tres corridas seguidas; 253 aprobadas contra PostgreSQL real, con los cinco escenarios de concurrencia. Matriz negativa de los 23 endpoints y OpenAPI sin alias antiguos.
- Bloqueos / solicitudes abiertas: no hay `Idempotency-Key`; el doble envío se limita con `numeroRecibo` (409 al repetirlo) y queda documentado a Frontend. Cambios al SPEC (permisos, rutas, invariantes V34–V43 y tarea T33 de RBAC) pendientes de confirmación. Fase 2 (cargos globales, vista previa de emisión, morosos, suspensiones, pagos por verificar), Tarifa por conexión, Finanzas y Servicio pendientes. RBAC dinámico pendiente del DBA. Implementado localmente; CI y QA pendientes.

### 2026-11-12 · Backend · Pruebas con PostgreSQL real y arranque más rápido
- Qué cambió: modo opcional de pruebas contra PostgreSQL 17 local desechable (variable `TEST_DATABASE_URL`; solo acepta `localhost:55432` con usuario `postgres`), con una base aislada por prueba. Cinco escenarios de concurrencia con conexiones y cuentas distintas: recibos duplicados, serie automática sin huecos, mensualidades idempotentes, doble anulación y desactivación de abonado frente a creación de conexión. Además, la base embebida de pruebas se construye una sola vez por ejecución y se clona en cada prueba.
- Por qué / quién lo pidió: coordinación Backend; comprobar bloqueos reales entre conexiones, que la base embebida serializa, y reducir el arranque de las pruebas. También se amplió el tiempo de espera de Vitest (20 s por prueba y 30 s por preparación) porque el primer arranque de la aplicación superaba 5 s con varios procesos en paralelo.
- Archivos: Backend/vitest.config.ts; Backend/test/{integration-database,setup-integration-template,helpers-integration,operacion-concurrencia}.ts y sus pruebas; Backend/scripts/{development-fixture,local-security-db}.ts; docs/GUIA_TECNICA.md (cómo repetir la prueba).
- Verificación: sin carreras de datos detectadas; la suite pasa igual en ambos motores (245 pruebas en PostgreSQL real al momento de la medición). Arranque: 16.3 s a 15.0 s de mediana y el caso más lento de 4.5 s a 3.0 s, medido en un equipo local.
- Bloqueos / solicitudes abiertas: la mejora de arranque es modesta y no se garantiza en otros entornos. La concurrencia contra Neon sigue pendiente (T24).

### 2026-11-12 · Backend · Sprint 2: abonados, conexiones, cargos y pagos
- Qué cambió: módulo de operación con esquema Zod, repositorio SQL parametrizado, servicio y rutas protegidas. Abonados: alta, edición, búsqueda y estado; la tarifa de tercera edad la fija el trigger del DBA y no se desactiva un abonado con conexiones vivas. Conexiones: solicitada, activa, suspendida y cancelada (terminal); suspensión y reconexión con las funciones del DBA; un intento de reconexión que genera cargo se audita como `INTENTAR_RECONEXION`. Cargos: mensualidades idempotentes, anticipados de 1 a 24 meses, pegue manual y anulación (rechazada si hay pagos aplicados). Pagos: registro, anulación y verificación con las funciones del DBA, recibo correlativo y dinero siempre texto.
- Por qué / quién lo pidió: coordinación Backend; alcance del Sprint 2 sobre el contrato DBA vigente. Operación y bitácora se guardan en la misma transacción.
- Archivos: Backend/src/modules/operacion/{abonados,conexiones,cargos,pagos}.{schema,repository,service,routes}.ts y operacion.route.ts; Backend/test/operacion-{abonados,conexiones,cargos,pagos,flujo}.test.ts.
- Verificación: de 196 a 237 pruebas aprobadas con TDD; flujo transversal (abonado, conexión, mensualidades, mora, suspensión, pago, reconexión), OpenAPI con `bearerAuth` y matriz negativa de los endpoints (sin token, sin permiso, junta ajena, cuenta inactiva, entrada inválida, rollback).
- Bloqueos / solicitudes abiertas: una corrida intermedia mostró un fallo único no reproducible, sin causa determinada. Sigue pendiente el consumo desde Frontend y la aceptación de QA.

### 2026-11-12 · Backend · Cierre del Sprint 1 e infraestructura del módulo de operación
- Qué cambió: 15 permisos operativos en la política estática (solo superadmin y administrador de la junta); `GET /juntas/:id/usuarios/:id` (detalle de cuenta); `POST …/reset-password` por administrador (contraseña temporal, cambio obligatorio, revoca sesiones y enlaces de recuperación, auditoría sin la clave); `PATCH /roles/:id/estado` (solo superadmin; el rol superadmin no se desactiva). Infraestructura de operación: utilidades SQL (`setClause` con mapa de columnas fijo y `dbCall`, que traduce los errores del DBA), fábrica de rutas protegidas con sesión, junta, permiso y auditoría en una transacción, esquemas Zod compartidos y helper de integración con PostgreSQL embebido.
- Por qué / quién lo pidió: coordinación Backend; cerrar lo del Sprint 1 que no depende del DBA y preparar el Sprint 2.
- Archivos: Backend/src/security/{policy,repository,service,routes}.ts; Backend/src/modules/operacion/{operacion.sql,operacion.schema,operacion.route,index}.ts; Backend/test/{s1-cierre,helpers-integration,operacion-sql,operacion-route,operacion-schema}.test.ts; docs/solicitudes/dba/2026-11-12T06-19-42-rbac-permisos-dinamicos.md; docs/solicitudes/frontend/2026-11-12T06-20-34-contratos-api-s2-y-rbac.md.
- Verificación: de 163 a 196 pruebas aprobadas con TDD; permisos negativos, aislamiento entre juntas y rollback ante fallo de auditoría.
- Bloqueos / solicitudes abiertas: RBAC dinámico (permisos asignables por rol) bloqueado por el DBA y por una decisión de reglas; solicitud registrada. Aceptación contra Neon, correo real y QA (T24) pendiente.

---

### 2026-11-05 · Docs/CI · Limpieza de propuesta histórica y README
- Qué cambió: se elimina `Backend/database/proposals/` (SQL histórico sin uso en código, pruebas ni CI; el original queda en `docs/solicitudes/dba/`). README y guía técnica actualizados con RULES.md, bitácora, flujo de ramas/PR y estructura.
- Por qué / quién lo pidió: usuario; dejar el repositorio ordenado antes de seguir trabajando.
- Archivos: README.md, docs/GUIA_TECNICA.md, Backend/database/proposals/ (eliminado).
- Verificación: búsqueda de referencias a la carpeta eliminada sin resultados.

### 2026-11-05 · Docs/CI · Reglas de trabajo y bitácora
- Qué cambió: se crean `RULES.md`, `CLAUDE.md`, `AGENTS.md` y esta bitácora; carpetas `docs/analisis/` y `docs/solicitudes/`. Reglas de proceso de SPEC §C pasan a `RULES.md`; tareas terminadas T1–T31 (salvo T24, pendiente) pasan aquí desde SPEC §T.
- Por qué / quién lo pidió: usuario; definir reglas de trabajo del equipo.
- Archivos: RULES.md, CLAUDE.md, AGENTS.md, SPEC.md, docs/BITACORA.md, docs/solicitudes/dba/ (solicitud histórica Backend→DBA del 2026-11-03 y su SQL).
- Verificación: revisión manual; sin commits ni cambios de infraestructura.

---

## Histórico: tareas terminadas migradas desde SPEC §T (T1–T31 salvo T24)

Fechas individuales no registradas; consultar `git log`. Formato original `id|status|task|cites`.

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
T25|x|consolidar documentación Backend en dos guías; 9 documentos retirados, reglas Frontend conservadas & enlaces/anclas verificados|I.docs
T26|x|soporte atómico alta tipo/tarifa & reemplazo vigencia; regresión SQL aprobada|I.sprint1,V7,V27,V30
T27|x|juntas/configuración, catálogos y bitácora conectados con UI existente; permisos y errores verificados|I.frontend,I.sprint1,V4,V14,V15,V16,V29
T28|x|157 backend y 18 E2E aprobados; persistencia/reintento/cambio junta/CSV, docs centrales actualizados|I.ci,I.docs,V17,V20,V29,V30
T29|x|campos retirados y requisitos tipo adaptados; referencia 31 tablas/14 vistas, readiness Neon true y API local arrancada|I.db,I.sprint1,V10,V11,V25,V27,V31
T30|x|API calendario por fecha, configuración/generación y auditoría; 23 pruebas SQL/HTTP integración y readiness Neon aprobadas|I.calendario,V4,V7,V10,V28,V32,V33
T31|x|pantalla calendario CRUD/ciclo/contexto; 163 backend y 20 E2E aprobados, lint/tipos/build correctos, API local actualizada|I.frontend,I.calendario,V14,V15,V29,V32,V33
