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

### 2026-11-13 · Frontend · Fusión de develop en la rama de rediseño (conflictos resueltos aceptando ambos lados)
- Qué cambió: se resolvieron 7 conflictos al traer develop. `app-sidebar.tsx`: submenú de Catálogos (rediseño) + ítem «Solicitudes de registro» (develop). `landing/navbar.tsx`: enlaces con `Link`, «Acerca de» y menú en `xl` (develop) con el logo oficial y el enlace «Equipo». `signup.tsx`: fondo y foto del rediseño con el formulario nuevo de solicitud de junta (columna `max-w-lg`). `roles-permisos.tsx`: rediseño con la lógica de develop (el administrador de la junta gestiona roles, «Nuevo rol» exige `roles.crear`, el drawer se cierra al cambiar de junta). `conexion.tsx`: versión de develop (API real); mi formato de hora vivía en datos demo ya retirados. `BITACORA.md` e `INDICE.md`: unión de ambas partes, con el recuento recalculado (11 pendientes, 4 atendidas, 1 rechazada).
- Archivos: los 7 anteriores.
- Verificación: `tsc -b` sin errores; `oxlint` sin errores (solo advertencias); revisión visual de landing y registro. Sin pruebas E2E ni de Backend.
- Bloqueos / solicitudes abiertas: `abonados.tsx`, `abonado-drawers.tsx` y `pago-drawer.tsx` (de develop) siguen usando `sonner`, que no tiene `Toaster` montado (los avisos no se verían): migrarlos a `avisar`. Solicitud pendiente de Backend a Frontend: `frontend/2026-11-13T16-20-00-observaciones-diseno-y-landing.md`.

### 2026-11-13 · Frontend · Sección «Nuestro equipo» en la landing (carrusel) y foto del login a la derecha
- Qué cambió: nueva sección `#equipo` bajo las preguntas frecuentes (`components/landing/equipo.tsx`, montada en `pages/landing.tsx`): título, texto sobre la clase (UNICAH Campus DES, Seminario y Taller de Software, III Periodo 2026) y un **carrusel** con los 11 integrantes. Cada tarjeta lleva foto circular, carril, nombre, rol y botones a su GitHub y a su correo (`mailto:`; Fabio David aún no tiene correo). Carrusel **infinito** que reutiliza el `Marquee` de la franja bajo el hero (sin dependencias nuevas): se desplaza solo, se pausa con el mouse, bordes difuminados, los 4 líderes (Backend, Frontend, DBA, QA) en las primeras tarjetas y luego el resto por carril; con «reducir movimiento» se detiene y se desplaza a mano. `ui/marquee.tsx` marca como `inert` las copias duplicadas para que el teclado y los lectores de pantalla vean cada enlace una sola vez. Enlace «Equipo» en la barra superior (menos separación y texto menor en 1024–1279 px para que quepa).
- Datos: carriles y correos según el listado entregado por el responsable (reemplaza la primera lectura del PDF, que salía con columnas mezcladas): Backend (Edward, Miguel, Astrid), Frontend (Josue, Eduar), DBA (Óscar, Kenny, Fabio), QA (Sthefany, Kenneth, Olman). Se editan en `EQUIPO` de `equipo.tsx`. El usuario de GitHub de Fabio (`Fabio3ridkdjfifnsdjdsij`) parece provisional.
- Fotos: las 11 ilustraciones del zip (2000×2000, ~1 MB c/u) se redujeron a WebP 384×384 (11–26 KB) en `Frontend/public/equipo/`.
- Privacidad: los correos quedan visibles en una página pública por indicación del responsable.
- Efecto de líderes: solo las 4 tarjetas de líderes reaccionan al hover (o al foco con teclado) con un anillo de 2 px del color del líder y un arco intenso que gira (`ui/shine-border.tsx`, estilo Magic UI con `conic-gradient` y la variable angular `--angulo-brillo` registrada con `@property` y animada por `shine` en `index.css`; la primera versión, con degradado radial y 2 px, casi no se notaba), resplandor discreto (40 % de la intensidad inicial, a petición del responsable porque el brillo fuerte parecía de IA) y elevación, y la foto crece un poco. Cada líder usa el color de fondo de su ilustración (Edward plateado `#a8adb5` por decisión del responsable, en lugar del azul de su fondo; Josue `#557c6b`, Óscar `#a42013`, Sthefany `#0d47a1`), definido en `color` de `EQUIPO`. Se detiene con «reducir movimiento».
- Además: la foto del panel del login/registro se ancla a la derecha (`object-right`) en `pages/login.tsx` y `signup.tsx`.
- Archivos: `Frontend/src/components/landing/{equipo,navbar}.tsx`, `Frontend/src/pages/{landing,login,signup}.tsx`, `Frontend/public/equipo/*`.
- Verificación: `tsc -b`, `oxlint`; revisión visual en escritorio y móvil (390 px) y barra a 1024/1280 px; el desplazamiento avanza solo y solo hay 21 enlaces enfocables (11 GitHub + 10 correos); sin imágenes rotas.
- Bloqueos / solicitudes abiertas: ninguno.

