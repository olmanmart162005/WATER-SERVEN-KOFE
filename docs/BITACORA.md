# Bitácora

### 2026-11-15 · Frontend · Hero de la landing: video en autoplay con resplandor y diálogo de reproducción
- Qué cambió: la captura del dashboard del hero se reemplaza por `hero.mp4` (borrador del video 3D, 720×576, 14.5 s, con audio) en bucle, sin sonido y en autoplay dentro de un `Backlight`; al hacer clic abre un diálogo con el video completo, controles y sonido (Escape, clic fuera y foco atrapado vía Radix). Con «reducir movimiento» no se reproduce solo (se ve la portada). Texto al pie actualizado. Componentes nuevos escritos a mano al estilo Magic UI, sin consultar el registro ni agregar dependencias: `ui/backlight.tsx` (el resplandor es decorativo: `aria-hidden`, `inert`, copia ligera del video) y `ui/hero-video-dialog.tsx` (usa `radix-ui`, ya instalado, y un `<video>` en lugar del iframe de YouTube).
- Medidas: el marco ocupa todo el ancho de la sección (mismos márgenes que tenía la imagen) y la proporción la toma del propio video y el hero recorta el 20 % del alto (`RECORTE_ALTO` en `hero.tsx`; recorte centrado con `object-cover`, 10 % arriba y 10 % abajo; el diálogo muestra el video completo con `max-h-[85svh]`). Medido con el borrador 5:4 (720×576): 1230×787 px en lugar de 1230×985. Con el video horizontal definitivo se recalcula solo.
- Archivos: `Frontend/src/components/landing/hero.tsx`, `ui/backlight.tsx`, `ui/hero-video-dialog.tsx`, `Frontend/public/landing/hero.mp4` (copia de `Descargas/water7_borrador_con_pista.mp4`, 2.5 MB), `hero-poster.jpg` (fotograma inicial extraído con Chrome).
- Verificación: `tsc -p tsconfig.app.json --noEmit` y `oxlint` sin errores; revisión visual con Chrome en claro, oscuro y 390 px; ambos videos reproducen, el diálogo abre con sonido y controles y se cierra con Escape. Sin E2E ni QA; `dashboard-*.png` siguen en uso en `/acerca`.
- Límites: el borrador está a la mitad de resolución (720×576), por eso se ve algo suave al ampliarlo; conviene reemplazarlo por el render final de 1440×1152 con el mismo nombre. Falta probar en Safari/iOS y con datos móviles (2.5 MB).
- Un video por tema: el hero (y el diálogo) usan `Frontend/public/landing/hero-light.mp4` / `hero-dark.mp4` (de `Descargas/hero-video-{light,dark}.mp4`, ambos 720×576, 14.5 s, con audio) y sus portadas `hero-poster-{light,dark}.jpg`, según el tema activo (solo se carga y reproduce el del tema vigente; cambia al instante al alternar). `hero.mp4` y `hero-poster.jpg` (borrador, sin referencias) se eliminaron a petición del responsable.
- Pidió: el responsable. Sin bloqueos; pendiente de revisión y commit.

### 2026-11-15 · Docs · Prompt del video 3D de la landing y carpeta de assets
- Qué cambió: nueva carpeta `docs/video-landing/` con el prompt adaptado a Water 7 (secciones, textos y paleta reales de la landing, tono sereno, azul `#155dfc` como único acento, crédito UNICAH como autoría de los alumnos y no patrocinio) y `assets/` con copias de logos, tiles de la «7», capturas del dashboard, escudos UNICAH, fotos del equipo, texturas, fuente Geist y `marca.json`. Los PNG de logo y tiles son nuevos (generados localmente); el resto son copias de `Frontend/public/`.
- Límites: falta Instrument Serif (Google Fonts, OFL) y la pista de audio (opcional). Sin render ni prueba del video. Pide al agente que guarde el MP4 fuera del repo.
- Pidió: el responsable. Sin bloqueos; pendiente de revisión y commit.

### 2026-11-15 · Backend (+ assets en Frontend/public) · Plantillas HTML de correo (aprobación de junta y recuperación de acceso)
- Qué cambió: los dos correos pasan de texto plano a **multipart** (texto + HTML 4.01 Transitional con tablas y estilos en línea). Diseño SaaS minimalista con los elementos del login: logo (PNG negro/blanco, intercambio por `prefers-color-scheme`), cuadrícula inclinada y desvanecida como fondo de la cabecera, divisores horizontales (celdas de 1 px), **bandas gruesas de rayado diagonal** como la de filtros de la app (`rayado.png`, tras la cabecera y antes del pie), divisores verticales (ficha etiqueta | valor), logo de 40 px, «Water Seven» de 22 px y título de 32 px; pie con derechos de autor «© AAAA Propiedad de los alumnos de Seminario de Software III Parcial de la UNICAH, Campus DES» junto al escudo UNICAH (reutiliza `/landing/unicah-{negro,blanco}.png`, como propiedad intelectual de los alumnos y no como patrocinio), botón primario y pie con el enlace de respaldo. Tono unificado a **tuteo neutro** (antes la recuperación usaba voseo). Asuntos, enlaces y textos clave no cambian; los valores dinámicos se escapan.
- Archivos: `Backend/src/modules/correo/plantillas.ts` (nuevo), `Backend/src/security/runtime.ts`, `Backend/src/modules/registro/registro.service.ts`, `Backend/test/correo-plantillas.test.ts` (nuevo), `Frontend/public/email/{logo-negro,logo-blanco,cuadricula,rayado}.png` (nuevos, generados localmente con el Chromium de Playwright; las imágenes se cargan desde `<AUTH_FRONTEND_URL>/email/`).
- Decisiones del responsable: imágenes alojadas en water-7.site; tuteo neutro; assets preparados por la IA (se tocó `Frontend/public/email/` fuera del carril por indicación expresa, §1.1).
- Verificación: `tsc --noEmit` limpio; `correo-plantillas` y `registro-juntas` en verde (23 pasadas, 1 omitida); vista previa en Chromium en claro, oscuro y 390 px. **No** probado en Gmail/Outlook reales ni con SMTP real: queda para T24.
- Límites: Gmail ignora `prefers-color-scheme` (en su modo oscuro automático el logo negro puede perder contraste); Outlook de escritorio ignora la imagen de fondo de la cabecera (se ve limpio sin cuadrícula). Las imágenes solo cargan si el despliegue incluye `Frontend/public/email/` y el cliente permite imágenes externas.
- Bloqueos: ninguno. Pendiente del usuario: revisar y hacer commit.

### 2026-11-15 · Docs (Backend) · Solicitud única al DBA
- Qué cambió: nueva `docs/solicitudes/dba/2026-11-15T13-06-45-solicitud-unica-dba.md` que consolida todo lo abierto al DBA, revisado contra el esquema de `development` (34/43/18) y el código de `develop`. Lo que de verdad falta, por prioridad: (1) pagos rechazados que siguen descontando deuda; (2) una sola regla de morosidad con `fn_hoy()`; (3) cinco puntos de `vw_resumen_trimestral`; (4) tabla de talonarios y su reposición; (5) tablas de invitaciones; (6) espacio para la foto de perfil (dentro del alcance; Backend recomienda tabla aparte); (7) idempotencia de cobros con parámetro en `fn_registrar_pago`; (8) tres permisos `reclamos.*` (catálogo de 29 a 32), que bloquean el módulo de reclamos. Ocho preguntas de Frontend quedaron resueltas en Backend y no piden SQL; registro de juntas, RBAC y carga 018 ya estaban atendidos; asistencias, multas por asamblea e infracciones quedan fuera de alcance.
- Solicitudes marcadas: la consolidada del 13-nov como atendida (ya aplicada) y cuatro como reemplazadas por la nueva; `INDICE.md` regenerado con su mapa de nombres.
- Por qué / quién lo pidió: usuario; una sola solicitud al DBA con lo que de verdad se necesita.
- Verificación: tablas, funciones e índices consultados en `Backend/src/db/generated-development/`, rutas y permisos en `Backend/src/modules/` de `develop`; se confirmó que las categorías financieras globales solo las modifica el superadmin (`rootOnly`). Solo documentación.
- Bloqueos / solicitudes abiertas: respuesta del DBA a la solicitud única.

