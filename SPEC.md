# Water 7 — Backend sprints 1–2: seguridad, operación y registro de juntas

> Proceso y reglas de trabajo: `RULES.md`. Historial y tareas terminadas: `docs/BITACORA.md`. Este archivo: contrato del producto (§V modificables solo según `RULES.md` §1.2).

## §G
Cerrar Backend sprint 1 & entregar Backend sprint 2: abonados, conexiones, cargos/mensualidades, pagos, tarifa por conexión & registro supervisado de juntas sobre contrato DBA vigente; autorización estática & auditoría atómica; despliegue en un servicio por entorno.

## §C
- Node 24, TypeScript, Fastify, Zod, Drizzle, PostgreSQL/Neon.
- Rama de trabajo `feature/adaptacion-seguridad-bd-development`, desde develop.
- DBA revisa/aplica SQL en development/qa; agente prepara SQL y pruebas locales.
- Modelo DBA: usuarios.junta_id, usuarios_roles & roles por junta; superadmin exacto global, admin_jN administra usuarios/roles de su junta N; demás roles con los permisos que su junta les asigne. Permisos por rol en BD (tablas permisos y roles_permisos): catálogo de códigos fijo (alta solo por migración DBA); asignación editable por superadmin y por admin_jN de su junta, sin escalada de privilegios (decisión del responsable, 2026-11-13).
- Alcance autorizado: bloques Astrid & Miguel y pantallas juntas/configuración/catálogos/bitácora respetando reglas Frontend. QA/despliegue requieren configuración coordinada.
- Reglas de proceso (commits, ramas, GitHub, DDL/DML Neon, carriles, comandos, bitácora): `RULES.md`. Tareas terminadas: `docs/BITACORA.md`.