### 2026-11-13 · Frontend · Fondo de cuadrícula interactiva en las pantallas de acceso
- Actualización: la cuadrícula va **inclinada** (`skew-y-12`, como el demo de Magic UI) y con una máscara radial de 340 px anclada a la esquina inferior izquierda, de modo que solo se ve un fragmento y el resto se desvanece.
- Qué cambió: nuevo `components/ui/interactive-grid-pattern.tsx` (estilo Magic UI: cada celda se ilumina al pasar el mouse y se apaga despacio) y `components/fondo-auth.tsx`, que la coloca en la esquina inferior izquierda desvaneciéndola en diagonal hacia el fondo, igual que en el selector de juntas. Se aplica a inicio de sesión, registro, recuperación de contraseña y cambio de contraseña. Los formularios y enlaces llevan `pointer-events-auto`; la capa de contenido no captura el mouse para que la cuadrícula reaccione debajo.
- Archivos: `Frontend/src/components/{fondo-auth,ui/interactive-grid-pattern}.tsx`, `Frontend/src/pages/{login,signup,forgot-password,change-password}.tsx`.
- Verificación: `tsc -b`, `oxlint`; revisión visual en claro y oscuro, con celdas iluminadas por el mouse y campo de usuario editable.
- Bloqueos / solicitudes abiertas: ninguno.

### 2026-11-13 · Frontend · Logo oficial de Water Seven en blanco y negro
- Qué cambió: se incorpora el logo oficial (la «7», SVG entregado por el responsable) como componente `components/logo-water7.tsx` con `currentColor`: negro en el tema claro y blanco en el oscuro, sin archivos duplicados. Reemplaza la gota con fondo de color en la barra de la landing, el sidebar, la barra del selector de juntas, el login y el registro (que además decía «Acme Inc.») y aparece sobre el nombre en el pie. Archivos estáticos `public/logo/water7-negro.svg` y `water7-blanco.svg` (viewBox ajustado al trazo, que el original recortaba unos 14 px abajo) y `public/favicon.svg` nuevo que cambia a blanco con el modo oscuro del navegador (antes el favicon de Vite).
- Archivos: `Frontend/src/components/logo-water7.tsx`, `landing/navbar.tsx`, `landing/cierre.tsx`, `app-sidebar.tsx`, `juntas-navbar.tsx`, `pages/login.tsx`, `pages/signup.tsx`, `public/favicon.svg`, `public/logo/*`.
- Verificación: `tsc -b`, `oxlint`; revisión visual en landing, selector de juntas, login y sidebar en claro y oscuro.
- Bloqueos / solicitudes abiertas: ninguno.

### 2026-11-13 · Frontend · Pie de la landing (footer-component-11) con el escudo de la UNICAH
- Qué cambió: el pie de `/` adopta el bloque shadcn studio «footer-component-11»: fila con divisores y enlaces a Funciones, Primeros pasos, Preguntas e Iniciar sesión, mensajes de agradecimiento a ambos lados del escudo y la leyenda «Propiedad de los alumnos de Seminario de Software III Parcial de la UNICAH, Campus DES». El escudo (PNG transparente, 512 px) cambia entre versión negra (tema claro) y blanca (oscuro): `public/landing/unicah-negro.png` y `unicah-blanco.png`. No se usaron las imágenes externas del bloque.
- Archivos: `Frontend/src/components/landing/cierre.tsx`, `Frontend/public/landing/unicah-{negro,blanco}.png`.
- Verificación: `tsc -b`, `oxlint`; revisión visual en claro y oscuro.
- Bloqueos / solicitudes abiertas: ninguno.