### 2026-11-15 · Backend · Integración de las 6 ramas del Sprint 3 en `chore/integrar-sprint3-backend`
- Qué cambió: se fusionaron sobre `develop` las ramas de solicitudes, suspensiones y reconexiones, finanzas (Astrid), mantenimientos e interrupciones, indicadores del dashboard e informes trimestrales (Masato), con un commit de merge por rama. Conflictos mecánicos (`operacion.route.ts`, `SPEC.md`, `BITACORA.md`) resueltos conservando todo. **Finanzas:** Astrid y Masato implementaron los mismos endpoints (`saldos-bancarios`, conciliación, `informes/resumen-trimestral`); se conservó el módulo de Astrid y no se registró el de Masato. Se retiraron de la integración su repositorio y servicio de saldos, su repositorio de informes y sus pruebas unitarias; su prueba de integración se conservó como `finanzas-saldos-informes.test.ts` y se usó como suite de contrato contra el módulo de Astrid (montos enviados con dos decimales, como hace Frontend).
- Correcciones al módulo de Astrid detectadas por esa suite: trimestre abierto con `saldoRegistrado` y `diferencia` en `null` (contrato de Frontend), rango `desde`/`hasta` invertido en saldos → 400 y `fechaCorte` futura en conciliación → 400. SPEC §B36. SPEC: `I.finanzas` reescrito según el módulo integrado, V16 e `I.operacion.permisos` sin exclusiones de Servicio ni Finanzas, V58 a V61 agregadas por las ramas.
- Correcciones posteriores en la misma rama (SPEC §B37): máscara de DNI de morosos igual a la de abonados y usuarios (`0801-••••-•••••`), `finDeMesAnterior` de finanzas calculado con la fecha civil de Honduras (antes usaba la zona del servidor y fallaba unas horas al mes; prueba `finanzas-fechas.test.ts`) y `I.operacion.permisos` con 29 permisos en vez de 26.
- Por qué / quién lo pidió: usuario (coordinador de Backend), para probar la unión de los 6 PR antes de llevarlos a `develop` y evitar conflictos.
- Archivos: Backend/src/modules/{finanzas,servicio,cobros,dashboard,operacion}, Backend/test/{finanzas-*,servicio-*,cobros-*,dashboard-*}, SPEC.md, docs/BITACORA.md, docs/solicitudes.
- Verificación: `npm run typecheck`; suite completa de Backend (`--maxWorkers=2`): 409 aprobadas y 8 omitidas, 51 archivos; los 11 tests de contrato de Masato y los 39 de Astrid pasan juntos. Sin E2E ni QA de las pantallas nuevas.
- Límites: V58, V59, V60 y V61 y los cambios a V16 vienen de las ramas y están pendientes de confirmación del responsable (RULES §1.2). `hoyHonduras()` usa la zona `America/Tegucigalpa` (equivalente a `fn_hoy()`). El módulo de finanzas no tenía entrada en SPEC ni en bitácora de su autora. La solicitud al DBA de morosidad y vistas no bloquea: pide confirmar reglas, no tablas nuevas.
- Bloqueos / solicitudes abiertas: confirmar V58 a V61; avisar a Masato y Astrid de la duplicación para cerrar o rehacer el PR de `informes-trimestrales`.

### 2026-11-13 · Frontend · Fusión de develop en la rama de rediseño (conflictos resueltos aceptando ambos lados)
- Qué cambió: se resolvieron 7 conflictos al traer develop. `app-sidebar.tsx`: submenú de Catálogos (rediseño) + ítem «Solicitudes de registro» (develop). `landing/navbar.tsx`: enlaces con `Link`, «Acerca de» y menú en `xl` (develop) con el logo oficial y el enlace «Equipo». `signup.tsx`: fondo y foto del rediseño con el formulario nuevo de solicitud de junta (columna `max-w-lg`). `roles-permisos.tsx`: rediseño con la lógica de develop (el administrador de la junta gestiona roles, «Nuevo rol» exige `roles.crear`, el drawer se cierra al cambiar de junta). `conexion.tsx`: versión de develop (API real); mi formato de hora vivía en datos demo ya retirados. `BITACORA.md` e `INDICE.md`: unión de ambas partes, con el recuento recalculado (11 pendientes, 4 atendidas, 1 rechazada).
- Archivos: los 7 anteriores.
- Verificación: `tsc -b` sin errores; `oxlint` sin errores (solo advertencias); revisión visual de landing y registro. Sin pruebas E2E ni de Backend.
- Bloqueos / solicitudes abiertas: `abonados.tsx`, `abonado-drawers.tsx` y `pago-drawer.tsx` (de develop) siguen usando `sonner`, que no tiene `Toaster` montado (los avisos no se verían): migrarlos a `avisar`. Solicitud pendiente de Backend a Frontend: `frontend/2026-11-13T16-20-00-observaciones-diseno-y-landing.md`.

### 2026-11-14 · Backend · Morosos e historial de suspensiones (sobre el módulo de operación)
- Qué cambió: dos lecturas bajo `/juntas/:juntaId` con permiso `cobros.ver`: `GET /morosos` (sobre `vw_reporte_morosos`, `{items,total,resumen}` paginado, `resumen` de toda la junta sin filtros, DNI enmascarado en el servidor dejando los 4 últimos dígitos, filtro por sector de la junta con 404 si es ajeno, `q` por código o nombre y DNI solo exacto) y `GET /suspensiones` (historial paginado con `conexionId` y `abiertas`). Se registran con `createGuardedRoute` dentro de `registerOperacion`; la rama ya no trae helper propio de rutas, ni rutas de suspensión/reconexión (quedan las de `operacion/conexiones`), ni cambios de permisos (los da `knownPermissions` de `main`).
- Por qué / quién lo pidió: usuario (Backend). Contrato de Frontend `docs/solicitudes/backend/2026-11-12T05-53-31-contratos-cobros.md` (sección Morosos y suspensiones). Al integrar `main` se detectó que `main` ya publicaba `POST …/suspension` y `…/reconexion`; con ambas versiones el servidor no arrancaba (`FST_ERR_DUPLICATED_ROUTE`), por eso la rama se redujo a lo que `main` no tenía (pendiente de «Fase 2» en su bitácora).
- SPEC: `I.cobros` reescrito para las dos lecturas, `I.operacion.cargos` remite morosos y suspensiones a `I.cobros`, y se agrega V58 (listas de cobros, resumen de morosos y DNI). Las V34/V35 propias de la versión anterior de la rama se retiran: la V36 de `main` cubre suspensión y reconexión. Propuesto y confirmado por el usuario según RULES §1.2.
- Archivos: Backend/src/modules/cobros/{cobros.routes,cobros.schema,morosos.repository,suspensiones.repository}.ts; Backend/src/modules/operacion/operacion.route.ts (registra `cobrosRoutes`); Backend/test/{cobros-fixture,cobros-schema.test,cobros-suspensiones-integration.test}.ts; SPEC.md.
- Verificación: `npm test` 317 aprobadas y 8 omitidas (requieren PostgreSQL real); `npm run typecheck` y `npm run build` correctos. Pruebas de aislamiento entre juntas, 401/403, entrada inválida, OpenAPI (una sola ruta de suspensión) y DNI no deducible por prefijo. Solo PGlite local; nada contra Neon. CI de GitHub pendiente.
- Reglas de la versión anterior de la rama que no están en `main`: «la suspensión forzada exige motivo» y el 409 con meses adeudados frente al umbral («Debe N mes(es); la junta suspende desde M»). Se proponen a la coordinación de Backend para las rutas de `operacion/conexiones`; no se aplican en esta rama.
- Bloqueos / solicitudes abiertas: la máscara de DNI de morosos (4 últimos) difiere de la de abonados en `main` (`0801-••••-•••••`, 4 primeros); hay que unificarla con la coordinación de Backend y Frontend. La regla oficial de «candidata a suspensión» (total frente a consecutivos) y el uso mixto de `fn_hoy()`/`CURRENT_DATE` siguen pendientes de consulta al DBA.