## §I
- I.auth: `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/me`, `/auth/change-password`, `/auth/forgot-password`, `/auth/reset-password`.
- I.admin: cuentas de una junta, estado en `/juntas/:juntaId/usuarios/:usuarioId/estado`, asignación local de roles, roles por junta & `/permisos` solo lectura; perfiles con nombres separados; GET `/juntas/:juntaId/usuarios/:usuarioId`; POST `/juntas/:juntaId/usuarios/:usuarioId/reset-password` {password:12–128}; PATCH `/roles/:rolId/estado` {active:boolean}.
- I.db: `Backend/src/db/generated-development/` + `Backend/database/reference/development-behavior.sql`; referencia development 5 noviembre: 31 tablas; consultas parametrizadas y transacciones; sin DDL/DML cloud del agente.
- I.config: `DB_TARGET` (dev|qa|prod; si se omite se deriva de `NODE_ENV`) selecciona `DATABASE_URL_*` y sus `DATABASE_URL_DIRECT_*`; opcionales `API_PREFIX`, `FRONTEND_DIST`, y `TRUST_PROXY`; `JWT_SECRET`, TTL, cookies y correo por entorno; ver V22.
- I.errors: formato Miguel `{error:{code,message,details?}}`; OpenAPI Zod.
- I.frontend: React/Vite; `VITE_API_URL`; sesión en memoria, refresh cookie, guards & contexto junta autorizado.
- I.ci: Husky pre-commit → `npm run check:commit`; GitHub Actions push/PR → backend, frontend & E2E; instalación raíz + subproyectos.
- I.protection: `.github/rulesets/main.json` importable; guía activación & cierre sprint; aplicación remota requiere admin & plan compatible.
- I.sprint1: juntas/configuración/sectores/calles/tipos-tarifa/tarifas, calendario por fecha & bitácora HTTP; servicios/repositorios SQL dentro transacción autenticada.
- I.calendario: `/juntas/:juntaId/calendario` GET/POST, `/:registroId` PATCH, `/:registroId/estado` PATCH cancelación; `/configuracion` GET/PUT; `/generar` POST; distribución_programada y sp_distribucion_generar existentes; permisos catalogos.ver/editar.
- I.cobros: Backend/src/modules/cobros/, registrado en registerOperacion vía createGuardedRoute; GET /juntas/:juntaId/morosos (vw_reporte_morosos, {items,total,resumen}, ?sectorId&candidataSuspension&q&limit&offset) y GET /juntas/:juntaId/suspensiones (?conexionId&abiertas&limit&offset), ambas cobros.ver; suspensión/reconexión en I.operacion.conexiones; contrato Frontend 2026-11-12T05-53-30/31.
- I.servicio: Backend/src/modules/servicio/, rutas JSON vía createGuardedRoute en registerOperacion y foto en plugin binario propio; GET|POST /juntas/:juntaId/interrupciones, PATCH /:registroId; GET|POST /juntas/:juntaId/mantenimientos, GET|PATCH /:registroId, GET|PUT /:registroId/foto; lecturas → servicio.ver, cambios → servicio.editar; contrato Frontend 2026-11-12T05-53-34.
- I.dashboard: Backend/src/modules/dashboard/, registrado en registerOperacion vía createGuardedRoute; GET /juntas/:juntaId/dashboard?mes=AAAA-MM (cobros.ver) → {mes, indicadores{abonados,conexionesMorosas,debenSuspenderse,deudaMensualidades}, pagosPorDia[{fecha,total}], morosos (10)}; sin contrato previo de Frontend, contrato enviado vía coordinación.
- I.reclamos: Backend/src/modules/reclamos/, JSON vía createGuardedRoute y foto en plugin binario propio; bajo /juntas/:juntaId: GET /reclamos, GET /reclamos/:registroId y GET /reclamos/:registroId/foto → reclamos.ver; POST /reclamos (201), PATCH /reclamos/:registroId y PUT /reclamos/:registroId/foto (200 detalle) → reclamos.crear; POST /reclamos/:registroId/respuesta → reclamos.responder. Lista ?categoria&tipo&estado&conexionId&q&desde&hasta&limit&offset → {items,total,resumen{abiertos,enProceso,resueltos,rechazados}}; total filtrado incluso página vacía, resumen global de junta, orden fecha DESC/id DESC, q literal y fechas civiles Honduras. Detalle {reclamoId,conexionId,conexionCodigo,abonadoNombre,categoria,tipo,descripcion,estado,fecha,respuesta,fechaRespuesta,respondidoPor,usuarioId,tieneFoto,datosFormulario}; nulos explícitos, instantes ISO con zona, sin foto en JSON. Alta/edición estrictas {categoria,tipo,descripcion:1–500,conexionId?:number|null,datosFormulario?:objeto plano ≤20 claves, valores texto ≤200/número/booleano}; edición parcial no vacía. Respuesta {estado:en_proceso|resuelto|rechazado,respuesta?:1–500}, obligatoria al finalizar; FOR UPDATE antes de validar transición. Foto JPEG/PNG/WebP binaria ≤2 MB, solo en abierto/en_proceso. Auditoría CREAR_RECLAMO/EDITAR_RECLAMO/RESPONDER_RECLAMO/FOTO_RECLAMO atómica, solo nombres de campos. Contrato completo en docs/solicitudes/frontend/2026-11-15T14-34-05-contrato-reclamos.md.
- I.finanzas: Backend/src/modules/finanzas/, registrado con registerFinanzasRoutes desde security/routes.ts; cuentas-bancarias (GET|POST, PATCH /:registroId y /estado), movimientos (GET|POST, GET /:registroId, POST /:registroId/anulacion), saldos-bancarios (GET|POST) y /saldos-bancarios/conciliacion?fechaCorte, categorias-financieras (GET|POST, PATCH /:registroId y /estado), mapeo-cargo-categoria (GET, PUT /:tipoCargo), informes/resumen-mensual|resumen-trimestral|gastos-por-categoria|recaudacion-por-concepto, todo bajo /juntas/:juntaId; lecturas → finanzas.ver, cambios → finanzas.editar; contrato Frontend 2026-11-12T05-53-32. Pendiente de revisión por su autora: las reglas de V59 deben verificarse contra esta implementación.
- I.docs: README.md inicio/estado; docs/GUIA_TECNICA.md contratos/pruebas/cierre/despliegue; reglas Frontend conservadas, README Frontend actualizado en enlaces/alcance.
- I.api.prefijo: rutas I.auth, I.admin, I.sprint1, I.calendario, I.operacion e I.registro relativas a API_PREFIX; /health siempre en raíz; OpenAPI bajo prefijo; mensaje 404 «Ruta no encontrada:» intacto.
- I.despliegue: en despliegue de un servicio, Backend sirve el Frontend compilado (FRONTEND_DIST) con caché y nosniff y fallback HTML limitado a navegación; la aceptación de despliegue es externa.
- I.operacion: Backend/src/modules/operacion/; createGuardedRoute → withActor → tx.authorize → trabajo/auditoría misma transacción; OpenAPI bearerAuth; errores I.errors.
- I.operacion.abonados: GET/POST /juntas/:juntaId/abonados; GET/PATCH /:registroId; PATCH /:registroId/estado.
- I.operacion.conexiones: GET/POST /juntas/:juntaId/conexiones; GET/PATCH /:registroId; POST /:registroId/activar|suspension|reconexion|cancelar. Activar/cancelar → conexiones.estado; suspension/reconexion → cobros.suspender.
- I.operacion.cargos: GET /juntas/:juntaId/cargos y /cargos/:registroId (cobros.ver, filtros, resumen); POST /juntas/:juntaId/conexiones/:registroId/cargo-pegue|cargos-anticipados & /juntas/:juntaId/mensualidades/generar (cobros.editar); POST /juntas/:juntaId/cargos/:registroId/anulacion (cobros.anular); vista previa de emisión, caja por conexión de solo lectura (cobros.ver); morosos y listado de suspensiones en I.cobros. Cargos anidados antiguos retirados.
- I.operacion.pagos: GET/POST /juntas/:juntaId/pagos; GET /juntas/:juntaId/pagos/:registroId; POST /juntas/:juntaId/pagos/:registroId/anulacion|verificacion. Lecturas → cobros.ver; registro → cobros.editar; acciones → cobros.anular/verificar. Sin rutas anidadas ni alias antiguos.
- I.operacion.tarifa: GET /juntas/:juntaId/conexiones-tarifa y /:registroId (catalogos.ver); PATCH /juntas/:juntaId/conexiones/:registroId/excepcion-tarifa {tipoTarifaId:number|null} (catalogos.editar).
- I.operacion.permisos: abonados.ver/crear/editar; conexiones.ver/crear/editar/estado; cobros.ver/editar/verificar/anular/suspender; finanzas.ver/editar; servicio.ver/editar; reclamos.ver/crear/responder. knownPermissions = 10 administración + 19 operación + 3 de roles (roles.crear/editar/permisos) = 32; unión scripts DBA 018 y 019; servicio en I.servicio; finanzas en I.finanzas; reclamos en I.reclamos.
- I.operacion.listas: GET abonados/conexiones/pagos/cargos → {items,total[,resumen]}; total COUNT con mismos filtros, incluso página vacía; fecha DESC, ID DESC.
- I.operacion.pago.input: POST /pagos {conexionId,monto,metodo,referenciaComprobante?,fecha?,cuentaId?,anticipar?,serie?,numeroRecibo?,descripcion?}; 201 pagoDetalleSchema de contratos.ts.
- I.operacion.pago.output: pagoId,conexionId,conexionCodigo,abonadoNombre,numeroRecibo,serie,fechaPago,total,metodo,referenciaComprobante,estado,estadoVerificacion,cuentaId,descripcion,usuarioId,fechaRegistro,verificadoPor,verificadoEn,anulado; detalle agrega {cargoId,descripcion,tipo,periodo,montoAplicado}[]; anulado=null|{por,en,motivo}; nulos explícitos, instantes ISO con zona, fechas civiles AAAA-MM-DD, dinero texto 2 decimales.
- I.operacion.suspension: POST → {suspensionId}; reconexion → {reconectada,mensualidadesAdeudadas,deudaMensualidades,cargoReconexionId|null,saldoReconexion}; deuda pendiente no es error HTTP.
- I.operacion.reintentos: Idempotency-Key no implementado; mismo numeroRecibo explícito/serie en junta → 409 sin duplicado. Sin recibo explícito cada envío es operación nueva.
- I.registro: Backend/src/modules/registro/; siempre activo cuando hay seguridad configurada, sin interruptor de entorno (decisión del responsable, 2026-11-13); requiere la tabla solicitudes_registro_junta del DBA en cada entorno. POST /registro-juntas (público, 202 genérico) · GET /solicitudes-registro?estado&q&limit&offset · GET /solicitudes-registro/:solicitudId · POST /solicitudes-registro/:solicitudId/aprobacion · POST /solicitudes-registro/:solicitudId/rechazo {motivo:1–200} (las cuatro últimas, superadmin exacto).