### 2026-11-13 · Frontend · Barras de desplazamiento con el tema de la app
- Qué cambió: en `Frontend/src/index.css`, todas las barras de desplazamiento (página, sidebar, tablas, drawers, calendario) son finas y usan los tokens del tema: pulgar con `--muted-foreground` al 45 % sobre pista transparente, así que cambian con el modo claro/oscuro y no estorban. `color-scheme` sigue a la clase `dark` para que los controles nativos y la barra del navegador usen la variante correcta. Respaldo `::-webkit-scrollbar` redondeado para navegadores sin `scrollbar-color`.
- Verificación: valores calculados distintos en claro y oscuro (`scrollbar-color`, `scrollbar-width: thin`, `color-scheme`); `tsc -b`. El navegador sin interfaz no dibuja barras, así que no hay captura de la barra misma.
- Bloqueos / solicitudes abiertas: ninguno.

### 2026-11-13 · Frontend · Notificaciones con sileo
- Actualización: los avisos salen **arriba al centro** (antes abajo a la derecha). Los títulos largos ya no rompen la ficha: `avisar` parte solo los textos largos en título corto y detalle, el título tiene ancho máximo con puntos suspensivos y los avisos de invitaciones (demostración) usan título y detalle separados.
- Qué cambió: se instaló la dependencia **sileo** (`npm install sileo`, con autorización del responsable; añade `"sileo": "^0.1.6"` a `package.json` y su `motion` v12 interno). Nuevo `components/notificaciones.tsx` (montado una vez en `App.tsx`; ficha con el color de la tarjeta del tema claro/oscuro) y estilos en `index.css` (colores de estado, sin mayúsculas forzadas, tipografía de la app, sombra y contorno finos). Nuevo `lib/avisar.ts` con `avisar.exito/error/aviso/info/promesa`, `avisarExito("Título. Detalle")` y `avisarError(título, motivo)`: las pantallas no usan la librería directamente.
- Dónde: las 16 llamadas antiguas a `toast` de `sonner` (Cobros, Finanzas, Servicio, Tarifa por conexión; antes sin `<Toaster>` montado, así que no se veían) pasan a `avisar`. En las pantallas rediseñadas (selector de juntas, Miembros, Roles, Catálogos, Calendario, Invitaciones, Mi perfil) los mensajes de «guardado / actualizado» y los errores de acciones salen como aviso en vez de párrafos sueltos; los errores de carga con «Reintentar» siguen en la página.
- Archivos: `Frontend/package.json`, `package-lock.json`, `src/components/notificaciones.tsx`, `src/lib/avisar.ts`, `src/index.css`, `src/App.tsx` y las páginas/componentes mencionados.
- Verificación: `tsc -b`, `oxlint`; revisión visual de los cuatro tipos (éxito, error, advertencia, información) en claro y oscuro.
- Bloqueos / solicitudes abiertas: (1) `sonner` y `components/ui/sonner.tsx` quedan sin uso; quitar la dependencia exige otro cambio en `package.json` y permiso. (2) Los E2E que buscan `getByRole("status")` con textos como «Rol guardado», «Usuario registrado» o «Nombre actualizado» deben ajustarse con QA: los avisos de sileo son `aria-live="polite"`, no `role="status"`.

### 2026-11-13 · Frontend · Bitácora con título y banda de filtros; sin filtro de alcance
- Qué cambió: `/bitacora` muestra título y descripción, reúne rango de fechas, usuario, acción, tabla, «Filtrar» y «Exportar página» en la banda con rayado, y usa la tabla redondeada con contador. Sin resultados aparece el estado vacío común con «Limpiar filtros». Se quita el selector de alcance («Esta junta» / todas): la pantalla consulta siempre `GET /juntas/:id/bitacora`.
- Archivos: `Frontend/src/pages/bitacora.tsx`.
- Verificación: `tsc -b`, `oxlint`; revisión visual y comprobación de que la única petición es `/juntas/1/bitacora`.
- Bloqueos / solicitudes abiertas: la consulta global de superadmin (`GET /bitacora`) sigue existiendo en Backend pero ya no tiene pantalla. Si se necesita, habría que decidir dónde ofrecerla.

