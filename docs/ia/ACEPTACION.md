# Aceptación, validación y transferencia: módulo de IA

> **Importante.** Esta plantilla se completa **con el beneficiario durante la presentación y defensa**. No contiene firmas, aprobaciones ni datos de aceptación inventados. El PDF oficial no estaba en el repositorio cuando se preparó: antes de usarla, ajustar los campos para que coincidan **exactamente** con el **Anexo A** del documento «Requerimiento de incorporación del módulo de IA».

---

## A. Plantilla de aceptación del cambio (Anexo A)

| Campo | Valor |
|---|---|
| Proyecto | Water 7: Sistema de gestión de juntas de agua |
| Cambio | Incorporación del módulo de inteligencia artificial (Asistente de IA KOFE) |
| Versión del catálogo de capacidades | 2.0.0 |
| Beneficiario (junta / organización) | |
| Representante del beneficiario | |
| Equipo desarrollador | |
| Fecha de presentación | |
| Lugar | |
| Entorno de la demostración (URL / rama / commit) | |

### Capacidades presentadas

| Código | Capacidad | Demostrada (Sí/No) | Resultado coincide con el sistema (Sí/No) | Observaciones |
|---|---|---|---|---|
| IA-01 | Resumen de abonados | | | |
| IA-02 | Estado de cuentas | | | |
| IA-03 | Recaudación por período | | | |
| IA-04 | Reclamos y solicitudes | | | |
| IA-05 | Pagos por verificar | | | |
| IA-06 | Suspensiones y reconexiones | | | |
| IA-07 | Resumen financiero | | | |
| IA-08 | Estado de las conciliaciones | | | |
| IA-09 | Tarifas y reglas de la junta | | | |
| IA-10 | Usuarios y roles | | | |
| IA-11 | Actividad en la bitácora | | | |
| IA-12 | Guía de uso del sistema | | | |

### Restricciones verificadas en la demostración

| Restricción | Verificada (Sí/No) | Observaciones |
|---|---|---|
| Todos los usuarios de la junta, cada uno según los permisos de su rol | | |
| El superadministrador no tiene acceso | | |
| Solo datos de la junta activa | | |
| Solo lectura: no registra, modifica ni elimina | | |
| Rechaza consultas fuera del alcance | | |
| Las cifras se pueden comprobar en el sistema (Dashboard, Abonados, Caja) | | |

### Decisión del beneficiario

- [ ] Aceptado
- [ ] Aceptado con observaciones
- [ ] No aceptado

Observaciones / condiciones:

&nbsp;

| | Nombre | Cargo | Firma | Fecha |
|---|---|---|---|---|
| Beneficiario | | | | |
| Equipo desarrollador | | | | |
| Docente / coordinación | | | | |

---

## B. Registro de validación y dictamen

| # | Validación | Responsable | Estado | Fecha | Evidencia / justificación |
|---|---|---|---|---|---|
| 1 | Pruebas automáticas del módulo (funcionales, seguridad, errores) | Desarrollo | Ejecutadas localmente | 2026-11-30 | `PRUEBAS.md` §2 |
| 2 | Suite completa del Backend sin regresiones | Desarrollo | Ejecutada localmente | 2026-11-30 | `PRUEBAS.md` §3 |
| 3 | Compilación y lint del Frontend | Desarrollo | Ejecutada localmente | 2026-11-30 | `PRUEBAS.md` §3 |
| 4 | Revisión visual en escritorio y móvil | Desarrollo | Ejecutada con datos locales e intérprete simulado | 2026-11-30 | `PRUEBAS.md` §4 |
| 5 | Compatibilidad con la base real (KOFE-Branch) | Desarrollo | Verificada en solo lectura | 2026-11-30 | Sin cambios de esquema; `docs/BITACORA.md` |
| 6 | Prueba con el proveedor real (clave de Anthropic) | Responsable | **Pendiente** | | Requiere `ANTHROPIC_API_KEY`; ver `PRUEBAS.md` §5 |
| 7 | Prueba manual contra la base nueva | QA | **Pendiente** | | La base nueva aún no fue entregada |
| 8 | Despliegue en el entorno del beneficiario | Responsable de despliegue | **Pendiente** | | `README.md` §10 |
| 9 | CI en GitHub | Coordinación | **Pendiente** | | Se ejecuta al abrir el PR |
| 10 | Aceptación QA | Coordinación QA | **Pendiente** | | RULES §11 |
| 11 | Aceptación del beneficiario | Beneficiario | **Pendiente** | | Sección A, durante la defensa |

**Dictamen:** *(lo completa quien valida; no se emite dictamen anticipado)*

&nbsp;

---

## C. Evidencias de transferencia del módulo

| Elemento entregado | Ubicación | Entregado (Sí/No) | Recibido por | Fecha |
|---|---|---|---|---|
| Código Backend del módulo | `Backend/src/modules/ia/` | | | |
| Código Frontend del módulo | `Frontend/src/pages/asistente-ia.tsx`, `src/components/ia/`, `src/hooks/use-asistente-ia.ts`, `src/lib/modulos/contratos-ia.ts` | | | |
| Pruebas automáticas | `Backend/test/ia-integration.test.ts` | | | |
| Documentación técnica y manual de usuario | `docs/ia/README.md` | | | |
| Evidencias de pruebas | `docs/ia/PRUEBAS.md` | | | |
| Variables de entorno documentadas | `Backend/.env.example` y `README.md` §8 | | | |
| Explicación al equipo que lo mantendrá | `README.md` §12 | | | |
| Clave del proveedor de IA | En el gestor de secretos del servidor (**nunca** por chat ni en el repositorio) | | | |

## D. Evidencias de integración y despliegue

| Paso | Estado | Evidencia |
|---|---|---|
| Integración en la app existente (ruta, menú, permisos, OpenAPI) | Hecho localmente | Rutas en `App.tsx` y `app-sidebar.tsx`; prueba OpenAPI verde |
| Autenticación existente sin cambios | Verificado | Suite completa del Backend (`PRUEBAS.md` §3) |
| Base de datos real (nueva) | Pendiente | Esperando la base nueva |
| Despliegue | Pendiente | Lista de pasos en `README.md` §10 |
