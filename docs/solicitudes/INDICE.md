# Índice de solicitudes de traspaso

Actualizado: 2026-11-19. Generado con `node docs/solicitudes/generar-indice.mjs`. Regla: RULES §5 (trazabilidad de solicitudes). El nombre del archivo no cambia; el estado vive en la línea `Estado:` de cada solicitud. Estados: `pendiente`, `en curso`, `atendida`, `rechazada`.

## Para DBA
| Archivo | Fecha | Urgencia | Estado | Resolución |
|---|---|---|---|---|
| `dba/2026-11-03T11-04-00-solicitud-dba-sprint1.md` | 2026-11-03 | — | rechazada | histórica — el DBA entregó un esquema distinto (31 tablas, ver `Backend/database/reference/`); el SQL adjunto no debe aplicarse al modelo vigente. |
| `dba/2026-11-12T05-53-35-preguntas-modelo-cobros-finanzas-servicio.md` | 2026-11-12 | media | atendida | 2026-11-15 — reemplazada por dba/2026-11-15T13-06-45-solicitud-unica-dba.md (lo pendiente pasa a la sección A; las preguntas 2 a 9 quedaron resueltas en Backend, sección B). |
| `dba/2026-11-13T08-45-00-solicitud-consolidada-backend.md` | 2026-11-13 | alta | atendida | 2026-11-13 — aplicada por el DBA en development, qa y production (tabla solicitudes_registro_junta, unicidad del nombre de junta, permisos, roles_permisos, triggers y sp_crear_roles_junta); confirmado en dba/2026-11-15T13-06-45-solicitud-unica-dba.md, sección C. |
| `dba/2026-11-13T12-48-41-almacenamiento-foto-de-perfil.md` | 2026-11-13 | baja | atendida | 2026-11-15 — reemplazada por dba/2026-11-15T13-06-45-solicitud-unica-dba.md (punto 6). 2026-11-16: Backend implementado localmente con almacenamiento en memoria y contrato frontend/2026-11-16T01-45-50-contrato-foto-perfil.md; se conserva esta sustitución. Script 021 confirmado en development/qa; production y configuración AWS_* por servicio en Render pendientes de responsables. |
| `dba/2026-11-13T12-55-34-tabla-invitaciones.md` | 2026-11-13 | media | atendida | 2026-11-15 — reemplazada por dba/2026-11-15T13-06-45-solicitud-unica-dba.md (punto 5; la pregunta 1 ya la responde el esquema). |
| `dba/2026-11-13T20-00-00-carga-permisos-rbac.md` | 2026-11-13 | alta | atendida | 2026-11-13 — el DBA aplicó el script 018 sin cambios en development, qa y production (29 permisos; admin_jN con todos; otros roles sin permisos; superadmin sin filas) e igualó las tres ramas (informe «Carga de permisos (018) e igualación de ramas»). |
| `dba/2026-11-14T21-48-14-morosidad-vistas-financieras.md` | 2026-11-14 | media | atendida | 2026-11-15 — reemplazada por dba/2026-11-15T13-06-45-solicitud-unica-dba.md (puntos 1, 2 y 3). |
| `dba/2026-11-15T13-06-45-solicitud-unica-dba.md` | 2026-11-15 | alta | en curso | 2026-11-15 — respuesta del DBA: aplicados 1, 2, 6 (Neon Object Storage), 7 y 8 en development y qa, y el 8 también en production (scripts 019, 020 y 021); 3 parcial; 4 (talonarios) fuera de alcance; 5 espera respuestas de Backend. Falta aplicar 020 y 021 en production. Se cierra cuando Backend confirme las pruebas en development y qa. |
| `dba/2026-11-16T01-28-43-mapeo-unicidad-aceptacion-invitaciones.md` | 2026-11-16 | media | pendiente | — |
| `dba/2026-11-16T07-05-55-ampliar-tipo-reclamos-distribucion.md` | 2026-11-16 | alta | atendida | 2026-11-16T08:23:00-06:00. El responsable confirma corrección del DBA en las tres ramas y referencia regenerada. La captura local usa varchar(500); alta y PATCH distribucion pasan sin truncar. Cierre local: 19/19 pruebas Backend y 17/17 E2E de reclamos. Sin modificar referencia ni ejecutar DDL por el agente; CI y aceptación QA pendientes. |
| `dba/2026-11-18T09-10-09-almacenamiento-firma-sello-junta.md` | 2026-11-18 | baja | pendiente | — |
| `dba/2026-11-18T23-05-51-restricciones-unicas-y-tiempos-de-pago.md` | 2026-11-18 | media | atendida | 2026-11-18 — revisión de solo lectura del DBA, sin cambios. |