### 2026-11-13 · Frontend · Catálogos → Tarifas sin tarjetas: secciones con divisores
- Qué cambió: la pantalla de Tarifas deja las tarjetas antiguas. Ahora es un bloque a todo el ancho con **divisor vertical** entre la lista de tipos de tarifa (filas con selección resaltada) y el panel derecho, que separa con **divisores horizontales** la tarifa vigente (importe grande, estado e ícono decorativo) y el historial de precios. Mismos radios («Tipo de tarifa»), mismas llamadas y drawers; el estado vacío del historial ocupa su sección.
- Archivos: `Frontend/src/pages/catalogos.tsx`.
- Verificación: `tsc -b`, `oxlint`; revisión visual con tipos y tarifas simulados en el navegador (sin escribir en la base).
- Bloqueos / solicitudes abiertas: ninguno.

### 2026-11-13 · Frontend · Horas en formato de 12 horas y hora de Honduras
- Qué cambió: nueva `Frontend/src/lib/hora-honduras.ts` (zona `America/Tegucigalpa`, UTC−6 sin horario de verano). Las horas visibles pasan a 12 horas («6:00 a. m.», «6 p. m.»): calendario (ejes, turnos, detalle, ciclo), bitácora, invitaciones, ficha de conexión y las pantallas que usan `fechaHora` (servicio, etc.). Los instantes con zona se convierten a Honduras al mostrarse; «hoy», la línea de «ahora» y el botón «Hoy» usan la fecha de Honduras aunque el equipo esté en otra zona (coincide con `fn_hoy()` de la base). `hoyLocal()` pasa a ser la fecha de Honduras.
- Sin cambios de contrato: la API y los campos `<input type="time">`/`datetime-local` siguen usando 24 horas («HH:mm»). El backend no se toca ni requiere solicitud: ya entrega instantes con zona y horas civiles de la junta, y `fn_hoy()` ya usa America/Tegucigalpa.
- Archivos: `Frontend/src/lib/{hora-honduras,calendario-eventos,operaciones-api}.ts`, `Frontend/src/lib/modulos/formato.ts`, `Frontend/src/components/calendario/*`, `calendario-panel.tsx`, `invitaciones-panel.tsx`, `Frontend/src/pages/{bitacora,conexion}.tsx`, `Frontend/src/hooks/use-indicador-hora.ts`.
- Verificación: `tsc -b`; revisión visual del calendario en 12 h y comprobación con el navegador en zona Asia/Tokyo de que «hoy» sigue la fecha de Honduras.
- Bloqueos / solicitudes abiertas: los campos de hora de los formularios (`type="time"`) muestran 12 o 24 horas según la configuración del sistema de cada persona; HTML no permite forzarlo. Los E2E que comparan textos de hora (p. ej. «06:00 – 08:00», «Norte, 06:00…») deben actualizarse con QA.

### 2026-11-13 · Frontend · Calendario con el bloque event-calendar-01 (mes, semana y día)
- Qué cambió: `/calendario` reemplaza la tabla paginada por un calendario con vistas **Mes, Semana y Día** (bloque shadcn studio «event-calendar-01», adaptado a Radix, español y semana desde el lunes). Colores por estado (celeste programada, ámbar en curso, verde completada, rosa cancelada, con leyenda), «+N más» por día, línea de «ahora», clic en un día u hora para proponer un turno nuevo y drawer de detalle con **Editar** y **Cancelar turno**. Banda de filtros con rayado (sector y estado) con «Configurar distribución», «Generar turnos» y «Nuevo turno». Estado vacío cuando no hay sectores activos. Los formularios (ciclo, turno, generar, cancelar) se conservan.
- Compatibilidad con Backend (sin cambios): `GET /juntas/:id/calendario` con el rango visible (cuadrícula del mes, semana o día) y `limit=100` recorriendo páginas (máximo que acepta la API; hasta 20 páginas), `configuracion` GET/PUT, `POST`, `PATCH /:id`, `PATCH /:id/estado` y `POST /generar`. Fechas y horas civiles: no se convierten a UTC (V32).
- Archivos: `Frontend/src/components/calendario-panel.tsx`, `Frontend/src/components/calendario/*`, `Frontend/src/hooks/{use-turnos-calendario,use-visibilidad-eventos,use-indicador-hora}.ts`, `Frontend/src/lib/calendario-eventos.ts`.
- Verificación: `tsc -b`, `oxlint`; revisión visual de mes, semana y detalle con turnos simulados en el navegador (sin escribir en la base). No se probaron guardar/editar/cancelar/generar contra la API.
- Bloqueos / solicitudes abiertas: `e2e/calendario.spec.ts` busca filas de tabla y los botones «Editar turno <id>» / «Cancelar turno <id>» en la fila; ahora están en el drawer de detalle tras pulsar el turno. Ajustar con QA.