### 2026-11-14 · Backend · Mantenimientos, interrupciones y fotos de incidencias
- Qué cambió: módulo `Backend/src/modules/servicio/` con 9 rutas bajo `/juntas/:juntaId`. Interrupciones: `GET` (filtros por sector, calle, programada, abierta/cerrada, fecha civil del inicio y texto; resumen de abiertas en curso, programadas y sin notificar), `POST` y `PATCH` (la calle se valida por calle → sector de la junta; fin posterior al inicio; sin aviso el medio queda `null`; una interrupción cerrada solo admite corregir motivo, notificación y fin, nunca se reabre). Mantenimientos: lista con resumen por estado y `costoTotal` sin cancelados, detalle, `POST` (nace pendiente) y `PATCH` con flujo pendiente → en proceso → resuelto o cancelado (finales; al resolver, fecha de hoy por defecto). Foto: `PUT`/`GET …/mantenimientos/:id/foto` como binario `image/jpeg|png|webp` de hasta 2 MB, tipo comprobado por la firma del archivo, sin dependencias nuevas; nunca va en el JSON ni en la bitácora. Todo cambio se audita en la misma transacción. Permisos `servicio.ver` y `servicio.editar`, ya existentes. Instantes en hora de la junta (`-06:00`) con microsegundos, como en pagos.
- Por qué / quién lo pidió: usuario (Backend), sprint en curso. Contrato de Frontend `docs/solicitudes/backend/2026-11-12T05-53-34-contratos-servicio.md` (v1 y Anexo v1.1).
- SPEC: se agrega `I.servicio` y V60; V16 e `I.operacion.permisos` dejan de excluir Servicio. Propuesto y confirmado por el usuario según RULES §1.2.
- Archivos: Backend/src/modules/servicio/{servicio.schema,servicio.sql,servicio.routes,foto,foto.routes,interrupciones.service,interrupciones.repository,mantenimientos.service,mantenimientos.repository}.ts; Backend/src/modules/operacion/operacion.route.ts (registra las rutas); Backend/test/{servicio-fixture,servicio-schema.test,servicio-service.test,servicio-integration.test}.ts; SPEC.md.
- Verificación: `npm test` 343 aprobadas y 8 omitidas (requieren PostgreSQL real), 36 nuevas: esquemas, reglas de servicio, integración SQL/HTTP con aislamiento entre juntas, resúmenes sin filtros, `q` literal, cruce de día UTC, rollback si falla la auditoría, foto (415, 413, firma falsa, reemplazo, bytes exactos y cabeceras), negativas y OpenAPI. `npm run typecheck` y `npm run build` correctos. La revisión independiente encontró 4 puntos importantes; 3 se corrigieron con prueba de regresión (PATCH con `fechaResolucion: null`, sector desactivado que impedía cerrar, fracciones de segundo) y para el cuarto se aceptan en el `POST` los campos `estado: pendiente` y `fechaResolucion: null` que envía el formulario de Frontend. Solo PGlite local; nada contra Neon. CI de GitHub pendiente.
- Bloqueos / solicitudes abiertas: avisar a Frontend que el `POST` de mantenimiento descarta `estado` y `fechaResolucion` (solo admite sus valores iniciales). La línea de V16 también la cambia la rama de informes trimestrales: el segundo PR en entrar resuelve el conflicto («Finanzas limitado a I.finanzas; Servicio limitado a I.servicio»). Pendientes menores: sufijo `-06:00` fijo (desfase de una hora en fechas de 2006, cuando hubo horario de verano), la foto revisa tipo y tamaño antes que el token, documentación OpenAPI de la foto incompleta.

### 2026-11-14 · Backend · Indicadores del dashboard
- Qué cambió: `GET /juntas/:juntaId/dashboard?mes=AAAA-MM` (permiso `cobros.ver`) en `Backend/src/modules/dashboard/`, registrado con `createGuardedRoute` en `registerOperacion`. Devuelve lo que muestra la pantalla de inicio: tarjetas (abonados activos, conexiones morosas, conexiones que deben suspenderse y deuda en mensualidades), pagos recibidos por día del mes (registrados y no rechazados en la verificación) y los 10 morosos con más deuda en mensualidades, con su marca (`debe_suspenderse`, `ya_suspendida`). La morosidad sale de `vw_reporte_morosos`, limitada a conexiones activas o suspendidas con mensualidades vencidas. Mes por defecto el de `fn_hoy()`; mes futuro o inválido → 400. Dinero como texto con 2 decimales calculado en SQL. Solo lectura, sin auditoría.
- Por qué / quién lo pidió: usuario (Backend), sprint en curso. No había contrato de Frontend: la pantalla `Frontend/src/pages/dashboard.tsx` usa datos fijos (observación M-05 y punto 14 de `docs/solicitudes/frontend/2026-11-13T16-20-00-observaciones-diseno-y-landing.md`); el contrato se diseñó a partir de esa pantalla, consultada solo en lectura.
- SPEC: se agrega `I.dashboard` y V61. Propuesto y confirmado por el usuario según RULES §1.2.
- Archivos: Backend/src/modules/dashboard/{dashboard.schema,dashboard.repository,dashboard.routes}.ts; Backend/src/modules/operacion/operacion.route.ts (registra la ruta); Backend/test/{dashboard-schema.test,dashboard-integration.test}.ts; SPEC.md.
- Verificación: `npm test` 313 aprobadas y 8 omitidas (requieren PostgreSQL real), 6 nuevas con cifras exactas (conexión cancelada y pagos anulados, rechazados o de otro mes que no cuentan; pendientes y verificados que sí; abonado inactivo con deuda; top 10 con desempate por código; mes por defecto, futuro e inválido; aislamiento entre juntas; 401/403; OpenAPI). `npm run typecheck` y `npm run build` correctos. La revisión independiente no encontró hallazgos críticos; se reforzaron las pruebas (comprobado rompiendo el código a propósito) y se corrigió la documentación. Solo PGlite local; nada contra Neon. CI de GitHub pendiente.
- Bloqueos / solicitudes abiertas: Frontend debe conectar la pantalla con el contrato nuevo (canalizado por la coordinación de Backend): el mes solo afecta al gráfico, el gráfico incluye pagos pendientes de verificar y los roles sin `cobros.ver` reciben 403. Consulta al DBA: `vw_reporte_morosos` sigue descontando de la deuda los pagos rechazados en la verificación.

### 2026-11-14 · Backend · Informes trimestrales, saldos de corte y conciliación
- Qué cambió: módulo `Backend/src/modules/finanzas/` con 4 rutas bajo `/juntas/:juntaId`, registradas con `createGuardedRoute` en `registerOperacion`: `GET /informes/resumen-trimestral?anio` (sobre `vw_resumen_trimestral`; el trimestre aún no cerrado devuelve saldo registrado y diferencia en `null`), `GET /saldos-bancarios?cuentaId&desde&hasta`, `POST /saldos-bancarios` (201, uno por cuenta y fecha, fecha no futura, cuenta activa de la junta; auditado como `REGISTRAR_SALDO_CORTE` en la misma transacción, sin el monto) y `GET /saldos-bancarios/conciliacion?fechaCorte` (por cuenta activa: saldo calculado desde el saldo inicial y los movimientos registrados hasta la fecha, frente al saldo de corte de esa fecha exacta; por defecto, último día del mes anterior). Permisos `finanzas.ver` y `finanzas.editar`, ya existentes. Dinero como texto con 2 decimales calculado en SQL.
- Por qué / quién lo pidió: usuario (Backend), sprint en curso. Contrato de Frontend `docs/solicitudes/backend/2026-11-12T05-53-32-contratos-finanzas.md` (saldos de corte e informe trimestral) y convenciones `2026-11-12T05-53-30`.
- SPEC: se agrega `I.finanzas` y V59; V16 e `I.operacion.permisos` dejan de excluir Finanzas (Servicio sigue fuera). Propuesto y confirmado por el usuario según RULES §1.2.
- Archivos: Backend/src/modules/finanzas/{finanzas.schema,finanzas.routes,informes.repository,saldos.repository,saldos.service}.ts; Backend/src/modules/operacion/operacion.route.ts (registra `finanzasRoutes`); Backend/test/{finanzas-fixture,finanzas-schema.test,saldos-service.test,finanzas-integration.test}.ts; SPEC.md.
- Verificación: `npm test` 329 aprobadas y 8 omitidas (requieren PostgreSQL real), 22 nuevas: esquemas, servicio, integración SQL/HTTP con aislamiento entre juntas, 401/403, entradas inválidas, duplicado, fecha futura, cuenta inactiva o ajena, rollback si falla la auditoría y OpenAPI. `npm run typecheck` y `npm run build` correctos. Revisión independiente de la rama sin hallazgos críticos. Solo PGlite local; nada contra Neon. CI de GitHub pendiente.
- Bloqueos / solicitudes abiertas: consulta al DBA sobre `vw_resumen_trimestral` (omite trimestres sin movimientos; diferencia engañosa si no todas las cuentas tienen saldo de corte; usa el último saldo de corte del trimestre o anterior, a diferencia de la conciliación exacta; cifras que no cuadran si falta el mapeo `mensualidad`), canalizada por la coordinación de Backend. La lista de saldos no está paginada (el contrato pide arreglo plano).