## §V
V1: credencial inválida/inactivo → 401 genérico; hashes/tokens privados ausentes respuestas/logs.
V2: JWT verifica firma, algoritmo, issuer, audience, exp, sesión activa & usuario activo; logout invalida acceso inmediatamente.
V3: refresh rotación atómica; reutilización token consumido revoca sesión; token inventado no revoca sesión ajena.
V4: aislamiento junta & política comprobados servidor; cuenta/junta/rol inactivos → rechazo correspondiente; permisos no confiados JWT.
V5: roles pertenecen a junta; superadmin gestiona roles de cualquier junta; admin_jN crea y edita roles de su junta (nunca superadmin ni su propio rol de administrador) y asigna roles activos de su junta, nunca superadmin ni su propio acceso; cuentas no se trasladan entre juntas.
V6: recuperación respuesta genérica, token hash, expiración, uso único; cambio/reset revoca sesiones & tokens reset.
V7: cambios sensibles & bitácora misma transacción; fallo revierte operación; no secretos en detalle.
V8: flag cambio inicial bloquea operaciones hasta cambiar contraseña; login/refresh/me/logout/cambio permiten completar flujo.
V9: cookie refresh HttpOnly con path `${API_PREFIX}/auth` (igual al fijar y borrar); Secure según NODE_ENV; mutaciones con cookie validan Origin público configurado; login/recuperación limitados; respuestas auth no-store.
V10: snapshot DBA probado en PostgreSQL embebido; agente no aplica DDL/DML a Neon; FK compuestas de usuarios_roles y tokens verificadas.
V11: FK compuestas e índices generados ! orden/expresiones canónicos pg_constraint/pg_index; snapshot SQL reconstruye PostgreSQL local.
V12: enlace recuperación ! misma versión credencial vigente; cambios externos invalidan enlaces previos.
V13: frontend guarda access token solo memoria; refresh serializado dentro/entre pestañas; logout invalida API & limpia estado; reload restaura cookie.
V14: contexto junta cambia → descartar datos previos; UI muestra solo contexto autorizado; backend conserva V4.
V15: formularios conectados esperan respuesta API; error conserva edición & muestra causa segura; éxito solo tras persistencia.
V16: integración I.auth/I.admin/I.sprint1 vigente; backend I.operacion & I.registro autorizados; Frontend operativo, QA y despliegue compartido aceptados aparte. Registro público solo para solicitudes de alta de junta (no crea juntas, roles ni cuentas hasta aprobación del superadmin; ninguna adhesión o invitación pública a juntas existentes), siempre activo (sin interruptor de entorno) con la tabla del DBA aplicada en cada entorno. Sin multas nuevas, RBAC dinámico ni módulos ajenos al alcance aprobado (Servicio limitado a I.servicio; Finanzas limitado a I.finanzas). Calendario conserva su alcance vigente.
V17: E2E usa PostgreSQL nuevo por ejecución y puertos locales exclusivos; no consume cupos ni modifica demo manual; rate limit real probado en backend.
V18: actualizar cliente auth por HMR → cerrar canal anterior & recargar documento; contexto y cliente comparten sesión vigente; login posterior funcional.
V19: pre-commit falla → commit rechazado; CI falla → check rojo; CI sin secretos/Neon, sin migraciones externas; E2E en datos aislados.
V20: E2E transición asíncrona ! sincronizar petición & render; ausencia de datos anteriores probada con respuesta siguiente retenida, sin pausas fijas.

