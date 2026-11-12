# Water 7 — Sprint 1: backend security

> Proceso y reglas de trabajo: `RULES.md`. Historial y tareas terminadas: `docs/BITACORA.md`. Este archivo: contrato del producto (§V modificables solo según `RULES.md` §1.2).

## §G
Cerrar Backend sprint 1: seguridad + juntas/configuración/catálogos + bitácora integrados contra contrato DBA vigente.

## §C
- Node 24, TypeScript, Fastify, Zod, Drizzle, PostgreSQL/Neon.
- Rama de trabajo `feature/adaptacion-seguridad-bd-development`, desde develop.
- DBA revisa/aplica SQL en development/qa; agente prepara SQL y pruebas locales.
- Modelo DBA: usuarios.junta_id, usuarios_roles & roles por junta; superadmin exacto global, admin_jN administra usuarios/roles asignados de N; demás roles sin administración. Permisos fijos backend, sin catálogo mutable.
- Alcance autorizado: bloques Astrid & Miguel y pantallas juntas/configuración/catálogos/bitácora respetando reglas Frontend. QA/despliegue requieren configuración coordinada.
- Reglas de proceso (commits, ramas, GitHub, DDL/DML Neon, carriles, comandos, bitácora): `RULES.md`. Tareas terminadas: `docs/BITACORA.md`.

## §I
- I.auth: `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/me`, `/auth/change-password`, `/auth/forgot-password`, `/auth/reset-password`.
- I.admin: cuentas de una junta, estado en `/juntas/:juntaId/usuarios/:usuarioId/estado`, asignación local de roles, roles por junta & `/permisos` solo lectura; perfiles con nombres separados.
- I.db: `Backend/src/db/generated-development/` + `Backend/database/reference/development-behavior.sql`; referencia development 5 noviembre: 31 tablas; consultas parametrizadas y transacciones; sin DDL/DML cloud del agente.
- I.config: `NODE_ENV` selecciona `DATABASE_URL_DEV`/`DATABASE_URL_PROD` y sus `DATABASE_URL_DIRECT_DEV`/`DATABASE_URL_DIRECT_PROD`; `JWT_SECRET`, TTL, cookies y correo por entorno.
- I.errors: formato Miguel `{error:{code,message,details?}}`; OpenAPI Zod.
- I.frontend: React/Vite; `VITE_API_URL`; sesión en memoria, refresh cookie, guards & contexto junta autorizado.
- I.ci: Husky pre-commit → `npm run check:commit`; GitHub Actions push/PR → backend, frontend & E2E; instalación raíz + subproyectos.
- I.protection: `.github/rulesets/main.json` importable; guía activación & cierre sprint; aplicación remota requiere admin & plan compatible.
- I.sprint1: juntas/configuración/sectores/calles/tipos-tarifa/tarifas, calendario por fecha & bitácora HTTP; servicios/repositorios SQL dentro transacción autenticada.
- I.calendario: `/juntas/:juntaId/calendario` GET/POST, `/:registroId` PATCH, `/:registroId/estado` PATCH cancelación; `/configuracion` GET/PUT; `/generar` POST; distribución_programada y sp_distribucion_generar existentes; permisos catalogos.ver/editar.
- I.cobros: `/juntas/:juntaId/morosos` GET (vw_reporte_morosos, `{items,total,resumen}`), `/suspensiones` GET (`?conexionId&abiertas&limit&offset`), `/conexiones/:conexionId/suspension` POST → `{suspensionId}`, `/conexiones/:conexionId/reconexion` POST; sp_suspender_conexion & sp_reconectar_conexion existentes; permisos cobros.ver/cobros.suspender solo superadmin & admin_jN; contrato Frontend docs/solicitudes/backend 2026-11-12T05-53-30/31.
- I.docs: README.md inicio/estado; docs/GUIA_TECNICA.md contratos/pruebas/cierre/despliegue; reglas Frontend conservadas, README Frontend actualizado en enlaces/alcance.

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
V16: integración Backend y frontend I.auth/I.admin/I.sprint1; cero registro público ni módulos futuros; calendario de programación autorizado 5 noviembre, ejecución real fuera de este bloque.
V17: E2E usa PostgreSQL nuevo por ejecución y puertos locales exclusivos; no consume cupos ni modifica demo manual; rate limit real probado en backend.
V18: actualizar cliente auth por HMR → cerrar canal anterior & recargar documento; contexto y cliente comparten sesión vigente; login posterior funcional.
V19: pre-commit falla → commit rechazado; CI falla → check rojo; CI sin secretos/Neon, sin migraciones externas; E2E en datos aislados.
V20: E2E transición asíncrona ! sincronizar petición & render; ausencia de datos anteriores probada con respuesta siguiente retenida, sin pausas fijas.

V21: E2E avisos ! selector por rol & mensaje; éxito comprobado mientras tabla recarga con otro status visible.

