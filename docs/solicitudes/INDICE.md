# Índice de solicitudes de traspaso

Actualizado: 2026-11-15. Generado con `node docs/solicitudes/generar-indice.mjs`. Regla: RULES §5 (trazabilidad de solicitudes). El nombre del archivo no cambia; el estado vive en la línea `Estado:` de cada solicitud. Estados: `pendiente`, `en curso`, `atendida`, `rechazada`.

## Para DBA
| Archivo | Fecha | Urgencia | Estado | Resolución |
|---|---|---|---|---|
| `dba/2026-11-03T11-04-00-solicitud-dba-sprint1.md` | 2026-11-03 | — | rechazada | histórica — el DBA entregó un esquema distinto (31 tablas, ver `Backend/database/reference/`); el SQL adjunto no debe aplicarse al modelo vigente. |
| `dba/2026-11-12T05-53-35-preguntas-modelo-cobros-finanzas-servicio.md` | 2026-11-12 | media | atendida | 2026-11-15 — reemplazada por dba/2026-11-15T13-06-45-solicitud-unica-dba.md (lo pendiente pasa a la sección A; las preguntas 2 a 9 quedaron resueltas en Backend, sección B). |
| `dba/2026-11-13T08-45-00-solicitud-consolidada-backend.md` | 2026-11-13 | alta | atendida | 2026-11-13 — aplicada por el DBA en development, qa y production (tabla solicitudes_registro_junta, unicidad del nombre de junta, permisos, roles_permisos, triggers y sp_crear_roles_junta); confirmado en dba/2026-11-15T13-06-45-solicitud-unica-dba.md, sección C. |
| `dba/2026-11-13T12-48-41-almacenamiento-foto-de-perfil.md` | 2026-11-13 | baja | atendida | 2026-11-15 — reemplazada por dba/2026-11-15T13-06-45-solicitud-unica-dba.md (punto 6). |
| `dba/2026-11-13T12-55-34-tabla-invitaciones.md` | 2026-11-13 | media | atendida | 2026-11-15 — reemplazada por dba/2026-11-15T13-06-45-solicitud-unica-dba.md (punto 5; la pregunta 1 ya la responde el esquema). |
| `dba/2026-11-13T20-00-00-carga-permisos-rbac.md` | 2026-11-13 | alta | atendida | 2026-11-13 — el DBA aplicó el script 018 sin cambios en development, qa y production (29 permisos; admin_jN con todos; otros roles sin permisos; superadmin sin filas) e igualó las tres ramas (informe «Carga de permisos (018) e igualación de ramas»). |
| `dba/2026-11-14T21-48-14-morosidad-vistas-financieras.md` | 2026-11-14 | media | atendida | 2026-11-15 — reemplazada por dba/2026-11-15T13-06-45-solicitud-unica-dba.md (puntos 1, 2 y 3). |
| `dba/2026-11-15T13-06-45-solicitud-unica-dba.md` | 2026-11-15 | alta | en curso | 2026-11-15 — respuesta del DBA: aplicados 1, 2, 6 (Neon Object Storage), 7 y 8 en development y qa, y el 8 también en production (scripts 019, 020 y 021); 3 parcial; 4 (talonarios) fuera de alcance; 5 espera respuestas de Backend. Falta aplicar 020 y 021 en production. Se cierra cuando Backend confirme las pruebas en development y qa. |