## Para Backend
| Archivo | Fecha | Urgencia | Estado | Resolución |
|---|---|---|---|---|
| `backend/2026-11-12T05-53-30-convenciones-y-permisos-modulos-figma.md` | 2026-11-12 | media | atendida | 2026-11-16T08:24:44-06:00. Backend y consumo Frontend integrados para módulos acordados; catálogos de permisos y contratos actuales, sin fallback de navegador. Ver reporte de integración del 16 de noviembre. Implementado y verificado localmente; CI remoto, despliegue y aceptación QA pendientes. |
| `backend/2026-11-12T05-53-31-contratos-cobros.md` | 2026-11-12 | media | atendida | 2026-11-16T08:24:44-06:00. Cobros completo integrado, incluidos morosos y suspensiones antes diferidos. Filtros/paginación/resumen API, mutaciones y UUID idempotente verificados; filtro visual de meses deshabilitado porque no existe en contrato. Implementado y verificado localmente; CI remoto, despliegue y aceptación QA pendientes. |
| `backend/2026-11-12T05-53-32-contratos-finanzas.md` | 2026-11-12 | media | atendida | 2026-11-16T08:24:44-06:00. API y pantallas de cuentas, categorías, movimientos, saldos/conciliación e informes integradas; esquemas Frontend validados desde HTTP, errores sin métricas inventadas y dinero exacto con BigInt. 41/41 E2E conjuntos Finanzas/Servicio/Cobros/Tarifa al cierre de limpieza. Implementado y verificado localmente; CI remoto, despliegue y aceptación QA pendientes. |
| `backend/2026-11-12T05-53-33-contratos-tarifa-por-conexion.md` | 2026-11-12 | baja | atendida | 2026-11-16T08:24:44-06:00. API consumida por tarifa de conexión y catálogos; demostración retirada, permisos y conservación de formulario comprobados junto con Cobros. Implementado y verificado localmente; CI remoto, despliegue y aceptación QA pendientes. |
| `backend/2026-11-12T05-53-34-contratos-servicio.md` | 2026-11-12 | baja | atendida | 2026-11-16T08:24:44-06:00. Interrupciones y mantenimientos con API real, foto y filtros/acciones. PATCH de interrupción conserva precisión y solo envía cambios; catálogos recuperables y errores preservan campos. Contratos HTTP y E2E locales aprobados. Implementado y verificado localmente; CI remoto, despliegue y aceptación QA pendientes. |
| `backend/2026-11-13T12-55-33-invitaciones-de-usuarios.md` | 2026-11-13 | media | atendida | 2026-11-16 — API implementada localmente con contrato final en frontend/2026-11-16T01-28-43-contrato-invitaciones.md; cambia permisos, acciones, DNI y correo después del commit por decisión del responsable. Integración Frontend y QA pendientes; 022 requerido antes del código en cada rama. |
| `backend/2026-11-14T21-48-16-reglas-suspension-en-operacion.md` | 2026-11-14 | media | atendida | 2026-11-19 — el responsable adoptó las dos reglas. Implementadas localmente: `forzar:true` exige motivo (400 «La suspensión forzada requiere motivo») y, sin forzar y bajo el umbral de mora de la junta, 409 «Debe N mes(es); la junta suspende desde M» con `details {mesesAdeudados, mesesSuspension}`, comprobado antes del procedimiento y solo en conexión activa. Contrato en `frontend/2026-11-19T05-00-00-contrato-sello-cuenta-version-y-suspension.md`; SPEC `I.operacion.suspension` actualizado. |
| `backend/2026-11-18T09-10-09-firma-sello-recibos.md` | 2026-11-18 | baja | atendida | 2026-11-19 — implementada localmente: `GET\|PUT\|DELETE /juntas/:juntaId/sello-recibo` y `GET .../imagen` (módulo `Backend/src/modules/sello-recibo/`), con validación del PNG sin dependencias nuevas, `cobros.ver` para leer y `juntas.editar` para cambiar, auditoría `CARGAR_SELLO_JUNTA` y `QUITAR_SELLO_JUNTA` sin bytes, clave ni hash, y compensación del objeto. Tabla `juntas_sellos` del DBA (development y qa; production pendiente) y bucket `SELLOS_BUCKET` (`sellos-juntas`). No se despliega en un entorno sin la tabla ni el bucket (SPEC T41). Contrato en `frontend/2026-11-19T05-00-00-contrato-sello-cuenta-version-y-suspension.md`. |
| `backend/2026-11-18T09-27-39-cobrador-en-recibos.md` | 2026-11-18 | baja | atendida | 2026-11-19 — implementada localmente: `registradoPor {primerNombre, primerApellido, rol\|null}` en alta, detalle y lista de pagos, con el rol vigente activo en la junta del pago (decisión del responsable: rol vigente por ahora, sin DBA). La instantánea del rol al cobrar queda diferida (columnas en `pagos`, solicitud al DBA para después). Contrato publicado en `frontend/2026-11-19T03-45-00-contrato-registrado-por-en-recibos.md`. |