V22: NODE_ENV elige exclusivamente DEV o PROD; falta conexión del destino → error sin secretos, nunca fallback entre entornos.
V23: privilegios derivados solo de rol activo superadmin exacto o admin_jN con N igual junta_id; rol desconocido → cero permisos.
V24: nombres/apellidos separados; sin cuentas compartidas, permisos mutables ni asignación a junta ajena; formularios/contratos reflejan modelo.
V25: fixtures reconstruyen las 31 tablas y triggers DBA de referencia development; E2E sin credenciales cloud.
V26: rutas sprint1 → sesión/rol/junta verificados & operación/auditoría misma transacción; permisos desconocidos denegados; sin callbacks opcionales en runtime.
V27: SQL usa contrato actual: configuración en juntas, calles vía sector, tarifas vía tipo; validación rangos/fechas/importes & conflictos SQL seguros.
V28: calendario usa distribución_programada y ciclo DBA por fecha; contrato semanal antiguo fuera de runtime; cero persistencia simulada o DDL/DML cloud del agente.
V29: pantallas operativas → datos API, guardar espera persistencia & conserva formulario al error; cambio junta oculta datos/drawers previos; sin métricas ficticias.
V30: alta tipo+tarifa inicial & reemplazo vigencia → cambios/auditoría en una transacción; fallo no deja estado parcial.
V31: tipo tarifa conserva requisitos tercera edad/cisterna; una combinación activa por junta; conflicto 409 sin estado parcial.
V32: calendario → junta/sector autorizados, fechas civiles & horas locales; edición/cancelación solo programada; sin traslapes por sector/fecha ni pérdida de historial.
V33: generación usa función DBA, rango acotado & ciclo completo; repetición misma configuración no duplica; conflicto revierte lote y auditoría; turnos no cruzan medianoche.
V34: suspensión/reconexión → conexión de la junta bloqueada antes del SP; regla de mora = fn_meses_adeudados vs juntas.meses_suspension; forzar ! motivo; cargo reconexión único por suspensión; bitácora del SP misma transacción, sin doble auditoría; errores SP sin texto interno; repetición/concurrencia → 409 sin estado parcial.
V35: listas cobros paginadas limit 1–100 & `{items,total}`; dinero texto 2 decimales; resumen morosos independiente de filtros; DNI enmascarado servidor (4 últimos), null se conserva null.

## §T
id|status|task|cites
T24|.|aceptación Neon/correo/QA con cuentas autorizadas; depende entorno/equipo|I.config,I.sprint1,V6,V9,V10
T32|.|retirar datos de demostración del frontend (Cobros, Finanzas, Tarifa por conexión, Servicio) módulo por módulo al publicar Backend cada endpoint; excepción temporal a V29 solo en desarrollo, ver bitácora 2026-11-12|V29,V16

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
B19|2026-11-05|FormDrawer async restringió retorno de callbacks existentes que devolvían false|V29: await retorno desconocido; conservar consumidores sin alterar módulos futuros
B20|2026-11-05|E2E nuevo buscó combobox inexistente para selector de junta|V14/V20 existentes: usar botón y menuitem accesibles reales; sin nueva regla producto
B21|2026-11-05|CSV conservó encabezado Rol aunque API no entrega rol histórico; columnas desplazadas|V29 existente: quitar columna sin datos y verificar encabezado/alineación en E2E
B22|2026-11-05|Neon retiró dos costos de juntas; contrato y fixture anteriores impidieron arranque|V10/V27 existentes: retiro confirmado por usuario, introspección solo lectura y regresión contra referencia actual
B23|2026-11-05|fixture nuevo creó vistas antes de fn_hoy; captura anterior omitía funciones de otros triggers|V11/V25 existentes: capturar rutinas propias; restaurar tablas, rutinas/triggers y vistas en orden de dependencia
B24|2026-11-05|nueva referencia tiene 14 vistas y tipo activo único por combinación; fixture esperaba 7 y API omitía requisitos|V31: exponer flags y comprobar persistencia/conflictos; actualizar conteo contra referencia DBA
B25|2026-11-05|E2E conservaba catálogo entre corridas; tipo activo único colisionaría al repetir suite|V17 existente: carpeta UUID por ejecución y credenciales/correo asociados a esa corrida
B26|2026-11-05|generación heredó filtros sector/estado del objeto inicial; API estricta rechazó campos ajenos|V15/V33 existentes: construir DTO solo desde/hasta; recorrido E2E conserva validación estricta
B27|2026-11-12|menú lateral movió «Calendario» a un submenú cerrado y lo renombró «Calendario de turnos»; los 2 E2E de calendario buscan el enlace exacto «Calendario» visible → CI rojo|V20 existente: enlace plano «Calendario» restaurado; mover/renombrar enlaces que usan los E2E exige ajustar E2E con QA. Propuesta de V nuevo pendiente de autorización (RULES §1.2)