## Para Backend
| Archivo | Fecha | Urgencia | Estado | Resolución |
|---|---|---|---|---|
| `backend/2026-11-12T05-53-30-convenciones-y-permisos-modulos-figma.md` | 2026-11-12 | media | atendida | 2026-11-13 — implementado localmente por Backend (sin commit; CI y QA pendientes); falta el consumo en Frontend. |
| `backend/2026-11-12T05-53-31-contratos-cobros.md` | 2026-11-12 | media | atendida | 2026-11-13 — implementado localmente por Backend salvo `GET /morosos` y `GET /suspensiones`, apartados al Sprint 3 (otro integrante, rama `feature/suspensiones-reconexiones`); sin commit; CI y QA pendientes. |
| `backend/2026-11-12T05-53-32-contratos-finanzas.md` | 2026-11-12 | media | pendiente | 2026-11-13 — alcance del Sprint 3 (otros integrantes); plan guardado en espera, sin ejecutar. |
| `backend/2026-11-12T05-53-33-contratos-tarifa-por-conexion.md` | 2026-11-12 | baja | atendida | 2026-11-13 — implementado localmente por Backend (sin commit; CI y QA pendientes); falta el consumo en Frontend. |
| `backend/2026-11-12T05-53-34-contratos-servicio.md` | 2026-11-12 | baja | pendiente | 2026-11-13 — alcance del Sprint 3 (otros integrantes); plan guardado en espera, sin ejecutar. |
| `backend/2026-11-13T12-55-33-invitaciones-de-usuarios.md` | 2026-11-13 | media | pendiente | — |
| `backend/2026-11-14T21-48-16-reglas-suspension-en-operacion.md` | 2026-11-14 | media | pendiente | — |

## Para Frontend
| Archivo | Fecha | Urgencia | Estado | Resolución |
|---|---|---|---|---|
| `frontend/2026-11-12T06-20-34-contratos-api-s2-y-rbac.md` | 2026-11-12 | media | pendiente | Backend T9–T12 disponible localmente; consumo en Frontend, CI y QA pendientes. |
| `frontend/2026-11-12T11-40-00-respuesta-alineacion-contratos-cobros.md` | 2026-11-12 | media | pendiente | — |
| `frontend/2026-11-12T23-17-36-contrato-registro-de-juntas.md` | 2026-11-12 | media | atendida | 2026-11-13T20:01:00-06:00. Integración implementada y verificada localmente en E4 del plan secuencial; aprobación con DNI obligatorio y consulta pública de disponibilidad. El interruptor de los entornos permanece apagado; correo real, despliegue y aceptación QA pendientes. |
| `frontend/2026-11-13T16-20-00-observaciones-diseno-y-landing.md` | 2026-11-13 | baja | pendiente | — |
| `frontend/2026-11-14T21-48-15-contrato-dashboard-y-aviso-servicio.md` | 2026-11-14 | media | pendiente | — |
| `frontend/2026-11-15T14-34-05-contrato-reclamos.md` | 2026-11-15 | media | pendiente | — |
| `frontend/2026-11-15T21-16-49-idempotencia-cobros.md` | 2026-11-15 | alta | pendiente | — |
| `frontend/2026-11-15T21-16-49-talonario-virtual.md` | 2026-11-15 | media | pendiente | — |

## Para QA
Sin solicitudes.

## Para Docs/CI
Sin solicitudes.

## Resumen por estado
- rechazada: 1
- atendida: 10
- en curso: 1
- pendiente: 11

## Mapa de nombres viejos a nuevos
| Nombre anterior | Ahora |
|---|---|
| `dba/2026-11-12T06-19-42-rbac-permisos-dinamicos.md` | `dba/2026-11-13T08-45-00-solicitud-consolidada-backend.md` (punto 2) |
| `dba/2026-11-12T22-57-00-tabla-solicitudes-registro-junta.md` | `dba/2026-11-13T08-45-00-solicitud-consolidada-backend.md` (punto 1) |
| `dba/2026-11-12T05-53-35-preguntas-modelo-cobros-finanzas-servicio.md` | `dba/2026-11-15T13-06-45-solicitud-unica-dba.md` (sección A; preguntas 2 a 9 en la sección B) |
| `dba/2026-11-13T12-48-41-almacenamiento-foto-de-perfil.md` | `dba/2026-11-15T13-06-45-solicitud-unica-dba.md` (punto 6) |
| `dba/2026-11-13T12-55-34-tabla-invitaciones.md` | `dba/2026-11-15T13-06-45-solicitud-unica-dba.md` (punto 5) |
| `dba/2026-11-14T21-48-14-morosidad-vistas-financieras.md` | `dba/2026-11-15T13-06-45-solicitud-unica-dba.md` (puntos 1, 2 y 3) |
