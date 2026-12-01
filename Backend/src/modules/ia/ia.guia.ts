/**
 * IA-12: guía de uso del sistema. Contenido fijo del servidor (no sale de la base ni lo inventa el modelo): el modelo
 * solo elige el tema y redacta con estos pasos. Las rutas y botones corresponden al menú lateral y a las pantallas
 * vigentes; si cambia una pantalla, se actualiza aquí y se sube la versión de IA-12.
 */

export const temasGuia = [
  'iniciar_sesion_y_contrasena', 'registrar_abonado', 'crear_conexion', 'cobrar_en_caja', 'anular_pago', 'generar_mensualidades',
  'verificar_pagos', 'suspender_y_reconectar', 'registrar_reclamo', 'responder_reclamo', 'registrar_gasto', 'cierre_de_cuentas',
  'conciliar_cuentas', 'tarifas_y_catalogos', 'configurar_junta', 'invitar_usuario', 'roles_y_permisos', 'consultar_bitacora',
  'sacar_reportes', 'informes_financieros',
] as const;
export type TemaGuia = typeof temasGuia[number];

export type EntradaGuia = {
  titulo: string;
  /** Dónde está en el menú lateral. */
  ubicacion: string;
  pasos: readonly string[];
  /** Permiso que exige la pantalla o la acción (null: cualquier cuenta). */
  permiso: string | null;
  /** Nombre del permiso tal como aparece en «Roles y permisos». */
  permisoNombre: string | null;
  notas: readonly string[];
};