### 2026-11-14 · Docs/CI · E2E dividido en tres fragmentos paralelos
- Qué cambió: el job `E2E` del CI pasó de un solo runner a tres fragmentos (`E2E fragmento n/3`, `playwright test --shard=n/3`, 20 min cada uno) más un agregador `E2E` que conserva el nombre exigido por `.github/rulesets/main.json`. Artifacts de diagnóstico por fragmento (`playwright-failure-<n>`). La prueba «landing y página pública recorren enlaces» de `acerca.spec.ts` usa `test.slow()`. Los disparadores (`push`, `pull_request`, `workflow_dispatch`) no cambian.
- Por qué / quién lo pidió: usuario (autorizó el cambio al pipeline, RULES §2.2). El E2E de `main` se canceló por el límite de 15 min en la prueba 65 de 80 (14 min 22 s de pruebas) y la prueba de «Acerca de» excedió 45 s en el runner.
- Archivos: .github/workflows/ci.yml, Frontend/e2e/acerca.spec.ts, docs/GUIA_TECNICA.md.
- Verificación: los tres fragmentos corridos en local con `CI=true`, cada uno con base nueva: 34, 20 y 26 pruebas aprobadas (3,1, 2,4 y 2,0 min), 80 en total y sin dependencias entre archivos. Falta comprobar el CI remoto; los tiempos en el runner son una estimación (6–9 min el más lento).
- Límites: el reparto es por archivo (34/20/26) y queda desigual; si el fragmento 1 domina, se puede rebalancear. Sube el consumo total de minutos de Actions (tres runners instalan dependencias y Chromium). La causa real del timeout de «Acerca de» en el runner no se confirmó; `test.slow()` es una mitigación.
- Segunda revisión (tras el primer CI de la rama, fragmento 3/3 con 1 fallo): la prueba «registro y revisión con teclado y ocho vistas» tarda 5 s en local y llegó a 120 s en el runner, o sea un **cuelgue** y no lentitud: la fase `afterEach` (`app.close()`) esperaba conexiones keep-alive abiertas. Cambios: cierre forzado de sockets (`app.server.closeAllConnections()`), la prueba partida en dos (público / revisión del superadmin), `timeout` global de 60 s, `test.slow()` en la prueba de calendario (17 s local, la más larga) y en la de «Acerca de». Medición local de las 81 pruebas: 6,5 min, la más lenta 17,4 s. SPEC §B34.
- Tercer hallazgo (CI del último commit, fragmento 3/3, 26 de 27): `security.spec.ts` «administra roles, estado y datos de cuentas de una junta» se agotaba en un bucle que pulsaba «Siguiente» deshabilitado, porque comprobar que «Cargando usuarios…» no estuviera pasa antes de que empiece la carga (misma carrera que B8). Se sustituyó por el helper `mostrarFilaDeCuenta` (espera fila visible o «Siguiente» habilitado); la suite `security` pasa 3 veces seguidas en local (33 de 33). SPEC §B35.
- Límites: el cuelgue no se reprodujo en local; la corrección es defensiva y se confirma en el siguiente CI. Las pruebas de «Acerca de» tardan ~6 veces más en el runner por el render WebGL sin GPU, así que el tiempo local no las predice.
- Bloqueos / solicitudes abiertas: confirmar en el CI de la rama `fix/arreglos-despliegue` (CI verde no equivale a QA aprobado).

### 2026-11-14 · Frontend · Icono del navegador y banner de vista previa (metadatos de la landing)
- Qué cambió: `index.html` con `lang="es"`, descripción, etiquetas Open Graph y Twitter (`summary_large_image`) con URL absolutas de `https://water-7.site`, y enlaces a iconos de respaldo. Nuevos recursos en `Frontend/public`: `og-banner.png` (1200×630, logo, nombre y «Sistema de gestión para juntas de agua»), `apple-touch-icon.png` (180×180) y `favicon-32.png`. El `favicon.svg` con el logo ya existía (commit 39af4ea) y se conserva.
- Por qué / quién lo pidió: usuario; en producción la pestaña mostraba el icono de Vite y no había vista previa al compartir el enlace. Producción lo mostrará al desplegar `main`.
- Archivos: Frontend/index.html, Frontend/public/{og-banner,apple-touch-icon,favicon-32}.png.
- Verificación: `npm run build` correcto y los tres recursos salen en `dist`; imágenes revisadas a ojo. Sin pruebas E2E nuevas (no hay cambio de comportamiento).
- Límites: la vista previa de redes y WhatsApp se cachea; tras desplegar hay que refrescarla con sus depuradores. Las URL absolutas apuntan a producción, así que en desarrollo la vista previa no se verá. Cambio hecho desde Backend en el carril Frontend por petición del responsable; avisar a Frontend. Resuelve el pendiente `lang="es"`.

### 2026-11-14 · Infraestructura (Backend) · Espejo de develop al día, Render de producción reconfigurado y T24 en producción
- Qué cambió: espejo `deploy/develop` actualizado al merge del PR #19. Servicio `water7-api` de producción reconfigurado en Render: base `production` de Neon (`DB_TARGET=prod`, conexión agrupada y directa), `JWT_SECRET` propio, clave de Resend propia, variables de QA retiradas, `CORS_ORIGINS` y `AUTH_FRONTEND_URL` del dominio público; sin `API_PREFIX` (API y web siguen como servicios separados). Prueba de humo T24 contra `https://api.water-7.site` con una cuenta de la junta 4: **22 de 22**.
- Por qué / quién lo pidió: usuario; llevar producción al código nuevo (RBAC dinámico, registro de juntas, DNI) y validar el despliegue.
- Archivos: ninguno del repositorio (configuración en Render y espejo de git, hechos por el responsable). Script usado: Backend/scripts/smoke-qa.ts.
- Verificación: primera corrida 21/22 porque la cuenta no pertenecía a la junta indicada (403, comportamiento correcto); con la junta propia correcta, 22/22: salud, 401 sin sesión, credencial inválida, cookie `HttpOnly`/`SameSite=Lax`/`Secure`, aislamiento entre juntas, rotación y reutilización de refresh, logout inmediato, registro de juntas activo y protegido, recuperación 202. Es evidencia técnica de humo, no aceptación de QA.
- Bloqueos / solicitudes abiertas: aceptación de QA (T24, T33 a T35); confirmar la llegada del correo de recuperación; rotar la contraseña de la cuenta de pruebas compartida.

### 2026-11-14 · Docs · Informe de avance del 12 al 14 de noviembre y cierre de la solicitud de carga de permisos
- Qué cambió: nuevo informe de avance para el equipo (cronología, Backend, Frontend, E2E, DBA, infraestructura, decisiones, pendientes) con la sección 13 «Todo lo pendiente por implementar», separada entre lo que está en el Plan de Sprints y lo que no. Asambleas, asistencia por QR, justificaciones y multas se registran como decididas «no realizar». La solicitud al DBA de carga de permisos (script 018) pasó a `atendida` y se regeneró `docs/solicitudes/INDICE.md`.
- Por qué / quién lo pidió: usuario; compartir el avance con el equipo. El DBA aplicó el 018 el 2026-11-13 en development, qa y production (informe «Carga de permisos (018) e igualación de ramas»).
- Archivos: docs/analisis/backend/2026-11-14T05-30-00-informe-de-avance-12-al-14-de-noviembre.md, docs/solicitudes/dba/2026-11-13T20-00-00-carga-permisos-rbac.md, docs/solicitudes/INDICE.md.
- Verificación: índice regenerado con el script (10 pendientes, 5 atendidas, 1 rechazada); solo documentación, sin código ni pruebas.
- Bloqueos / solicitudes abiertas: PR de `develop` a `main` a la espera del CI; paso a producción y aceptación de QA pendientes.