### 2026-11-13 · Frontend · Catálogos con banda y nueva tabla; estado vacío común
- Qué cambió: las cuatro pantallas de Catálogos adoptan la banda de filtrado con rayado (`components/tabla/banda-filtros.tsx`), la tabla redondeada con cabecera y contador y encabezados ordenables. «Nuevo …» pasa a la banda; Tarifas conserva su selector de tipo (radios) y su historial con la nueva tabla. Nuevo componente **`components/estado-vacio.tsx`** (ícono con anillos y cuadrícula tenue, título, explicación y acción) aplicado **solo a pantallas ya rediseñadas**: selector de juntas, Miembros, Invitaciones, Roles y permisos y Catálogos. Diferencia entre «aún no hay» (con botón de crear si hay permiso) y «sin resultados» (con «Limpiar filtros»).
- Por qué / quién lo pidió: el responsable del frontend. El resto de módulos recibirá el estado vacío cuando se rediseñen.
- Archivos: `Frontend/src/pages/catalogos.tsx`, `juntas.tsx`, `usuarios.tsx`, `roles-permisos.tsx`, `Frontend/src/components/{estado-vacio,invitaciones-panel}.tsx`, `Frontend/src/components/tabla/banda-filtros.tsx`.
- Verificación: `tsc -b`, `oxlint`; revisión visual de Sectores y del estado vacío de Miembros. Sin cambios de endpoints.
- Bloqueos / solicitudes abiertas: E2E de catálogos ya requerían ajuste por el submenú (ver entrada anterior); «Editar/Desactivar <nombre>» y las filas se mantienen.

### 2026-11-13 · Frontend · Catálogos dividido en cuatro pantallas (submenú del sidebar)
- Qué cambió: «Catálogos» pasa a submenú con **Sectores** (`/catalogos`), **Calles** (`/catalogos/calles`), **Tipos de tarifa** (`/catalogos/tipos`) y **Tarifas** (`/catalogos/tarifas`), todas con el permiso `catalogos.ver`. Cada una con su título y descripción; se quitan las pestañas internas. Mismas llamadas, drawers y permisos de edición.
- Por qué / quién lo pidió: el responsable del frontend.
- Archivos: `Frontend/src/pages/catalogos.tsx`, `Frontend/src/App.tsx`, `Frontend/src/components/app-sidebar.tsx`, `Frontend/src/layouts/app-layout.tsx`.
- Verificación: `tsc -b`, `oxlint`; revisión visual de Sectores y Tarifas y de la navegación.
- Bloqueos / solicitudes abiertas: `operaciones.spec.ts` abre «Catálogos» como enlace y cambia entre pestañas «Calles», «Tipos de tarifa» y «Tarifas» (líneas ~19, 48, 62, 71, 84, 94): ahora hay que abrir el submenú y entrar por enlace a cada pantalla. Ajustar con QA. `security.spec.ts` (~245) aún pulsa la pestaña «Todas las cuentas», retirada antes.

