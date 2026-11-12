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

### 2026-11-12 · Backend · Morosos, suspensiones y reconexiones
- Qué cambió: 4 rutas bajo `/juntas/:juntaId`: `GET /morosos` (sobre `vw_reporte_morosos`, paginado, `resumen` de toda la junta, DNI enmascarado en el servidor), `GET /suspensiones` (historial paginado, filtro `abiertas`/`conexionId`), `POST /conexiones/:conexionId/suspension` (`sp_suspender_conexion`; forzar exige motivo) y `POST /conexiones/:conexionId/reconexion` (`sp_reconectar_conexion`, flujo en dos pasos con cargo único). Permisos nuevos `cobros.ver` y `cobros.suspender`, solo `superadmin`/`admin_jN`. El helper de rutas protegidas se extrajo a `Backend/src/http/protected-route.ts` sin cambiar el comportamiento de las rutas existentes.
- Por qué / quién lo pidió: usuario (Backend); contrato pedido por Frontend en `docs/solicitudes/backend/2026-11-12T05-53-31-contratos-cobros.md` (sección Morosos y suspensiones) y convenciones `2026-11-12T05-53-30`.
- SPEC: se agregan `I.cobros`, V34 (reglas de suspensión/reconexión) y V35 (convenciones de listas, dinero y DNI en cobros), propuestas y confirmadas por el usuario según RULES §1.2.
- Archivos: SPEC.md, Backend/src/http/protected-route.ts, Backend/src/modules/cobros/*, Backend/src/modules/juntas/integrated.routes.ts, Backend/src/security/{policy,routes}.ts, Backend/test/{cobros-fixture,cobros-schema.test,cobros-suspensiones-integration.test,suspensiones-service.test,security-policy.test}.ts.
- Revisión final de la rama: se corrigieron 3 hallazgos con prueba de regresión: el cargo de reconexión creado sin reconectar ahora se audita (`CARGO_RECONEXION_CREADO`, tabla `cargos`, misma transacción); `q` solo coincide con el DNI completo para que no pueda reconstruirse por prefijo; `POST /suspension` sin body equivale a `{}`.
- Verificación: `npm test` 192/192 (línea base 163 + 29 nuevas: permisos, esquemas, servicio, integración SQL/HTTP con aislamiento entre juntas, repetición, rollback, OpenAPI y regresiones de la revisión), `npm run typecheck` y `npm run build` correctos. Solo PGlite local; nada contra Neon. CI de GitHub aún no ejecutado.
- Bloqueos / solicitudes abiertas: la regla oficial de «candidata a suspensión» (total de meses frente a consecutivos) y el uso mixto de `fn_hoy()`/`CURRENT_DATE` quedan pendientes de consulta al DBA (la canaliza el coordinador de Backend). `abonados.dni` admite `null` y la API lo devuelve como `null`; el contrato de Frontend lo declara texto obligatorio (a coordinar con Frontend). La regla «forzar exige motivo» es más estricta que el contrato. Pendientes menores de la revisión: filas de bitácora escritas por los SP sin IP/módulo, `conexionId` ajeno en `/suspensiones` devuelve lista vacía en vez de 404.
- Excepción a RULES §2.1 (registrada según §1.1): los commits y el push de esta rama los hizo la IA por instrucción explícita del usuario, sin firmas de IA.

### 2026-11-12 · Frontend · Corrección de CI: enlace «Calendario» del menú (B27)
- Qué cambió: «Calendario» vuelve a ser un **ítem plano con ese nombre exacto** en Administración (entre Catálogos y Bitácora); el submenú Servicio queda con Interrupciones y Mantenimientos. Docs de QA ajustados (servicio.md y mejoras-de-flujo.md, con una sección de dependencias entre menú y E2E). SPEC §B27 registra la causa.
- Por qué / quién lo pidió: usuario; fallaban en CI los 2 E2E de `calendario.spec.ts` (`getByRole("link", { name: "Calendario", exact: true })`, 45 s de espera). Causa: el commit del menú en lista desplegable (`11d391f`) movió y renombró el enlace dentro de un submenú cerrado; el commit de documentación **no** intervino.
- Archivos: Frontend/src/components/app-sidebar.tsx, Frontend/docs/qa/{servicio,mejoras-de-flujo}.md, SPEC.md (§B27), docs/BITACORA.md.
- Verificación: `tsc -b --noEmit` y `oxlint` sin hallazgos; revisión de los selectores de los 20 E2E: solo «Calendario», «Usuarios» y «Roles y permisos» dependen del menú y los tres vuelven a ser enlaces planos visibles con su nombre original. **No se ejecutó la suite E2E** (pendiente de permiso del usuario; levanta API y frontend locales).
- Límites: la entrada de bitácora de la Fase 4 dice que Calendario pasó a Servicio; esa decisión queda revertida aquí.
- Bloqueos / solicitudes abiertas: propuesta de regla nueva (V34: los enlaces de navegación que usan los E2E conservan nombre accesible y visibilidad sin abrir submenús), pendiente de tu autorización según RULES §1.2.

### 2026-11-12 · Frontend/QA · Documentación para QA de los módulos nuevos
- Qué cambió: nueva carpeta `Frontend/docs/` (guía para el equipo de QA): índice; **cómo probar** (entorno de demostración local, qué es la demostración, dependencia de la fecha, plantilla de defecto y 15 pruebas transversales); un documento por módulo (**Cobros, Finanzas, Tarifas, Servicio**) con mapa de pantallas, flujo paso a paso, reglas de negocio, datos de demostración y criterios de aceptación con ID (COB-, FIN-, TAR-, SER-) y casos negativos; **7 flujos entre módulos** con los números esperados; glosario; **matriz de cobertura del diccionario de datos** (31 tablas, 14 vistas, 15 procedimientos) con las brechas por impacto; y un registro de **mejoras de flujo** (M-01…M-14, estructura de menú propuesta por tarea y preguntas para QA). Enlace desde `Frontend/README.md`.
- Por qué / quién lo pidió: usuario; que QA lea, entienda lo que hace cada función y el flujo, abierto a mejorarlo con foco en la experiencia de usuario.
- Archivos: Frontend/docs/README.md, Frontend/docs/qa/{00-como-probar,cobros,finanzas,tarifas,servicio,flujos-entre-modulos,glosario,cobertura-diccionario,mejoras-de-flujo}.md, Frontend/README.md.
- Verificación: los importes y recorridos documentados se comprobaron ejecutando la lógica de la demostración (los 7 flujos coinciden con el documento) y también para otras fechas (después del día 15 y cambio de mes), lo que quedó anotado como advertencia; sin código de producto modificado.
- Hallazgos que quedan documentados (no corregidos): (1) rechazar un pago **no** lo anula ni revierte sus ingresos (propuesta M-12); (2) el Dashboard sigue con cifras de ejemplo fijas (M-05); (3) no se localizó en la interfaz restablecer la contraseña de otra persona; (4) Calendario no marca inicio/fin reales de turnos.
- Límites: los valores absolutos dependen de la fecha (12-nov-2026 como referencia); no se vio la interfaz en navegador; las propuestas de mejora no están implementadas ni aprobadas.
- Bloqueos / solicitudes abiertas: decisión del equipo sobre las propuestas M-01…M-14 y sobre la adaptación de Abonados/Conexiones.

### 2026-11-12 · Frontend · Fase 4: Tarifa por conexión, Interrupciones y Mantenimientos; menú en lista desplegable
- Qué cambió:
  - **Menú lateral:** los módulos con varias pantallas (Cobros, Finanzas, Servicio) se despliegan **en línea**, como una lista dentro del sidebar (`SidebarMenuSub*` de shadcn, botón con `aria-expanded`/`aria-controls`; abierto por defecto si la pantalla actual es del módulo). Sustituye al submenú flotante de la Fase 3. **Calendario** pasa de «Administración» a **Servicio**, que es su módulo en el Figma; «Tarifa por conexión» queda como ítem del grupo «Módulos».
  - **Tarifa por conexión** (`/tarifas/conexiones`, `catalogos.ver`/`catalogos.editar`): tabla con filtros (tarifa, excepción, perfil, sector), indicadores, panel de resumen/proyección por tarifa y drawer con el origen de la tarifa y la excepción (fijar o quitar).
  - **Interrupciones** (`/servicio/interrupciones`, `servicio.ver`/`servicio.editar`): diseñada desde el diccionario (el Figma solo trae el marco vacío); filtros, indicadores (en curso, programadas, sin avisar), alta/edición en drawer y «Finalizar» en un clic. Horas en la zona de la junta.
  - **Mantenimientos** (`/servicio/mantenimientos`): filtros, indicadores, alta/edición en drawer con las reglas del diccionario (resolución no anterior al reporte, costo ≥ 0).
  - Selectores de sector, calle y tipo de tarifa: con el backend real salen de Catálogos de la junta; en demostración, de los datos de ejemplo (`useOpcionesCatalogo`).
  - Anexos v1.1 a las solicitudes de Tarifa por conexión y Servicio.
- Por qué / quién lo pidió: usuario; lista desplegable en el sidebar y Fase 4.
- Archivos: Frontend/src/pages/{tarifas-conexiones,servicio-interrupciones,servicio-mantenimientos}.tsx, components/{tarifas,servicio}/*, components/app-sidebar.tsx, hooks/use-opciones-catalogo.ts, lib/demo/{consultas-servicio,operaciones-servicio,fuentes}.ts, lib/modulos/{contratos,etiquetas,formato}.ts, App.tsx, layouts/app-layout.tsx; docs/solicitudes/backend/…05-53-33 y …05-53-34 (anexos).
- Verificación: `tsc -b --noEmit` y `oxlint` sin hallazgos en archivos nuevos; escenario local de Tarifa/Servicio (≈70 comprobaciones: esquemas, filtros, paginación, resúmenes, excepciones que cambian la proyección y la emisión, reglas de fechas/costos, zona horaria incluido el cruce de medianoche) y los de Finanzas, Cobros y semilla en verde; `vite build` y búsqueda en `dist/`: sin semilla, operaciones ni datos de demostración en producción.
- Límites: no vistas en navegador; Mantenimientos sin carga de foto ni gasto anidado (decisión de v1, documentada); permisos `servicio.*` aún no existen en Backend (solo superadmin ve el módulo).
- Bloqueos / solicitudes abiertas: contratos de Tarifa por conexión y Servicio pendientes de Backend; el DBA debe decidir cómo anular una interrupción sin borrarla (la tabla no tiene estado).

### 2026-11-12 · Frontend · Fase 3: Finanzas (5 pantallas) y menú con submenús desplegables
- Qué cambió: 
  - **Menú lateral:** los módulos con varias pantallas (Cobros, Finanzas) pasan a un grupo «Módulos» con un submenú desplegable (`DropdownMenu` de shadcn, igual que el selector de junta); el módulo se marca activo si alguna de sus pantallas lo está y el submenú señala la pantalla actual. Los módulos de una sola pantalla siguen como ítems planos.
  - **Finanzas** (`finanzas.ver`/`finanzas.editar`): *Cuentas* (tarjetas con saldo calculado, alta/edición/activación; el tipo y el saldo inicial no se editan), *Libro de movimientos* (filtros, resumen del filtro, detalle, registrar gasto y anular gasto con motivo; los ingresos de pagos no se anulan aquí), *Saldos de corte* (conciliación por fecha de corte y registro de saldo real), *Categorías y mapeo* (catálogo global y mapeo cargo→categoría de ingreso; escritura solo superadmin), *Informes* (resumen mensual con gráfico y tabla, trimestral, gastos por categoría, recaudación por concepto).
  - Demostración de Finanzas con las reglas del diccionario: gasto solo con categoría de egreso y cuenta activa, un saldo por cuenta y fecha, categoría única por nombre y tipo, no desactivar una categoría mapeada, mapeo solo a categorías de ingreso (y un pago nuevo usa el mapeo vigente).
  - Anexo v1.1 a la solicitud de contratos de Finanzas (parámetros, resumen del filtro, conciliación, informes y elementos del Figma sin respaldo en el diccionario).
- Por qué / quién lo pidió: usuario; submenús desplegables y Fase 3 del plan.
- Archivos: Frontend/src/pages/finanzas-{cuentas,movimientos,saldos,categorias,informes}.tsx, components/finanzas/*, components/app-sidebar.tsx, hooks/use-finanzas.ts, lib/demo/{consultas-finanzas,operaciones-finanzas,fuentes}.ts, lib/modulos/{contratos,etiquetas,formato}.ts, App.tsx, layouts/app-layout.tsx; docs/solicitudes/backend/…05-53-32-contratos-finanzas.md (anexo).
- Verificación: `tsc -b --noEmit` y `oxlint` sin hallazgos en archivos nuevos; escenario local de Finanzas (≈60 comprobaciones: esquemas de todas las listas, filtros y paginación, reglas de cuentas/gastos/anulaciones/saldos/categorías/mapeo, coherencia de informes con el libro, fines de mes incluido febrero bisiesto) y los de Cobros y semilla en verde; `vite build` y búsqueda en `dist/`: sin semilla, operaciones ni datos de demostración en producción.
- Límites: no vistas en navegador; el gráfico usa `Number` solo para dibujar (los importes mostrados y sumados van en texto/centavos); el submenú es un menú flotante (no hay `Collapsible` en `ui/`; un submenú en línea requeriría `npx shadcn@latest add collapsible`).
- Bloqueos / solicitudes abiertas: contratos de Finanzas pendientes de Backend; DBA debe confirmar categorías/mapeo globales (sin `junta_id`) y el cálculo de conciliación a fecha de corte.

### 2026-11-12 · Frontend · Fase 2 (parte 2): Emisión masiva, Caja, Pagos por verificar y Morosos
- Qué cambió: cuatro pantallas de Cobros con detalle y acciones en drawers, siempre con los tres estados (cargando, error con reintento, módulo no disponible) y la insignia de demostración en desarrollo:
  - **Emisión masiva** (`/cobros/emision`): período, indicadores, padrón con validación previa, confirmación en drawer y «Cargos anticipados» (1–24 meses).
  - **Caja** (`/cobros/caja`): búsqueda de conexión, cargos pendientes en el orden real de aplicación con simulación del pago, método de pago (referencia obligatoria si no es efectivo, cambio informativo), fecha sin futuro, anticipo, `Idempotency-Key` y bloqueo de doble envío; pestaña de recibos emitidos.
  - **Pagos por verificar** (`/cobros/verificar`): indicadores, pestañas por método y recibo con aprobar/rechazar (rechazo con confirmación).
  - **Morosos y suspensiones** (`/cobros/morosos`): filtros, suspender (forzar si no llega al umbral) y reconectar, con pestaña de historial de suspensiones.
  - `ReciboDrawer` único para ver el recibo, verificar (`cobros.verificar`) y anular con motivo (`cobros.anular`). Menú «Cobros» con las cinco entradas.
- Por qué / quién lo pidió: usuario; continuación de la Fase 2.
- Archivos: Frontend/src/pages/cobros-{emision,caja,verificar,morosos}.tsx (y cobros-cargos.tsx reutilizando bloques), components/cobros/{bloques,buscador-conexion,recibo-drawer,emision-drawers,suspension-drawers}.tsx, lib/demo/{fuentes,consultas}.ts, lib/modulos/{contratos,etiquetas,formato}.ts, App.tsx, app-sidebar.tsx, app-layout.tsx.
- Verificación: `tsc -b --noEmit` y `oxlint` sin hallazgos en archivos nuevos; escenario local de operaciones y semilla en verde (incluye esquemas de lista, detalle y por verificar); `vite build` y búsqueda en `dist/`: sin semilla, operaciones ni datos de demostración en producción.
- Límites: no se han visto en navegador (requiere backend local con sesión); las operaciones de demostración no modelan concurrencia; sin diálogo modal (se usan drawers); `cuentaId` de destino no se elige en Caja (lo asigna el servidor: caja para efectivo, primera cuenta bancaria activa para el resto), a la espera del módulo de Finanzas.
- Bloqueos / solicitudes abiertas: contratos de Cobros pendientes de Backend (ver anexo v1.1); decisión del DBA sobre anulación de cargos.

### 2026-11-12 · Frontend · Fase 2 (parte 1): base de Cobros y pantalla de Cargos
- Qué cambió: contratos de listas de Cobros (cargos con resumen, pagos, morosos, suspensiones, previa de emisión, búsqueda de conexiones); `useModulo` con filtros/paginación (misma consulta en servidor y demostración), conservación de la lista al paginar y descarte al cambiar de junta, y `useAccionJunta` (petición real o, en demostración, operación sobre memoria + aviso «no se guardó»); operaciones de demostración que reproducen `fn_registrar_pago`, `sp_anular_pago`, `sp_pago_verificar`, `sp_suspender_conexion`, `sp_reconectar_conexion`, `sp_generar_mensualidades` y `sp_generar_cargos_anticipados`; pantalla **Cobros · Cargos** (`/cobros/cargos`, permiso `cobros.ver`) con indicadores, filtros, paginación y drawer de detalle con anulación (`cobros.anular`, motivo obligatorio); menú agrupado por módulo; `EstadoModulo` (sin permiso, cargando, error con reintento, no disponible). Anexo v1.1 a la solicitud de contratos de Cobros (filtros, `resumen`, filas de la previa, búsqueda de conexiones y los elementos del Figma que no se construyen por no tener respaldo en el diccionario).
- Por qué / quién lo pidió: usuario; plan A+B, Fase 2.
- Archivos: Frontend/src/pages/cobros-cargos.tsx, components/cobros/cargo-drawer.tsx, components/modulo-estado.tsx, hooks/use-modulo.ts, hooks/use-debounced.ts, lib/modulos/{contratos,fuente,formato,etiquetas}.ts, lib/demo/{base,operaciones,consultas,fuentes,almacen}.ts, app-sidebar.tsx, app-layout.tsx, App.tsx; docs/solicitudes/backend/…05-53-31-contratos-cobros.md (anexo).
- Verificación: `tsc -b --noEmit` y `oxlint` sin hallazgos en archivos nuevos; escenario local (fuera del repo) de 60+ comprobaciones sobre las operaciones (aplicación del más viejo al más nuevo, anticipos, validaciones, verificación, anulaciones, suspensión/reconexión, emisión idempotente, esquemas y coherencia contable); `vite build` y búsqueda en `dist/`: la semilla y las operaciones de demostración no están en el paquete de producción.
- Límites: aún no probado en navegador (requiere backend local con sesión; la ruta de Cobros responde 404 y activa la demostración); modal de confirmación y diálogos centrados no existen en `ui/` (se usan drawers). Pendiente de la fase: Emisión masiva, Caja, Pagos por verificar y Morosos.
- Bloqueos / solicitudes abiertas: contratos pendientes de Backend/DBA.

### 2026-11-12 · Frontend · Fase 1: base de módulos (contratos, fuente con demostración, semilla)
- Qué cambió: esquemas Zod de los contratos v1 (Cobros, Finanzas, Tarifa por conexión, Servicio); hook `useModulo`/`useModuloJunta` que valida la respuesta del backend y, solo ante `404 NOT_FOUND «Ruta no encontrada:»` y solo en desarrollo, usa la demostración (otros errores nunca se tapan); almacén de demostración en memoria (se descarta al cambiar de junta, vuelve a la semilla al recargar); insignia `DemoBadge` (shadcn `Badge`); semilla coherente con el diccionario (8 conexiones, 62 cargos, 50 pagos, 81 movimientos, saldos de corte, interrupciones, mantenimientos) y funciones que calculan las «vistas» (morosos, tarifa por conexión, saldos, informes). Importes en centavos enteros.
- Por qué / quién lo pidió: usuario; plan A+B aprobado (excepción a V29 registrada en la entrada de Fase 0, tarea T32).
- Archivos: Frontend/src/lib/modulos/{contratos,fuente}.ts, Frontend/src/hooks/use-modulo.ts, Frontend/src/components/demo-badge.tsx, Frontend/src/lib/demo/{base,semilla,vistas,almacen}.ts.
- Verificación: `tsc -b --noEmit` y `oxlint` sin errores; script local (fuera del repo) que valida toda la semilla contra los esquemas y comprueba coherencia: detalle de pago = total, movimientos = pago, recaudación por concepto = ingresos del libro, saldos de corte con una única diferencia intencional, morosos y candidatas a suspensión, DNI de 13 dígitos, reglas de cuentas y de fechas.
- Límites: el hook aún no se ha ejecutado en navegador (ninguna pantalla lo usa hasta la Fase 2); no se comprobó que la demostración quede fuera del bundle de producción (se verificará con `vite build` cuando exista la primera pantalla). Menú agrupado por módulo diferido a la Fase 2 para no dejar enlaces sin página; la marca de demostración va en cada pantalla, no en el menú (el estado depende de la respuesta de cada endpoint).
- Bloqueos / solicitudes abiertas: contratos pendientes de Backend/DBA (ver entrada de Fase 0).

### 2026-11-12 · Frontend/Docs · Fase 0: contratos a Backend/DBA y excepción de datos de demostración
- Qué cambió: se redactan 5 solicitudes a Backend (convenciones y permisos; contratos de Cobros, Finanzas, Tarifa por conexión y Servicio) y 1 al DBA (9 decisiones de modelo). Se agrega T32 a SPEC §T.
- **Excepción registrada (RULES §1.1) a SPEC V29 «sin métricas ficticias», sin modificar V29:** el frontend mostrará datos de demostración en los módulos del Figma sin endpoint, **solo en desarrollo** (nunca en producción), con insignia visible «Datos de demostración», únicamente cuando el backend responda `404 NOT_FOUND` «Ruta no encontrada:» (no ante 401/403/5xx ni red), con escrituras solo en memoria y aviso «no se guardó en el servidor». Motivo: hacer visible el avance del frontend mientras Backend entrega los endpoints. Vigencia: hasta cerrar T32.
- Por qué / quién lo pidió: usuario; fusionar demostración visible con solicitud formal a Backend.
- Archivos: docs/solicitudes/backend/2026-11-12T05-53-30…34-*.md, docs/solicitudes/dba/2026-11-12T05-53-35-preguntas-modelo-cobros-finanzas-servicio.md, SPEC.md (T32).
- Verificación: solo documentos; sin código ni infraestructura tocados.
- Bloqueos / solicitudes abiertas: contratos de Cobros/Finanzas/Servicio/Tarifa por conexión pendientes de Backend; 9 preguntas pendientes del DBA (incluye Talonarios/Asistencias sin tabla). Abonados y conexiones no se tocan (no son compatibles con el diccionario; adaptación diferida, requiere autorización).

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
