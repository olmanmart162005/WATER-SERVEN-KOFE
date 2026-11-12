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

### 2026-11-12 · Frontend · Navbar de landing sin traslape y menos carga del hero
- Qué cambió: la barra encogida al hacer scroll pasa de `max-w-4xl` a `max-w-5xl` (el botón de tema ya no se encima con «Preguntas»); se quita `backdrop-blur-lg` y el fondo pasa a `bg-background/90`. El LaserFlow del hero usa `dpr={1}` para reducir píxeles a renderizar.
- Por qué / quién lo pidió: usuario; traslape visual en la barra y lag en equipos modestos sin cargador.
- Archivos: Frontend/src/components/landing/navbar.tsx, Frontend/src/components/landing/hero.tsx.
- Verificación: ver reporte de la tarea (typecheck local). Mejora de rendimiento sin medir aún en el equipo del usuario.
- Bloqueos / solicitudes abiertas: ninguna. Si el lag persiste: pausar shader fuera de vista y bajar fog/dust.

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