## Para Frontend
| Archivo | Fecha | Urgencia | Estado | Resolución |
|---|---|---|---|---|
| `frontend/2026-11-12T06-20-34-contratos-api-s2-y-rbac.md` | 2026-11-12 | media | atendida | 2026-11-16T08:24:44-06:00. Abonados, conexiones, cargos y pagos consumen API; RBAC dinámico ya integrado. Estados y dinero alineados; regresión local de 21 E2E de Abonados/Conexiones y suite completa al cierre. Implementado y verificado localmente; CI remoto, despliegue y aceptación QA pendientes. |
| `frontend/2026-11-12T11-40-00-respuesta-alineacion-contratos-cobros.md` | 2026-11-12 | media | atendida | 2026-11-16T08:24:44-06:00. Rutas y envelopes actuales integrados, morosos/suspensiones paginados, estados y permisos API. El contrato V63 posterior reemplaza el apartado histórico D4: UUID por intento y replay verificado sin duplicar pagos. Implementado y verificado localmente; CI remoto, despliegue y aceptación QA pendientes. |
| `frontend/2026-11-12T23-17-36-contrato-registro-de-juntas.md` | 2026-11-12 | media | atendida | 2026-11-13T20:01:00-06:00. Integración implementada y verificada localmente en E4 del plan secuencial; aprobación con DNI obligatorio y consulta pública de disponibilidad. El interruptor de los entornos permanece apagado; correo real, despliegue y aceptación QA pendientes. |
| `frontend/2026-11-13T16-20-00-observaciones-diseno-y-landing.md` | 2026-11-13 | baja | pendiente | — |
| `frontend/2026-11-14T21-48-15-contrato-dashboard-y-aviso-servicio.md` | 2026-11-14 | media | atendida | 2026-11-16T08:24:44-06:00. Dashboard conectado sin cifras fijas; permiso, contexto, errores y datos reales comprobados en 5/5 E2E y 6/6 pruebas Backend. Mantenimientos conservan POST inicial y PATCH del contrato vigente; referencia DBA corregida descuenta solo pagos válidos. Implementado y verificado localmente; CI remoto, despliegue y aceptación QA pendientes. |
| `frontend/2026-11-15T14-34-05-contrato-reclamos.md` | 2026-11-15 | media | atendida | 2026-11-16T08:24:44-06:00. Pestaña de conexión integrada: categoría/tipo, cuatro estados, permisos independientes, foto binaria y conservación ante 409. B49 corregida por DBA en tres ramas, referencia varchar(500); alta/PATCH distribucion sin truncar verdes. Cierre 17/17 E2E y 19/19 Backend. Implementado y verificado localmente; CI remoto, despliegue y aceptación QA pendientes. |
| `frontend/2026-11-15T21-16-49-idempotencia-cobros.md` | 2026-11-15 | alta | atendida | 2026-11-16T08:24:44-06:00. Caja y cobro en conexión reutilizan UUID y cuerpo ante resultado incierto, muestran mismo recibo en replay y conservan campos ante 409. Dos regresiones E2E nuevas verifican un solo pago y clave nueva al siguiente cobro. Implementado y verificado localmente; CI remoto, despliegue y aceptación QA pendientes. |
| `frontend/2026-11-15T21-16-49-talonario-virtual.md` | 2026-11-15 | media | atendida | 2026-11-16T08:24:44-06:00. Talonario anual integrado en conexión, 12 cupones/estimados, recibos, totales API e impresión del navegador. Asistencias retirada. 3/3 E2E (375px claro/oscuro, impresión, año y permisos) y 3/3 Backend. Implementado y verificado localmente; CI remoto, despliegue y aceptación QA pendientes. |
| `frontend/2026-11-16T01-28-43-contrato-invitaciones.md` | 2026-11-16 | alta | atendida | 2026-11-16T08:24:44-06:00. Panel existente integrado sobre cambios de Joshi; lista/resumen, creación, reenvío/revocación y permisos. Página pública con aceptación, DNI y contraseña; enlace desde correo local hasta login y negativos comprobados. 3/3 E2E y 13/13 Backend; A2 excluida. Implementado y verificado localmente; CI remoto, despliegue y aceptación QA pendientes. |
| `frontend/2026-11-16T01-45-50-contrato-foto-perfil.md` | 2026-11-16 | media | atendida | 2026-11-16T08:24:44-06:00. Mi perfil permite vista previa, guardar y quitar; menú y usuarios piden URL bajo demanda y renuevan. Validación y reintento con almacenamiento en memoria; error opcional no bloquea perfil. 9/9 Backend; cuatro E2E en suite final. Implementado y verificado localmente; CI remoto, despliegue y aceptación QA pendientes. |
| `frontend/2026-11-18T23-05-51-qa-backend-409-campo-y-busqueda-caja.md` | 2026-11-18 | media | pendiente | — |
| `frontend/2026-11-19T03-10-00-contratos-qa-roles-tarifas.md` | 2026-11-19 | media | atendida | 2026-11-19 |
| `frontend/2026-11-19T03-45-00-contrato-registrado-por-en-recibos.md` | 2026-11-19 | baja | pendiente | — |
| `frontend/2026-11-19T05-00-00-contrato-sello-cuenta-version-y-suspension.md` | 2026-11-19 | media | pendiente | — |