### 2026-11-14 · Frontend (QA) · Pruebas E2E ajustadas al rediseño y dos funciones restauradas
- Qué cambió: tras fusionar el rediseño de Frontend (PR #17: menú con grupos, catálogos por ruta, calendario en cuadrícula, avisos con `sileo`, hora en formato 12 h) se ajustaron las pruebas E2E de catálogos, juntas, calendario, usuarios, roles, historial, registro y avisos; nuevo asistente `aviso()` y `irA()` en `Frontend/e2e/fixtures.ts`. Se restauraron dos funciones que el rediseño había dejado inaccesibles: el botón «Nuevo usuario» de la página de usuarios y la vista «Todas las cuentas» del superadmin (ruta `/usuarios/cuentas` y entrada de menú).
- Por qué / quién lo pidió: coordinación Backend, para que el PR de `develop` a `main` pase el CI. Cambios de producto mínimos y solo para recuperar funciones existentes (V5, V15, V24); se avisa a quien hizo el rediseño.
- Archivos: Frontend/e2e/{abonados-conexiones,acerca,calendario,fixtures,operaciones,roles-permisos,security}.spec.ts|ts; Frontend/src/{App.tsx,components/app-sidebar.tsx,pages/usuarios.tsx}.
- Verificación: lint y build correctos; suite E2E completa con CI=true: 80 aprobadas (9,8 min).
- Bloqueos / solicitudes abiertas: CI remoto y QA pendientes; las «Invitaciones» siguen solo en desarrollo hasta que Backend publique su API.

### 2026-11-13 - Backend y Frontend - E6 identidad obligatoria de Abonados y cierre de revision
- Pedido: responsable mediante seccion E6 incorporada al plan vigente, ejecutada despues de E5. DNI de 13 digitos y correo obligatorios al alta; PATCH conserva al omitir y rechaza nulos/vacios. Correo normalizado, conflicto seguro por junta y respuesta DNI enmascarada. El fixture reproduce NOT NULL de la referencia existente sin regenerarla. Formulario, datos sinteticos unicos y E2E de Abonados/Conexiones/Cobros/Tarifa adaptados; demo incluye correo.
- Verificacion: rojo de alta sin DNI (201 en vez de 400), verde para faltantes/formato/nulos/duplicados/normalizacion/aislamiento/mascara y NOT NULL. Backend 307 aprobadas, 8 omisiones previstas, 50,71 s; tipos/build Backend y lint/build Frontend correctos; tipos estrictos E2E correctos. Campana enfocada 38/39 identifica fallo real de edicion; corregido, enfocados finales 4/4 en 32,3 s. Edicion de telefono/correo sin enviar DNI preserva valor original en BD. Suite completa final ampliada pendiente de registrar.
- Revision independiente E1-E5: dos P1 reproducidos y corregidos: creacion/asignacion de roles existentes mas poderosos (201 antes, 403 despues) y reinicio/cambio de correo de cuentas superiores (200 antes, 403 despues). Guardia compartida acota permisos e identidad administrativa, incluye roles inactivos y conserva edicion equivalente; 306 Backend verdes antes de E6. Revision adicional E6: P2 de envio con esquema de alta al editar, reproducido por dialogo que no cerraba; se usa esquema parcial correcto y se prueba PATCH sin DNI.
- Desviaciones: E6 se agrego al plan durante la ejecucion; aplicado segun instruccion de continuar con defaults. La API previa entregaba DNI de abonados completo, pese al supuesto del plan; ahora se oculta y el formulario permite correccion opcional. Contratos Backend de otros modulos no declaran estos campos opcionales, por lo que no se editaron. Sin cambios a referencia, SPEC/RULES, dependencias ni servicios. CI remoto y QA pendientes.


### 2026-11-13 - Backend y Frontend - E5 pendientes con filtros e indicadores SQL
- Pedido: responsable, quinta entrega secuencial. GET pagos/por-verificar agrega q, desde, hasta, metodo, limit <=100, offset y resumen monetario textual calculado con numeric antes de paginar, preservando items/total. Pantalla consulta una pagina por respuesta y usa filtros, fechas y paginacion del servidor; descarta estado al cambiar de identidad/junta. Contrato y pruebas actualizados.
- Verificacion: regresion roja 400 al combinar filtros, verde de filtros/paginacion/resumen/aislamiento/negativos. Tipos y Backend 304 aprobadas, 8 omisiones previstas en 52,93 s. Lint/build Frontend correctos con advertencias previas; E2E CI 2/2 en 21,1 s prueba 12 pagos, limite 8, pagina siguiente, filtro combinado y totales completos sin descarga de todas las paginas.
- Desviaciones: resumen incluye subtotales de depositos y transferencias para conservar los tres indicadores existentes, todos calculados en SQL. Fixture heredado Frontend/src/lib/demo/consultas.ts agrega el resumen exigido por el tipo; esta pantalla sigue usando exclusivamente la API. StrictMode genera una peticion abortada en desarrollo; E2E verifica respuestas completadas y ausencia de offsets adicionales automaticos. CI remoto y QA pendientes.


### 2026-11-13 - Frontend y Backend - E4 registro publico y revision de solicitudes
- Pedido: responsable, cuarta entrega secuencial. Registro publico con cuatro campos obligatorios y opcionales del contrato, sin DNI ni credenciales, validacion Zod, exito generico y conservacion ante error. Superadmin revisa lista global paginada con filtros, detalle y confirmacion; aprobacion pide DNI de 13 digitos; rechazo exige motivo. Correo fallido muestra aviso de reinicio administrativo sin volver a aprobar. Menu exclusivo de superadmin cuando disponible; apagado muestra estado no disponible y enlace a login.
- Verificacion: regresion roja/verde de disponibilidad; tipos correctos y Backend 303 aprobadas/8 omisiones en 62,02 s. Lint/build Frontend correctos con advertencias previas. E2E CI 6/6 en 42,8 s: API aislada con PGlite y correo simulado; cuenta creada, permisos y cambio inicial reales, rechazo, duplicados, 429, no superadmin, apagado, datos conservados, teclado y 16 capturas revisadas de formulario/detalle a cuatro anchos y dos temas.
- Desviacion: endpoint aditivo GET /registro-juntas/disponibilidad devuelve solo disponible:true con modulo activo, 404 apagado; necesario para formulario y menu sin consultar datos personales. Contrato actualizado. E2E anterior de Acerca adapta solo expectativa del enlace registro; las preferencias de movimiento reducido siguen intactas. Sin cambios a configuracion CI/demo ni interruptores de entornos. CI remoto y QA pendientes.


### 2026-11-13 - Frontend - E3 matriz de roles y DNI de usuarios
- Pedido: responsable, tercera entrega secuencial. Matriz agrupada por modulo desde catalogo real, alta/edicion/estado y permisos por API; roles propios/superadmin solo lectura, permisos no poseidos no se otorgan, aviso de reinicio de sesion, preservacion ante 409 y sin doble envio. Cambio de junta descarta el editor. Alta de usuarios pide DNI de 13 digitos; edicion permite correccion sin sustituirlo por el valor enmascarado; E2E usa DNI sinteticos unicos.
- Verificacion: tipos y Backend 302 aprobadas/8 omisiones previstas en 51,87 s; lint/build Frontend correctos con advertencias previas. CI E2E enfocadas 5/5 en 30,9 s, incluido usuario con solo abonados.ver, error/reintento real de matriz, rechazo de escalada por API, proteccion del rol propio, teclado y cambio de junta. Ocho capturas revisadas a 375/768/1024/1440 px, claro/oscuro, sin desbordamiento.
- Desviaciones: el API separa datos, permisos y estado del rol; si falla despues de crear se conserva el ID y el formulario para reintentar sin duplicar el rol. Se ajusta selector E2E al encabezado existente Abonados y conexiones; no hay cambio de producto para ese fallo. CI remoto y QA pendientes.


### 2026-11-13 - Backend - E2 RBAC dinamico y gestion de roles
- Pedido: responsable, segunda entrega del plan aprobado. Guardia consulta permisos efectivos en BD; proyeccion de sesion comparte resolver y snapshot limitado a la transaccion de cada peticion. Sin mapa estatico ni interruptor.
- Roles: crear/editar/estado y PUT de permisos con identidad superadmin/admin_jN, proteccion de roles propios y superadmin, minimo administrativo, prohibicion de otorgar permisos no poseidos, auditoria atomica con diferencias e idempotencia. Altas administrativas de junta tambien usan plantilla DBA. Catalogo real y arranque fallido si vacio o distinto de los 29 codigos.
- Verificacion: tipos correctos, Backend 302 aprobadas y 8 omisiones previstas en 54,25 s; lint/build Frontend correctos con advertencias anteriores; E2E CI 2/2 en 18,7 s. Ocho regresiones nuevas verdes, incluyendo rollback, sesiones, union y dos PUT concurrentes. PGlite serializa conexiones: no se presenta como prueba de bloqueo real entre conexiones PostgreSQL; ese modo local sigue disponible y no se ejecuto.
- Desviaciones: pruebas antiguas de prohibicion de alta de roles por admin actualizadas a la autorizacion expresa V54 y conservan negativo de otra junta; comparacion del catalogo independiente del orden SQL. CI remoto/QA y carga externa 018 pendientes.


### 2026-11-13 · Backend · E1 referencia DBA, registro con DNI y purga de IP
- Pedido: responsable, plan secuencial RBAC/registro aprobado y decision adicional del DNI; implementacion local sin servicios externos ni commits.
- Cambios: fixture completa tablas/columnas desde metadatos introspectados sin regenerar ni modificar la referencia; verificacion exacta 34 tablas, 43 rutinas, 18 triggers. Registro usa sp_crear_roles_junta en la transaccion, exige DNI del administrador al aprobar y conserva 409 seguro/rollback. Alta y correccion administrativa validan DNI; respuestas enmascaradas. Semillas sinteticas unicas. Contrato Frontend actualizado; formulario de usuarios corresponde a E3.
- Purga: funcion DBA al arrancar y diariamente, sin solapamiento y apagado ordenado, retencion configurable PURGE_IP_DAYS=30; script manual y guia. Catalogo unico de 29 permisos comparado exactamente con el SQL de la solicitud inmutable del DBA.
- Verificacion: tipos Backend correctos; suite 295 aprobadas y 8 omisiones previstas en 49,06 s; lint/build Frontend correctos con advertencias previas; E2E CI de sesion 1/1 en 13,7 s. Registro/seguridad focal 50 aprobadas, 1 omision antes de ampliar regresiones.
- Desviaciones: DDL generado conserva 31 tablas y omite usuarios.dni aunque schema.ts contiene 34 y DNI; se reconstruye solo la base desechable desde esos metadatos y el catalogo de indices, sin tocar referencia. Skills de raiz ausentes; se usa Frontend/.agents/skills. Confirmacion del DNI por DBA pendiente ya documentada en su solicitud; no bloquea ejecucion. CI remoto y QA pendientes.


### 2026-11-13 · Docs · Cambio de reglas: RBAC dinámico (SPEC §C, V5, V23, V39, T33, V54–V57; RULES §6.3)
- Qué cambió: los permisos de cada rol pasan a leerse de las tablas `permisos` y `roles_permisos` (catálogo de códigos fijo; asignación editable por el superadmin y, en su junta, por el administrador, sin escalada ni tocar su propio rol de administrador). Nuevas invariantes V54–V57 y T33 pasa de «sin implementación autorizada» a «implementación autorizada; cada entorno se despliega después de que el DBA cargue los permisos (script 018)». Sin interruptor: el servicio se niega a arrancar si el catálogo de permisos está vacío.
- Por qué / quién lo pidió: decisión y confirmación del responsable del proyecto el 2026-11-13 (RULES §1.2), tras explicar alcance, riesgos y beneficio; el DBA ya aplicó la estructura en development.
- Archivos: SPEC.md, RULES.md.
- Verificación: solo documentos; sin código ni pruebas en esta entrada.
- Bloqueos / solicitudes abiertas: carga de permisos por el DBA (script 018) y plan de implementación en Backend y Frontend pendientes de ejecución.

### 2026-11-13 · Backend y Frontend · S3 conexiones por abonado
- Qué cambió: lista de abonados agrega conexiones, entero de conexiones no canceladas, mediante subconsulta en el SELECT existente. El padrón muestra el conteo y conserva Ver conexiones; detalle y escrituras mantienen sus contratos previos.
- Por qué / quién lo pidió: responsable, S3 del plan secuencial aprobado.
- Verificación: dos pruebas rojas por campo ausente, verde 9/9. Conteos 0/3/1 entre dos juntas, canceladas excluidas, detalle coherente, filtros/páginas y permisos; spy de repositorio verifica dos consultas para una y varias filas. Suite Backend 290 aprobadas, 8 omisiones, 43,57 s; tipos y build Backend correctos. Lint/build Frontend correctos, E2E padrón CI 1/1 en 22,1 s y revisión final 2/2 en 25,1 s; tipos estrictos E2E correctos.
- Revisión final: se corrigió fecha civil aplicada al timestamp del historial S2. Aserción roja observó fecha mal formada y verde valida fecha/hora local reutilizando fechaHora. Revisión estática independiente sin hallazgos pendientes. Suite completa Frontend CI 71/71 en 295,363 s. Reporte único docs/analisis/backend/2026-11-13T17-51-46-reporte-mejoras-secuenciales.md con desviaciones, propuestas de SPEC y commits sugeridos. CI remoto y QA pendientes.

### 2026-11-13 · Backend y Frontend · S2 historial de conexión
- Qué cambió: bitácora local/global acepta registroId validado y parametrizado, combinable con tabla. Historial de conexión consulta tabla conexiones y su registro_id, muestra fecha/acción/usuario, pagina en servidor y ofrece carga, vacío y error/reintento; verifica bitacora.ver antes de consultar.
- Por qué / quién lo pidió: responsable, S2 del plan aprobado. Se confirmó el ID en las rutas de auditoría y en las funciones DBA de suspensión/reconexión.
- Verificación: rojo 400 por parámetro desconocido; verde con filtros, paginación, aislamiento, permisos, ID inválido y cuenta inactiva. Suite Backend 289 aprobadas y 8 omisiones en 43,55 s, tipos correctos; lint/build correctos, E2E CI 3/3 en 30,1 s.
- Desviaciones: la respuesta de bitácora es un array sin total, se solicita una fila adicional para habilitar siguiente página. Usuarios se identifican por su ID existente. La política real solo admite permisos completos o ninguno; E2E de guarda visual proyecta una sesión sin bitacora.ver, mientras Backend comprueba el 403 real. CI remoto y QA pendientes.

### 2026-11-13 · Backend y Frontend · S1 totales por conexión
- Qué cambió: detalle de conexión agrega totalCargado y totalPagado, dinero textual de dos decimales calculado en SQL numeric. La cuenta presenta los totales reales y sus esquemas los exigen.
- Por qué / quién lo pidió: responsable, S1 del plan secuencial aprobado, excepción de carril autorizada.
- Verificación: dos pruebas rojas por campos ausentes; verde 12/12. Casos vacío, pendiente, parcial, pagado, anulaciones, otra conexión/junta, sin permiso y cuenta inactiva; igualdad exacta con saldo mediante BigInt en prueba. Tipos y suite Backend 288 aprobadas, 8 omisiones, 42,45 s; lint/build correctos y E2E cuenta/pago CI 1/1 en 22,6 s.
- Archivos: conexiones.repository/schema, contratos-operacion-frontend.test, operacion-conexiones.test; contrato y cuenta Frontend, E2E abonados-conexiones. CI remoto y QA pendientes.

### 2026-11-13 · Frontend · S0 presentación del alcance completo
- Qué cambió: Acerca de y su tarjeta resumen presentan los nueve módulos aprobados como sistema entregado. Se conservan estructura, imágenes, acceso y preferencia de movimiento reducido en E2E.
- Por qué / quién lo pidió: responsable del proyecto, plan secuencial aprobado de 17:10; excepción de carril autorizada para esta ejecución.
- Verificación: lint y build correctos con advertencias previas; Acerca CI 13/13 en 56,3 s; tipos Backend correctos y suite 287 aprobadas, 8 omisiones previstas, 46,57 s.
- Desviaciones: skills de raíz ausentes, se utiliza Frontend/.agents/skills/shadcn; términos excluidos aparecen únicamente en las aserciones negativas del archivo E2E. Texto público revisado con la lista cerrada del plan. CI remoto y QA pendientes.

### 2026-11-13 · Frontend · Estabilización local de E2E de Acerca de
- Qué cambió: las dos pruebas afectadas activan movimiento reducido antes de navegar, aprovechando la preferencia accesible existente de la barra. Se conservan las aserciones, capturas y umbrales de contraste. Un único intento de corrección.
- Por qué / quién lo pidió: responsable del proyecto, por timeouts intermitentes en GitHub. El timeout exacto de Ubuntu quedó sin reproducir localmente; trazas y mediciones confirman presión de renderizado WebGL. Mediana de la prueba de barra de 27,157 a 9,919 s con dos CPU.
- Archivos: Frontend/e2e/acerca.spec.ts; docs/analisis/frontend/2026-11-13T17-05-16-reporte-estabilizacion-e2e-acerca.md, con evidencia, propuesta B34 y commit sugerido.
- Verificación: original normal 13/13; original CI repetido 130/130; corregido CI repetido 130/130, ambas campañas con diez repeticiones, un worker, dos CPU y carga temporal acotada. Suite completa corregida CI 69/69. Lint y build correctos con advertencias preexistentes. Implementado y validado localmente; confirmación en GitHub y aceptación QA pendientes.
- Hallazgo fuera de alcance: LaserFlow puede reactivar dibujos bajo movimiento reducido tras mover el puntero por una discrepancia entre active y settling; evidencia y causa documentadas en el reporte para una entrega posterior.

### 2026-11-13 · Frontend · Desvanecimiento del rayo bajo la navegación
- Qué cambió: el haz permanece transparente en sus primeros 96 px y aparece gradualmente hasta los 200 px. Se retiró el fondo añadido al estado inicial de la barra y su desenfoque; el fondo del estado compacto queda condicionado al desplazamiento.
- Por qué / quién lo pidió: responsable del proyecto, para probar el desvanecimiento del rayo y retirar el fondo incorporado en el chat anterior.
- Archivos: Frontend/src/components/landing/hero.tsx y navbar.tsx.
- Verificación: lint y build correctos con advertencias preexistentes; prueba existente de amplitud, compactación, regreso y contraste en ambos temas aprobada (1/1). Capturas de navegación inicial en claro y oscuro revisadas. Implementado localmente; CI y aceptación QA pendientes.

### 2026-11-13 · Frontend · Legibilidad de la navegación sobre el efecto de luz
- Qué cambió: fondo semitransparente y desenfoque detrás de la barra, con texto de enlaces en color de primer plano completo. La animación se limita a geometría y borde para mantener contraste al cambiar de tema.
- Por qué / quién lo pidió: responsable del proyecto; «Primeros pasos» perdía legibilidad al coincidir con el rayo. La causa era el fondo transparente y el texto atenuado; corresponde a la regla de contraste vigente de accesibilidad.
- Archivos: Frontend/src/components/landing/navbar.tsx y Frontend/e2e/acerca.spec.ts.
- Verificación: lint, tipos y build correctos con advertencias preexistentes. Prueba de amplitud y compactación aprobada, ampliada para comprobar contraste en ambos temas; capturas de claro y oscuro revisadas. Implementado localmente; CI y QA pendientes.

### 2026-11-13 · Frontend · Navegación amplia al inicio y compacta al desplazarse
- Qué cambió: barra pública con ancho máximo de 1536 px y más espacio vertical al inicio; al desplazar más de 50 px se reduce a 1152 px, baja su altura y adopta el contorno redondeado. La transición respeta movimiento reducido.
- Por qué / quién lo pidió: responsable del proyecto, tomando como referencia la amplitud de la navegación de Resend y conservando la animación de compactación.
- Archivos: Frontend/src/components/landing/navbar.tsx y Frontend/e2e/acerca.spec.ts.
- Verificación: prueba nueva que reproduce la amplitud insuficiente y luego comprueba compactación, separación entre grupos y restauración al volver arriba. Cinco E2E aprobadas, incluidas vistas de 375 y 1440 px en ambos temas; capturas de los dos estados revisadas. Lint, tipos y build correctos con advertencias preexistentes. Implementado localmente; CI y QA pendientes.

### 2026-11-13 · Frontend · Espaciado de enlaces de la navegación pública
- Qué cambió: separación horizontal de los enlaces de la barra de 16 a 24 px para dar espacio a «Acerca de».
- Por qué / quién lo pidió: responsable del proyecto, para mejorar la legibilidad de las opciones.
- Archivos: Frontend/src/components/landing/navbar.tsx.
- Verificación: lint, tipos y build correctos, con advertencias preexistentes. Implementado localmente; CI y QA pendientes.

### 2026-11-13 · Frontend · Mayor presencia del enlace al informe
- Qué cambió: botón «Leer el informe completo» con fondo sólido de alto contraste, mayor altura, forma redondeada, sombra y flecha de avance.
- Por qué / quién lo pidió: responsable del proyecto, para destacar el acceso al informe desde la landing.
- Archivos: Frontend/src/components/landing/acerca.tsx.
- Verificación: lint, tipos y build correctos, con advertencias preexistentes; dos pruebas visuales y de contraste aprobadas en claro y oscuro a 375 px. Implementado localmente; CI y QA pendientes.

### 2026-11-13 · Frontend · Acerca de Water Seven en la landing
- Qué cambió: resumen entre la presentación y los módulos, enlace de navegación e informe público de nueve secciones con índice adaptable. El contenido describe el alcance entregado, la llamada final ofrece iniciar sesión y el contacto queda señalado mediante TODO en código. Se reutilizan componentes e imágenes existentes y se respeta movimiento reducido. Los botones nuevos usan la variante outline tras comprobar contraste en tema oscuro.
- Por qué / quién lo pidió: responsable del proyecto y coordinación Backend, mediante el plan aprobado T1–T6. Se registra la excepción de carril autorizada para esta página y la revisión pendiente del coordinador de Frontend.
- Archivos: components/landing/acerca.tsx, pages/acerca.tsx, e2e/acerca.spec.ts; navbar.tsx, landing.tsx y App.tsx; reporte de ejecución de 14:54:37.
- Verificación: lint, tipos y build correctos en cada cierre, con advertencias preexistentes. Suite completa con 68 E2E aprobadas, incluidas doce nuevas. Dieciséis capturas revisadas a 375/768/1024/1440 px en claro y oscuro, teclado, sesión activa, acceso público con API inaccesible y contraste textual mínimo de 4,5:1 en los elementos comprobados.
- Bloqueos / solicitudes abiertas: revisión editorial de Funciones y otras secciones existentes de la landing, idioma global y aceptación del coordinador y QA. Se utilizó la guía shadcn de Frontend ante ausencia de skills en la raíz. Implementado localmente, CI verde por verificar y aceptación de QA pendiente. Los mensajes de commit propuestos están en el reporte.

### 2026-11-13 · Backend · Script de prueba de humo para la aceptación T24
- Qué cambió: `Backend/scripts/smoke-qa.ts`, prueba de humo HTTP contra una API desplegada (QA o producción): salud, 401 sin sesión, credencial inválida genérica, login con cookie HttpOnly/SameSite/Secure y no-store, perfil, aislamiento entre juntas, refresh con Origin, reutilización de refresh revoca la sesión, logout inmediato, registro de juntas apagado y recuperación real opcional (comprueba el correo). Sin DDL/DML directo ni conexión a la base.
- Por qué / quién lo pidió: coordinación Backend; apoyo a T24 (aceptación Neon/correo/QA). Lo ejecuta el responsable con una cuenta autorizada; las credenciales van por variables de entorno del terminal.
- Archivos: Backend/scripts/smoke-qa.ts.
- Verificación: typecheck correcto; ejecutado contra la demo local aislada: 21 comprobaciones correctas. No se ejecutó contra Neon ni producción.
- Bloqueos / solicitudes abiertas: T24 sigue abierta hasta ejecutarlo en QA con cuentas del DBA, SMTP real configurado y aceptación de QA.

### 2026-11-13 · Frontend · Integración real de Abonados y Conexiones
- Qué cambió: padrón, conexiones, formularios, estados y cuenta consultan la API real. Alta y edición usan nombres separados, nacimiento, DNI y tarifa; tercera edad y tarifa aplicada provienen del servidor. Activar, suspender con fuerza explícita, reconectar y cancelar requieren confirmación. Los pagos persisten, muestran recibo real y conservan el formulario ante error; se retiraron el proveedor en memoria, sus semillas y la auditoría local. Historial y secciones sin contrato informan su indisponibilidad.
- Por qué / quién lo pidió: responsable del proyecto y coordinación Backend, mediante el Plan B aprobado T1–T7. Se registra la excepción de carril autorizada para integrar Frontend y agregar una prueba contractual en Backend; revisión del coordinador de Frontend pendiente. La rama se conservó por instrucción expresa.
- Archivos: contratos-operacion.ts, use-abonados-api.ts, contratos-operacion-frontend.test.ts, abonados-conexiones.spec.ts; pantallas y drawers de abonados/conexiones/pago, utilidades de abonados/cuenta y árbol de proveedores; reporte de ejecución de 12:43:25.
- Verificación: TDD, lint/build Frontend y tipos/suite completa Backend al cerrar tareas. Cierre: 287 pruebas Backend aprobadas y ocho omisiones previstas; 56 E2E aprobadas. Se revisaron 64 capturas en cuatro anchos y dos temas, además de teclado, foco, persistencia, errores, doble envío, permisos, aislamiento de junta y tarifa por cisterna. Sin reintroducir Idempotency-Key ni cambiar contratos del servidor.
- Bloqueos / solicitudes abiertas: DBA debe resolver Talonarios/Asistencias/Reclamos; Backend no ofrece historial por registro ni totales cargado/pagado por conexión, que quedan no disponibles. Maquetación móvil de pestañas y datos propios del Dashboard quedan para otra entrega. Se utilizó la guía shadcn de Frontend ante ausencia de skills en la raíz. Implementado localmente; CI verde no verificado y aceptación por QA pendiente. Sin commits ejecutados.

### 2026-11-13 · Frontend · Integración real de Cobros y Tarifa por conexión
- Qué cambió: cargos, caja, emisión, pagos por verificar y tarifa aplicada consultan la API sin respaldo de demostración. Las escrituras esperan la persistencia, conservan formularios ante error e invalidan las consultas tras guardar. Pagos por verificar recorre páginas de hasta 100 registros y Caja ordena la aplicación por vencimiento e identificador. Se retiró la cabecera Idempotency-Key sin soporte en servidor.
- Por qué / quién lo pidió: coordinación Backend y responsable del proyecto, mediante el plan aprobado de integración T1–T6. Se registra la excepción de carril autorizada para integrar Frontend y agregar una prueba contractual en Backend. La revisión del coordinador de Frontend queda pendiente.
- Archivos: fuentes demo y hook de acciones; página Caja y Pagos por verificar; drawers de cargo, recibo, emisión y tarifa; contratos-frontend.test.ts; cobros-tarifa.spec.ts; reporte de ejecución de 11:06:46.
- Verificación: nueve lecturas reales validadas con los esquemas originales de Frontend. Backend con tipos correctos y 285 pruebas aprobadas, ocho omisiones previstas. Frontend con lint y build correctos, advertencias preexistentes y 37 pruebas E2E aprobadas. Revisión de cinco pantallas en cuatro anchos y dos temas, con 40 capturas. Conservación de formularios ante 500/404/409/422, pago y excepción persistidos, 101 pagos pendientes, permisos y cambio de junta comprobados.
- Bloqueos / solicitudes abiertas: Caja presenta desbordamiento horizontal a 375 y 1024 px, pendiente de una entrega de maquetación. Morosos y suspensiones esperan sus contratos de Sprint 3. La carpeta .agents/skills/ de la raíz está ausente, según la aclaración del responsable. Implementado localmente, CI verde sin verificar y aceptación por QA pendiente.

### 2026-11-13 · Backend · Morosos y suspensiones apartados del PR
- Qué cambió: se retiraron `GET /morosos` y `GET /suspensiones` del trabajo pendiente de subir (Sprint 3, a cargo de otro integrante; su rama `feature/suspensiones-reconexiones` registra además POST suspension/reconexion, ya existentes en develop). Operaciones OpenAPI operativas: 32 → 30. Código apartado en una carpeta que Git ignora.
- Por qué / quién lo pidió: coordinación Backend, para evitar rutas duplicadas y dejar Sprint 3 a sus responsables.
- Archivos: operacion.route.ts, cobros-nuevos.test.ts, operacion-flujo.test.ts; SPEC I.operacion.cargos; bitácora.
- Verificación: typecheck correcto; suite completa 283 aprobadas y 8 omisiones previstas (PGlite). Sin PostgreSQL real en esta corrida.
- Bloqueos / solicitudes abiertas: la rama de Sprint 3 debe traer develop y quitar rutas duplicadas antes de su PR; contrato de Frontend para morosos/suspensiones sigue sin servidor.

### 2026-11-13 · Docs · Trazabilidad de solicitudes, propuesta de SPEC unificada y pendientes maestros
- Qué cambió: RULES §5 y anexo con trazabilidad de solicitudes (nombre inmutable, estado en la línea `Estado:`/`Resolución:`, índice); nuevo `docs/solicitudes/INDICE.md`; una sola solicitud consolidada al DBA (registro de juntas + RBAC); propuesta de SPEC unificada y documento de pendientes maestros. **SPEC.md actualizado el mismo día con confirmación escrita del responsable:** §G, I.config/I.admin y nuevas interfaces (I.api.prefijo, I.despliegue, I.operacion.*, I.registro), V9/V16/V22 reemplazados, V34–V53, T24 ajustada y T33–T35, B28–B33. Encabezados de solicitudes alineados y `docs/solicitudes/generar-indice.mjs` (solo lectura, escribe INDICE.md).
- Por qué / quién lo pidió: coordinación Backend. El cambio a RULES lo confirmó el responsable el 2026-11-13 (RULES §1.2) tras explicar alcance, riesgos y beneficio.
- Archivos: RULES.md; docs/solicitudes/INDICE.md y dba/2026-11-13T08-45-00-solicitud-consolidada-backend.md; docs/analisis/backend/2026-11-13T09-10-00-propuesta-spec-unificada.md y 2026-11-13T09-30-00-pendientes-maestro.md; plan de «Acerca de» ajustado (sin «Qué viene»).
- Bloqueos / solicitudes abiertas: el responsable borra las solicitudes DBA reemplazadas y confirma la propuesta de SPEC; referencias históricas a los nombres borrados se resuelven con el mapa del índice.

### 2026-11-12 · Backend · Registro de juntas con aprobación del superadmin
- Qué cambió: cinco endpoints detrás de REGISTRO_JUNTAS_HABILITADO, apagado por defecto; solicitud pública genérica limitada a tres por hora, revisión privada, aprobación atómica y rechazo con motivo. La aprobación crea junta, rol admin_jN y administrador con cambio inicial obligatorio; contraseña solo en correo posterior al commit y aviso de correo pendiente si falla.
- Por qué / quién lo pidió: coordinación Backend; ejecución desatendida del plan aprobado T1–T6. La autorización permite implementar el flujo condicionado, sin editar la exclusión histórica de registro en SPEC; propuesta de enmienda pendiente.
- Archivos: Backend/src/modules/registro/registro.*; app.ts y config/env.ts; .env.example solo nombre nuevo; helper, fixture SQL pendiente DBA y registro-juntas.test.ts; solicitudes DBA/Frontend, propuesta de SPEC y reporte de ejecución de 23:21:19.
- Verificación: TDD y tipos/suite completa por tarea; 267 pruebas iniciales a 284 aprobadas y ocho omisiones previstas con PGlite; 290 aprobadas y dos omisiones de plantilla con PostgreSQL real. Build correcto, OpenAPI +5 solo activo, guardias negativas, rollback, cambio de contraseña, aislamiento y concurrencia aprobados; recurso desechable eliminado, sin correo real.
- Bloqueos / solicitudes abiertas: tabla y permisos de aplicación pendientes del DBA; formulario/revisión pendientes de Frontend; confirmación de SPEC, SMTP real y QA pendientes. Implementado localmente; CI verde no verificado; aceptación QA pendiente. Cambios de fases anteriores conservados; Fases 4 y 5 siguen en espera.

### 2026-11-12 · Backend · Preparación de despliegue en un solo servicio
- Qué cambió: prefijo opcional de API/documentación y cookie; entrega del Frontend compilado con fallback HTML, caché y protección de rutas; selección QA independiente del modo de ejecución; confianza de proxy opcional. Sin variables nuevas, se conserva el comportamiento anterior.
- Por qué / quién lo pidió: coordinación Backend; bloque C autorizado para preparar un servicio por entorno sin publicar ni conectar bases compartidas.
- Archivos: app.ts, config/env.ts, plugins/{openapi,frontend}.ts, security/{routes,runtime}.ts, scripts/database-target.{mjs,d.mts}, .env.example solo nombres nuevos; pruebas de despliegue/destinos; docs/GUIA_TECNICA.md y reporte de ejecución de 14:08:47.
- Verificación: tipos y suite completa después de cada tarea; compilación Backend correcta y tres corridas finales consecutivas con 267 aprobadas y siete omisiones previstas. Aplicación en memoria: salud, API, SPA, cookie y Origin; traversal, caché, IP auditada y selección QA sintética comprobados. Sin recursos desechables pendientes.
- Bloqueos / solicitudes abiertas: publicación, secretos/configuración compartida, correo y aceptación QA pendientes; cambios a SPEC propuestos en el reporte, sin aplicarlos. Implementado localmente; CI verde no verificado; QA pendiente.

### 2026-11-12 · Backend · Tarifa aplicada por conexión y excepciones
- Qué cambió: lista y detalle contractuales con filtros y resumen de conexiones activas; excepción de tarifa con bloqueo, validación por junta y auditoría atómica de tarifa anterior/nueva. El padrón conserva también conexiones no activas; la proyección no las cuenta.
- Por qué / quién lo pidió: coordinación Backend; bloque B del plan aprobado para habilitar la pantalla de tarifas aplicadas.
- Archivos: nuevos tarifa-conexion.{schema,repository,service,routes}.ts y operacion-tarifa-conexion.test.ts; registro y flujo operativo; respuesta a Frontend de 13:51:44.
- Verificación: tipos y suite después de cada tarea; cierre con 258 aprobadas y siete omisiones previstas en PGlite, 263 aprobadas y dos omisiones de plantilla en PostgreSQL real. Resumen consistente, 30 operaciones/guardias tras retirar morosos y suspensiones (antes 32), tipos ajenos/inactivos, canceladas, rechazo del trigger y rollback de auditoría comprobados; contenedor desechable retirado.
- Bloqueos / solicitudes abiertas: integración Frontend, CI y QA pendientes. Implementado localmente; sin modificaciones de cargos, pagos, conexiones o política de permisos en este bloque.

### 2026-11-12 · Backend · Cobros: consultas, previa y reportes disponibles
- Qué cambió: cinco endpoints nuevos de cargos globales/detalle, previa de mensualidades, pagos por verificar y búsqueda de caja; retiro de cargos por conexión. Respuestas contractuales, resúmenes SQL, DNI enmascarado y 27 operaciones documentadas. **Morosos y suspensiones (GET) se retiraron de este bloque el 2026-11-13** por ser alcance del Sprint 3 que trabaja otro integrante; el código quedó apartado fuera del repositorio.
- Por qué / quién lo pidió: coordinación Backend; bloque A del plan aprobado, para conectar las pantallas de Cobros.
- Archivos: cargos.*, pagos.*, nuevos módulos emision-previa y caja-conexiones; registro operativo y pruebas; respuesta a Frontend de 13:44:30.
- Verificación: tipos y suite completa después de cada tarea; cierre con 254 aprobadas y siete omisiones previstas en PGlite, 259 aprobadas y dos omisiones de plantilla en PostgreSQL real. Previa equivalente a generación, 29 guardias negativas y aislamiento; concurrencia vigente aprobada. Contenedor desechable retirado.
- Bloqueos / solicitudes abiertas: integración Frontend y aceptación externa pendientes; no se cambia política de permisos ni esquema DBA. Implementado localmente; CI verde no verificado; QA pendiente.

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