V21: E2E avisos ! selector por rol & mensaje; éxito comprobado mientras tabla recarga con otro status visible.

V22: DB_TARGET (dev|qa|prod) elige el destino de base; si se omite, se deriva de NODE_ENV; claves agrupada y directa por destino; falta conexión del destino → error sin secretos, nunca fallback entre destinos ni entre modos de conexión. NODE_ENV conserva las reglas de ejecución.
V23: privilegios = permisos asignados en BD a los roles activos del usuario en la junta del recurso, más superadmin exacto con todos; rol sin permisos o desconocido → cero; permisos consultados en cada petición, nunca tomados del JWT.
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
V34: pagos/anulación/verificación → fn_registrar_pago/sp_anular_pago/sp_pago_verificar; cálculos, aplicación a cargos & estados escritos por DBA; consultas resumen numeric en SQL permitidas; sin aritmética monetaria JS.
V35: rutas I.operacion → dinero texto 2 decimales; entradas positivas positiveMoney; jsonb monetario extraído numeric::text en SQL antes de JS; fechas civiles texto sin UTC.
V36: conexión solicitada→activa→suspendida→activa; cancelada terminal; suspensión/reconexión vía DBA; intento pendiente que crea cargo → INTENTAR_RECONEXION atómico; éxito → solo auditoría DBA.
V37: mensualidad idempotente por conexión/periodo vía sp_generar_mensualidades; repetición sin duplicados; fallo lote/auditoría → rollback completo; anticipados 1–24.
V38: recurso operativo resuelto por junta_id + id; junta ajena → 403 o recurso ajeno → 404; FK/relaciones verificadas servidor, calle pertenece a sector incluso al conservar calle en edición; abonado activo bloqueado al crear conexión.
V39: permisos operativos según V23; desconocidos sin permisos; catálogo knownPermissions único para guardia, validación y carga DBA; códigos con formato modulo.accion del DBA (^[a-z]+\.[a-z_]+$).
V40: abonado con conexión solicitada/activa/suspendida → desactivación 409; canceladas conservan historial.
V41: cargo parcial/pagado → anulación 409; anular pagos primero; cargo anulado no se anula otra vez; pegue manual único, nunca implícito al activar.
V42: reset administrativo → clave temporal 12–128, cambio obligatorio, revoca sesiones/recuperaciones, auditoría atómica sin clave; admin junta no modifica cuenta propia ni superadmin; superadmin propio usa change-password.
V43: estado rol evaluado por petición; desactivación retira permisos inmediatamente; solo superadmin cambia estado de roles, con junta disponible; rol superadmin protegido.
V44: excepción de tarifa por conexión → tipo activo de la misma junta, bloqueo de fila, tarifa anterior/nueva en la auditoría misma transacción; null retira la excepción; fallo de auditoría revierte; resumen de conexiones activas coherente con el padrón.
V45: registro de juntas siempre activo cuando hay seguridad configurada, sin interruptor de entorno; la tabla solicitudes_registro_junta del DBA debe existir en cada entorno; el resto de limitaciones (V46–V52) rigen siempre.
V46: solicitud pública solo persiste una solicitud; 202 idéntico ante correo pendiente, cuenta o junta existentes; 3 por hora por IP y la cuarta 429; entrada estricta y cuerpo acotado; sin contraseña ni usuario elegido.
V47: resolver solicitudes → solo superadmin activo exacto, con cuenta, junta y sesión vigentes; admin_jN y roles desconocidos 403; las solicitudes son globales hasta la aprobación.
V48: aprobación atómica: solicitud pendiente bloqueada FOR UPDATE; junta + rol admin_jN + administrador + resolución + auditorías en una transacción; fallo revierte todo; una sola aprobación efectiva.
V49: identidad al aprobar: usuario generado admin_j<N> y rol local admin_j<N>; correo/usuario sujetos a unicidad normalizada; conflicto 409 sin aprobación parcial.
V50: contraseña temporal aleatoria con el hash vigente y cambio obligatorio (V8); viaja solo en el correo posterior al commit; nunca en API, auditoría ni logs.
V51: fallo de correo no revierte la aprobación; 200 con correoEnviado:false y aviso «correo pendiente» que se resuelve con el reinicio administrativo; sin enlaces con tokens ni persistencia del secreto.
V52: rechazo con motivo 1–200, solo desde pendiente, resolución y auditoría atómicas, sin crear cuenta ni junta; datos completos de solicitudes solo para superadmin; errores de almacenamiento convertidos a error seguro.
V53: despliegue de un servicio → Backend sirve el Frontend compilado con caché y nosniff; fallback HTML solo para navegación GET de HTML y nunca para rutas de API ni recursos inexistentes con extensión; proxy confiable solo con TRUST_PROXY explícito; la aceptación del despliegue es externa.
V54: editar permisos de un rol → superadmin en cualquier junta o admin_jN solo en roles de su junta; nunca otorga un permiso que no posee, ni toca el rol superadmin ni su propio rol de administrador; cambio y auditoría en una transacción; el trigger DBA invalida las sesiones afectadas.
V55: el rol admin_jN de cada junta conserva siempre los permisos mínimos de administración (usuarios, roles y permisos); un cambio que lo deje sin ellos se rechaza.
V56: arranque con permisos en BD: catálogo permisos vacío o distinto de knownPermissions → fallo claro sin secretos (nunca silenciar a los administradores); permiso desconocido o rol inactivo → denegado; sin respaldo estático de rol → permisos.
V57: roles nuevos de una junta nacen sin permisos salvo la plantilla de sp_crear_roles_junta; el catálogo de códigos no se altera desde la API.
V58: listas cobros (morosos, suspensiones) paginadas limit 1–100 & {items,total}; resumen morosos de toda la junta, independiente de filtros; DNI enmascarado en servidor y q coincide con DNI solo exacto; sector ajeno → 404, conexión ajena sin datos de otra junta.
V59: saldo de corte único por cuenta y fecha, fecha no futura (fn_hoy), cuenta activa de la junta (ajena → 404), auditado misma transacción sin monto; conciliación por cuenta activa = saldo_inicial + movimientos registrados hasta la fecha en numeric SQL frente al saldo de corte exacto (si falta, null); fecha por defecto último fin de mes; trimestre no cerrado sin saldo registrado ni diferencia.
V60: interrupción → calle de sector activo de la junta (ajena → 404), fin > inicio, sin aviso medio null; cerrada solo corrige motivo/notificación/fin, nunca se reabre; mantenimiento pendiente→en_proceso|cancelado, en_proceso→resuelto|cancelado, finales → 409, resolución por defecto fn_hoy, fechas no futuras; foto binaria jpeg/png/webp ≤ 2 MB validada por firma, nunca en JSON ni en bitácora; cambios auditados en la misma transacción.
V61: dashboard de lectura por junta; morosidad desde vw_reporte_morosos solo para conexiones activas o suspendidas con mensualidades vencidas (subconjunto de /morosos); pagos por día del mes solo registrados y no rechazados; mes por defecto el de fn_hoy, mes futuro → 400; tarjetas y morosos a la fecha de hoy; dinero numeric en SQL como texto.
V62: reclamos → recurso resuelto por junta_id + id y conexión opcional de la misma junta (ajena → 404); categoria reclamo|solicitud|consulta y tipo del catálogo DBA; ciclo abierto→en_proceso→resuelto|rechazado y abierto→resuelto|rechazado, finales no se reabren (409); resolver o rechazar exige respuesta y fija respondido_por y fecha_respuesta; edición solo en abierto; foto binaria ≤ 2 MB validada por firma, nunca en JSON ni en bitácora; cambios y auditoría en una transacción; permisos reclamos.ver/crear/responder.