### 2026-11-13 · Frontend · Roles y permisos con el nuevo estilo de tabla
- Qué cambió: solo presentación de `/roles-y-permisos`: título, banda de filtrado con rayado (buscador por nombre o código, orden, estado con contadores, capacidades con/sin administración), selector **tarjetas / filas** (por defecto filas; se recuerda por persona), encabezados ordenables y contador en la cabecera de la tabla. Las tarjetas llevan un escudo grande de fondo. «Nuevo rol» pasa a la banda. Mismas llamadas al backend (`POST/PUT /roles`), mismo drawer y mismos permisos (crear y editar solo superadmin).
- Por qué / quién lo pidió: el responsable del frontend.
- Archivos: `Frontend/src/pages/roles-permisos.tsx`.
- Verificación: `tsc -b`, `oxlint`; revisión visual de ambas vistas y comprobación de que «Nuevo rol» y «Editar rol <nombre>» siguen presentes. E2E de seguridad no ejecutados (conservan nombres accesibles y la tabla por defecto).
- Bloqueos / solicitudes abiertas: ninguno.

### 2026-11-13 · Frontend · Miembros de la junta con el estilo del selector de juntas
- Qué cambió: la vista «Miembros de la junta» (`/usuarios`) adopta título, banda de filtrado con rayado (buscador, orden, estado, rol), líneas verticales difuminadas y selector **tarjetas / filas** (se recuerda por persona; por defecto filas). Las tarjetas llevan un ícono de fondo grande e inclinado. Se reemplazan las pestañas y el botón «Filtros» por los selectores de la banda. Acciones, drawer y llamadas al backend sin cambios.
- Por qué / quién lo pidió: el responsable del frontend.
- Archivos: `Frontend/src/pages/usuarios.tsx`.
- Verificación: `tsc -b`, `oxlint`; revisión visual de ambas vistas y del menú de acciones (Editar roles, Editar datos, Desactivar acceso).
- Bloqueos / solicitudes abiertas: ninguno; los E2E de seguridad no se ejecutaron (se mantuvo la vista de filas por defecto y los nombres accesibles).

### 2026-11-13 · Frontend · Lavado de cara del selector de juntas (`/juntas`)
- Actualización 3: tarjetas con gota decorativa de fondo y selector de vista **tarjetas / filas** en la banda de filtros (la elección se recuerda en el navegador de cada persona). La vista de filas imita el bloque project-list3: encabezado con contador, columnas Junta, Tu rol, Estado y Acceso, menú «⋮» por fila y fila completa clicable. Sin columnas inventadas: solo datos que entrega el backend.
- Actualización 2: banda de filtrado con rayado (orden y estado), líneas verticales que se desvanecen por ambos extremos, margen lateral reducido un 20 % y barra superior reemplazada por el bloque shadcnblocks **navbar1** (instalado con permiso del responsable: `npx shadcn add @shadcnblocks/navbar1`; añadió `components/navbar1.tsx`, `components/ui/navigation-menu.tsx` y el registro `@shadcnblocks` en `components.json`; sin cambios en `package.json`). `navbar1.tsx` se adaptó: enlaces internos con `Link`, logo propio, ranura `actions` para el menú de la cuenta y `Accordion type="multiple"` (Radix).
- Actualización: la tarjeta completa es el botón de entrada (sigue con nombre accesible «Entrar a <junta>», deshabilitado si la junta está inactiva); se quitaron el botón visible y el enlace «Mi perfil» del cuerpo. Nueva barra flotante `components/juntas-navbar.tsx` (estilo navbar18): logo → landing `/`, «Mis juntas», «Recursos» (enlaces a la landing) y menú de la cuenta (Mi perfil, Apariencia, Cerrar sesión).
- Qué cambió: solo presentación. Fondo con cuadrícula (`components/ui/grid-pattern.tsx`, estilo Magic UI, colores del tema) que se desvanece en diagonal y solo se ve en la esquina inferior izquierda; tarjetas rediseñadas (ícono, nombre, roles del usuario, estado, botón «Entrar a …»); «Editar datos», «Configurar» y «Activar/Desactivar» pasan a un menú «⋮» por tarjeta. Mismos endpoints y permisos.
- Por qué / quién lo pidió: el responsable del frontend.
- Archivos: `Frontend/src/pages/juntas.tsx`, `Frontend/src/components/ui/grid-pattern.tsx`.
- Verificación: `tsc -b`, `oxlint`; revisión visual en claro, oscuro y móvil.
- Bloqueos / solicitudes abiertas: los E2E de `operaciones.spec.ts` (líneas ~107-128) pulsan los botones «Editar/Configurar/Desactivar/Activar <junta>»; ahora son elementos de menú tras abrir «Opciones de <junta>». Ajustar con QA. «Entrar a <junta>» no cambió.