export const guia: Record<TemaGuia, EntradaGuia> = {
  iniciar_sesion_y_contrasena: {
    titulo: 'Iniciar sesión y recuperar la contraseña', ubicacion: 'Pantalla de inicio de sesión', permiso: null, permisoNombre: null,
    pasos: [
      'Escribe tu usuario o correo y tu contraseña, y entra.',
      'Si no la recuerdas, pulsa «¿Olvidaste tu contraseña?» y escribe tu correo: te llegará un enlace para crear una nueva.',
      'El enlace es de un solo uso y vence; si venció, pide otro desde la misma pantalla.',
      'Para cambiarla estando dentro, abre el menú de tu cuenta, entra a «Mi perfil» y usa «Cambiar contraseña».',
    ],
    notas: ['La contraseña debe tener de 12 a 128 caracteres.', 'Una cuenta nueva o reiniciada por el administrador debe cambiar la contraseña al entrar.'],
  },
  registrar_abonado: {
    titulo: 'Registrar un abonado', ubicacion: 'Módulos → Abonados y conexiones → Abonados', permiso: 'abonados.crear', permisoNombre: 'Crear abonados',
    pasos: [
      'Abre «Abonados» y pulsa «Nuevo abonado».',
      'Completa los datos: nombres y apellidos por separado, DNI de 13 dígitos y los datos de contacto.',
      'Guarda. Si falta un dato o está mal escrito, el aviso aparece junto al campo y el formulario conserva lo que escribiste.',
      'Después puedes crear su conexión desde la ficha del abonado.',
    ],
    notas: ['El DNI se muestra parcialmente oculto en las listas.', 'Un abonado con conexión solicitada, activa o suspendida no se puede desactivar.'],
  },
  crear_conexion: {
    titulo: 'Crear una conexión', ubicacion: 'Módulos → Abonados y conexiones → Abonados (ficha del abonado) o Conexiones', permiso: 'conexiones.crear', permisoNombre: 'Crear conexiones',
    pasos: [
      'Abre la ficha del abonado y pulsa «Nueva conexión».',
      'Elige el sector y la calle (la calle debe pertenecer al sector), escribe la dirección y guarda.',
      'La conexión nace «solicitada». Cuando esté instalada, actívala desde la conexión con «Activar»: desde ese momento genera mensualidades.',
    ],
    notas: ['Estados posibles: solicitada, activa, suspendida o cancelada. Una conexión cancelada ya no vuelve a activarse.', 'Activar o cancelar exige el permiso «Cambiar estado de conexiones».'],
  },
  cobrar_en_caja: {
    titulo: 'Cobrar en la caja y entregar el recibo', ubicacion: 'Módulos → Cobros → Caja', permiso: 'cobros.editar', permisoNombre: 'Registrar cobros',
    pasos: [
      'Abre «Caja» y busca la conexión por código, nombre del abonado o DNI completo.',
      'Revisa lo que debe y pulsa «Cobrar».',
      'Elige el método: efectivo, transferencia, depósito o cheque. Para los que no son efectivo, escribe la referencia del comprobante.',
      'En efectivo puedes escribir el efectivo recibido y el sistema calcula el cambio a entregar.',
      'Confirma: el pago se aplica primero a los cargos que vencen antes y se emite el recibo, que puedes imprimir o descargar.',
    ],
    notas: ['Las transferencias y depósitos quedan «pendientes de verificar» hasta que alguien los aprueba en «Pagos por verificar».', 'Si se corta la conexión al cobrar, vuelve a intentarlo: el sistema no duplica el recibo.'],
  },
  anular_pago: {
    titulo: 'Anular un pago', ubicacion: 'Módulos → Cobros → Caja (recibos emitidos)', permiso: 'cobros.anular', permisoNombre: 'Anular cobros',
    pasos: [
      'Busca el recibo en la caja y ábrelo.',
      'Usa la opción de anular, escribe el motivo y pulsa «Confirmar anulación».',
      'Los cargos que pagaba vuelven a quedar pendientes.',
    ],
    notas: ['La anulación no se puede deshacer y queda en la bitácora con el motivo.', 'Para anular un cargo que ya tiene pagos, primero anula esos pagos.'],
  },
  generar_mensualidades: {
    titulo: 'Generar las mensualidades del período', ubicacion: 'Módulos → Cobros → Generar mensualidades', permiso: 'cobros.editar', permisoNombre: 'Registrar cobros',
    pasos: [
      'Abre «Generar mensualidades» y elige el período.',
      'Revisa la vista previa: cuántas conexiones y cuánto se va a emitir.',
      'Pulsa «Generar mensualidades» y confirma.',
    ],
    notas: ['Solo se generan para conexiones activas o suspendidas.', 'Si repites el mismo período, no se duplican cargos.', 'La fecha de vencimiento sale del día de vencimiento configurado para la junta.'],
  },
  verificar_pagos: {
    titulo: 'Verificar transferencias y depósitos', ubicacion: 'Módulos → Cobros → Pagos por verificar', permiso: 'cobros.verificar', permisoNombre: 'Verificar pagos',
    pasos: [
      'Abre «Pagos por verificar»: verás los pagos pendientes con su referencia y los días que llevan esperando.',
      'Pulsa «Revisar pago» y compara la referencia con el estado de cuenta del banco.',
      'Si el dinero entró, pulsa «Aprobar pago». Si no, recházalo y confirma con «Confirmar rechazo».',
    ],
    notas: ['Un pago rechazado deja de contar como ingreso y libera los cargos que pagaba.', 'Los pagos pendientes bloquean la conciliación de esa cuenta y período.'],
  },
  suspender_y_reconectar: {
    titulo: 'Suspender por mora y reconectar', ubicacion: 'Módulos → Abonados y conexiones → Conexiones (o Suspensiones para el historial)', permiso: 'cobros.suspender', permisoNombre: 'Suspender y reconectar',
    pasos: [
      'Abre la conexión y pulsa «Suspender». Si debe menos meses de los que la junta exige, el sistema te lo dice; solo se puede forzar escribiendo el motivo.',
      'Confirma con «Confirmar suspensión».',
      'Para devolver el servicio, abre la conexión suspendida y pulsa «Reconectar»: el sistema muestra lo que debe y crea el cargo de reconexión.',
      'En «Suspensiones» ves las suspendidas ahora, las reconectadas y el historial.',
    ],
    notas: ['Los meses de mora para suspender y el costo de reconexión los define la junta en «Configuración de la junta».'],
  },
  registrar_reclamo: {
    titulo: 'Registrar un reclamo, solicitud o consulta', ubicacion: 'Módulos → Abonados y conexiones → Reclamos', permiso: 'reclamos.crear', permisoNombre: 'Registrar reclamos',
    pasos: [
      'Abre «Reclamos» y pulsa «Nuevo reclamo».',
      'Elige la categoría (reclamo, solicitud o consulta) y el tipo (fuga, sin agua, calidad, cobro, derrame, válvula, distribución u otro).',
      'Describe el problema, asocia la conexión si aplica y pulsa «Registrar reclamo».',
      'Puedes agregar una foto (JPEG, PNG o WebP de hasta 2 MB) mientras esté abierto o en proceso.',
    ],
    notas: ['Solo se puede editar mientras está abierto.'],
  },
  responder_reclamo: {
    titulo: 'Atender y responder un reclamo', ubicacion: 'Módulos → Abonados y conexiones → Reclamos', permiso: 'reclamos.responder', permisoNombre: 'Responder reclamos',
    pasos: [
      'Abre el reclamo desde la lista.',
      'Cámbialo a «en proceso» mientras lo atienden.',
      'Al terminar, márcalo como resuelto o rechazado, escribe la respuesta y pulsa «Guardar respuesta».',
    ],
    notas: ['Para resolver o rechazar la respuesta es obligatoria.', 'Un reclamo resuelto o rechazado ya no se reabre.'],
  },
  registrar_gasto: {
    titulo: 'Registrar un gasto', ubicacion: 'Módulos → Finanzas → Cuentas', permiso: 'finanzas.editar', permisoNombre: 'Editar finanzas',
    pasos: [
      'Abre «Cuentas» y entra a la cuenta o caja de donde sale el dinero.',
      'Pulsa «Registrar gasto», elige la categoría, el monto, la fecha y la descripción.',
      'Guarda. Si la cuenta no tiene saldo suficiente, el sistema no deja registrarlo.',
    ],
    notas: ['Un movimiento registrado no se borra: se anula con motivo y queda en la bitácora.'],
  },
  cierre_de_cuentas: {
    titulo: 'Registrar el cierre (saldo real) de una cuenta', ubicacion: 'Módulos → Finanzas → Cierre de cuentas', permiso: 'finanzas.editar', permisoNombre: 'Editar finanzas',
    pasos: [
      'Abre «Cierre de cuentas» y pulsa «Registrar saldo».',
      'Elige la cuenta, la fecha de corte (no puede ser futura) y el saldo real que muestra el banco o el arqueo de caja.',
      'Guarda. El sistema compara el saldo en libros con el saldo real registrado y muestra la diferencia.',
    ],
    notas: ['Solo hay un saldo de corte por cuenta y fecha.'],
  },
  conciliar_cuentas: {
    titulo: 'Hacer una conciliación', ubicacion: 'Módulos → Finanzas → Conciliación', permiso: 'finanzas.editar', permisoNombre: 'Editar finanzas',
    pasos: [
      'Abre «Conciliación» y pulsa «Nueva conciliación».',
      'Elige el origen: una cuenta (la caja se concilia sola) o todas las cuentas activas de un banco.',
      'Elige el período y sigue los pasos del asistente: revisa los movimientos, escribe el saldo real y resuelve lo que marque como problema.',
      'Confirma. Si ya existía una conciliación vigente del mismo origen y período, el sistema te pide confirmar que la nueva la reemplaza.',
    ],
    notas: ['Si hay pagos pendientes de verificar en ese origen y período, primero hay que verificarlos.', 'Una conciliación generada no se edita ni se borra; solo se reemplaza.', 'El superadministrador puede consultarlas pero no generarlas.'],
  },
  tarifas_y_catalogos: {
    titulo: 'Sectores, calles, tipos de tarifa y precios', ubicacion: 'Módulos → Catálogos (Sectores, Calles, Tipos de tarifa, Tarifas)', permiso: 'catalogos.editar', permisoNombre: 'Editar catálogos',
    pasos: [
      'Abre «Catálogos» y elige la pestaña: Sectores, Calles, Tipos de tarifa o Tarifas.',
      'Para un sector o una tarifa nueva usa «Nuevo sector» o «Nueva tarifa».',
      'Para cambiar un precio, registra la tarifa nueva con su fecha de inicio: la anterior queda en el historial y no se pierde.',
      'Para dar una tarifa especial a una conexión, usa «Tarifa por conexión» en el menú.',
    ],
    notas: ['Solo puede haber un tipo de tarifa activo por combinación de requisitos (tercera edad, cisterna).'],
  },
  configurar_junta: {
    titulo: 'Configurar la junta y sus reglas de cobro', ubicacion: 'Administración → Configuración de la junta', permiso: 'juntas.editar', permisoNombre: 'Editar la junta',
    pasos: [
      'Abre «Configuración de la junta».',
      'En «Datos de la junta» cambia nombre, dirección, teléfono o correo y pulsa «Guardar datos».',
      'En las reglas de cobro define el día de vencimiento (del 1 al 28), los meses de mora para suspender, el costo de reconexión y el de conexión nueva, y pulsa «Guardar reglas».',
    ],
    notas: ['Los cambios quedan en la bitácora con el valor anterior y el nuevo.'],
  },
  invitar_usuario: {
    titulo: 'Invitar a una persona a la junta', ubicacion: 'Administración → Usuarios → Invitaciones', permiso: 'invitaciones.crear', permisoNombre: 'Crear invitaciones',
    pasos: [
      'Abre «Invitaciones» y pulsa «Invitar usuario».',
      'Escribe el correo de la persona, elige su rol y, si quieres, un mensaje.',
      'Envía. La persona recibe un enlace para crear su cuenta con su DNI y contraseña.',
      'Si no le llegó, puedes reenviar la invitación (hasta 5 veces) o revocarla mientras esté pendiente.',
    ],
    notas: ['Solo puedes asignar roles activos de tu junta y nunca uno con permisos que tú no tienes.', 'El enlace vence; una invitación vencida se puede reemplazar por otra.'],
  },
  roles_y_permisos: {
    titulo: 'Crear roles y decidir qué puede hacer cada uno', ubicacion: 'Administración → Usuarios → Roles y permisos', permiso: 'roles.permisos', permisoNombre: 'Editar permisos de roles',
    pasos: [
      'Abre «Roles y permisos». Para uno nuevo pulsa «Nuevo rol».',
      'Elige el rol y marca o desmarca los permisos por módulo (ver, crear, editar…).',
      'Guarda. Las personas con ese rol tendrán los permisos nuevos al instante.',
      'Para cambiar el rol de una persona, ve a «Miembros de la junta».',
    ],
    notas: ['El rol de administrador siempre conserva los permisos mínimos de administración.', 'No puedes dar permisos que tú no tienes.'],
  },
  consultar_bitacora: {
    titulo: 'Consultar la bitácora', ubicacion: 'Administración → Bitácora', permiso: 'bitacora.ver', permisoNombre: 'Ver bitácora',
    pasos: [
      'Abre «Bitácora».',
      'Filtra por persona, módulo, acción o fechas (hoy, esta semana, este mes o a mano); los filtros se aplican solos.',
      'Abre un registro para ver quién lo hizo, cuándo y qué cambió (antes y ahora).',
    ],
    notas: ['La bitácora no se puede editar ni borrar.'],
  },
  sacar_reportes: {
    titulo: 'Sacar reportes para imprimir o descargar', ubicacion: 'En cada pantalla: Abonados, Conexiones, Suspensiones, Catálogos, Miembros, Invitaciones, Roles, Bitácora, Reclamos', permiso: null, permisoNombre: null,
    pasos: [
      'Abre la pantalla del listado que necesitas y aplica los filtros que quieras.',
      'Pulsa «Reportes» y elige el reporte.',
      'En la hoja del reporte pulsa «Imprimir» o descárgalo.',
    ],
    notas: ['Cada reporte exige el mismo permiso que su pantalla.', 'El DNI sale parcialmente oculto también en los reportes.'],
  },
  informes_financieros: {
    titulo: 'Informes financieros y trimestrales', ubicacion: 'Módulos → Finanzas → Informes', permiso: 'finanzas.ver', permisoNombre: 'Ver finanzas',
    pasos: [
      'Abre «Informes».',
      'Elige el período: verás ingresos, gastos y resultado por mes, los gastos por categoría y la recaudación por concepto.',
      'El informe trimestral muestra saldo inicial, ingresos, gastos y saldo calculado; la diferencia con el saldo real solo aparece en trimestres cerrados con saldo registrado.',
    ],
    notas: ['Si un dato no se puede calcular se muestra «—», nunca un cero inventado.'],
  },
};