## §T
id|status|task|cites
T24|.|aceptación Neon/correo/QA con cuentas autorizadas (Sprints 1–2 y registro); depende de entorno/equipo|I.config,I.sprint1,I.operacion,I.registro,V6,V9,V10
T32|.|retirar datos de demostración del frontend (Cobros, Finanzas, Tarifa por conexión, Servicio) módulo por módulo al publicar Backend cada endpoint; excepción temporal a V29 solo en desarrollo, ver bitácora 2026-11-12|V29,V16
T33|.|RBAC dinámico: implementación autorizada 2026-11-13 (plan secuencial); en cada entorno se despliega solo después de que el DBA aplique la carga de permisos (script 018) en su rama de Neon|I.admin,I.operacion,V4,V5,V23,V39,V54,V55,V56,V57
T34|.|registro de juntas: tabla DBA aplicada en las tres ramas; correo real verificado en Resend; aceptación QA pendiente|I.registro,V45,V46,V47,V48,V51
T35|.|integración Frontend de Abonados y Conexiones con la API real; retirada de demostración de Cobros y Tarifa (cierra T32 en ese alcance)|I.operacion,V29,V38,T32
T36|.|módulo de reclamos: desplegar en cada entorno solo después del script 019 del DBA (V56)|I.reclamos,V56,V62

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
B28|2026-11-12|sp_reconectar_conexion crea cargo en intento pendiente sin fn_bitacora|V7,V36: tx.audit INTENTAR_RECONEXION solo pendiente; rollback probado
B29|2026-11-12|ejemplo usa idSchema numérico para filtros HTTP textuales|V4,I.errors: coerción Zod solo query; cuerpos estrictos
B30|2026-11-12|ejemplo valida calle enviada pero no calle conservada al cambiar sector|V4,V38: validar combinación final sector/calle
B31|2026-11-12|fixture bancario extra omitía banco/numero_cuenta exigidos por CHECK|V25: fixture de cuenta no caja con campos exigidos; sin nuevo V
B32|2026-11-12|ejemplo negativo omite body obligatorio y espera 401; Fastify devuelve 400|V4,I.errors: probar autenticación con payload válido; sin cambio producto
B33|2026-11-12|suite local con workers automáticos supera 5000ms en arranque de tests CORS/errores|V19: ejecutar suite completa local con maxWorkers=2; sin tocar tests/config/timeouts
B34|2026-11-14|E2E registro-juntas colgaba en afterEach (app.close espera conexiones keep-alive abiertas) y una prueba reunía dos recorridos; el job E2E único superó 15 min y se canceló en main|V19/V20 existentes: cierre forzado de sockets, prueba partida en dos, CI en 3 fragmentos con agregador E2E, margen de timeout (60 s global, test.slow en las más largas); sin V nuevo
B35|2026-11-14|E2E security (cuentas de una junta) paginaba con un bucle que pulsaba «Siguiente» deshabilitado: comprobar que «Cargando usuarios…» no estuviera pasaba antes de empezar la carga; en el CI agotó 60 s|V20/B8 existentes: esperar la condición real (fila visible o «Siguiente» habilitado) con helper mostrarFilaDeCuenta; sin V nuevo
B36|2026-11-15|integración Sprint 3: módulo de finanzas de Astrid devolvía saldoRegistrado/diferencia en trimestre abierto, aceptaba desde>hasta en saldos y conciliación con fecha futura; Masato implementó en paralelo los mismos endpoints (saldos, conciliación, resumen trimestral)|V59 existente: se conserva el módulo de Astrid, SQL con fin<fn_hoy(), refine desde<=hasta y fecha futura 400; pruebas de contrato de Masato (finanzas-saldos-informes) pasan contra él; sin V nuevo
B37|2026-11-15|finDeMesAnterior de finanzas usaba la fecha y zona del servidor (UTC en Neon): entre las 18:00 y las 24:00 del último día del mes, la conciliación por defecto tomaba el mes equivocado; máscara de DNI de morosos (4 últimos) distinta de abonados y usuarios (4 primeros)|V35 existente (fechas civiles sin UTC): fin del mes anterior derivado de la fecha civil de Honduras con prueba unitaria; máscara de morosos igual a 0801-••••-•••••; sin V nuevo
B38|2026-11-15|UPDATE de respuesta reutilizaba parámetro de estado como varchar y texto en CASE; PostgreSQL rechazaba la inferencia y la API devolvía 500|I.reclamos,V62: casts explícitos a text; integración de todas las transiciones y respuesta concurrente; sin V nuevo