## Para QA
Sin solicitudes.

## Para Docs/CI
Sin solicitudes.

## Resumen por estado
- rechazada: 1
- atendida: 26
- en curso: 1
- pendiente: 7

## Mapa de nombres viejos a nuevos
| Nombre anterior | Ahora |
|---|---|
| `dba/2026-11-12T06-19-42-rbac-permisos-dinamicos.md` | `dba/2026-11-13T08-45-00-solicitud-consolidada-backend.md` (punto 2) |
| `dba/2026-11-12T22-57-00-tabla-solicitudes-registro-junta.md` | `dba/2026-11-13T08-45-00-solicitud-consolidada-backend.md` (punto 1) |
| `dba/2026-11-12T05-53-35-preguntas-modelo-cobros-finanzas-servicio.md` | `dba/2026-11-15T13-06-45-solicitud-unica-dba.md` (sección A; preguntas 2 a 9 en la sección B) |
| `dba/2026-11-13T12-48-41-almacenamiento-foto-de-perfil.md` | `dba/2026-11-15T13-06-45-solicitud-unica-dba.md` (punto 6) |
| `dba/2026-11-13T12-55-34-tabla-invitaciones.md` | `dba/2026-11-15T13-06-45-solicitud-unica-dba.md` (punto 5) |
| `dba/2026-11-14T21-48-14-morosidad-vistas-financieras.md` | `dba/2026-11-15T13-06-45-solicitud-unica-dba.md` (puntos 1, 2 y 3) |
