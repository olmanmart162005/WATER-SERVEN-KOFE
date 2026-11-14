# Bitácora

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