### 2026-11-13 · Frontend · Invitaciones de usuarios: UI estilo email-application-01 (datos de demostración)
- Diseño de la vista Invitaciones: bloque shadcn studio «email-application-01» adaptado (navegación por estados y roles | lista con avatar, estado y roles | detalle con el correo tal como lo recibe la persona, historial y acciones reenviar / copiar enlace / revocar). Paneles fijos: no se instaló `react-resizable-panels` (dependencia nueva, RULES §2.2); en móvil lista y detalle alternan y la navegación va en un panel lateral. Solo `date-fns` (ya instalado). Archivos: `Frontend/src/components/invitaciones-panel.tsx`, `Frontend/src/pages/usuarios.tsx`.

### 2026-11-13 · Frontend · Invitaciones de usuarios (solicitudes + pestaña con datos de demostración)
- Qué cambió: solicitudes a Backend y DBA para reemplazar el alta directa por **invitación por correo** (la persona elige su contraseña; token SHA-256 de un solo uso; rutas, estados, reglas y preguntas al DBA). «Usuarios» pasa a **submenú del sidebar** (como Cobros) con **Miembros de la junta** (`/usuarios`), **Invitaciones** (`/usuarios/invitaciones`) y **Todas las cuentas** (`/usuarios/cuentas`, solo superadmin); se quitó el divisor de pestañas y el botón «Nuevo usuario». La vista Invitaciones (invitar, reenviar, revocar, pestañas por estado, orden, búsqueda), **solo en desarrollo y con datos de demostración en memoria** (carga diferida: no entra al bundle de producción).
- Por qué / quién lo pidió: el responsable del frontend.
- Archivos: `docs/solicitudes/backend/2026-11-13T12-55-33-invitaciones-de-usuarios.md`, `docs/solicitudes/dba/2026-11-13T12-55-34-tabla-invitaciones.md`, `Frontend/src/pages/usuarios.tsx`, `Frontend/src/components/invitaciones-panel.tsx`, `Frontend/src/App.tsx`, `Frontend/src/components/app-sidebar.tsx`, `Frontend/src/layouts/app-layout.tsx`.
- Verificación: `tsc -b`, `oxlint`, `vite build` (sin datos de demostración en dist); revisión visual.
- Bloqueos / solicitudes abiertas: bloqueado por DBA (tablas) y Backend (rutas). Los E2E de `security.spec.ts` que pulsan «Nuevo usuario» (líneas ~102 y ~146) deben ajustarse con QA; la ruta `POST /juntas/:id/usuarios` sigue en Backend. Falta la pantalla pública `/invitacion/:token`.

### 2026-11-13 · Frontend · Rediseño de la pantalla Usuarios (estilo data-table14)
- Qué cambió: solo presentación de `/usuarios`: pestañas Todos/Activos/Inactivos con contador, buscador + botón «Filtros» (rol, con «Limpiar filtros»), encabezados ordenables (Usuario, Nombre de usuario, Estado de cuenta) con `aria-sort`, tabla redondeada con chips con ícono y pie con «Anterior/Siguiente». Contadores, orden y filtro de rol operan sobre la página cargada (el backend pagina de 25 en 25 y no devuelve total). Nuevo `components/tabla/encabezado-ordenable.tsx`.
- Por qué / quién lo pidió: el responsable del frontend; sin tocar la comunicación con el backend.
- Archivos: `Frontend/src/pages/usuarios.tsx`, `Frontend/src/components/tabla/encabezado-ordenable.tsx`.
- Verificación: `tsc -b`, `oxlint`; peticiones HTTP idénticas (GET `/juntas/1/usuarios?limit=25&offset=0`; escrituras, drawer y confirmaciones sin cambios); revisión visual. E2E de seguridad pendientes de ejecutar con permiso.
- Bloqueos / solicitudes abiertas: un «de N» real en el pie requiere que Backend devuelva `total` en el listado.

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
