import { z } from 'zod';
import { temasGuia } from './ia.guia.js';

/**
 * Catálogo versionado de capacidades del asistente de IA (lista cerrada, solo lectura).
 *
 * Cada capacidad es una función controlada del backend: el modelo solo puede pedir que se ejecute una de estas
 * funciones con argumentos que se validan aquí con Zod (estrictos: un campo desconocido se rechaza). El modelo
 * nunca escribe SQL ni recibe herramientas de escritura. Cambiar una capacidad o sus argumentos sube la versión.
 */
export const IA_CATALOGO_VERSION = '2.0.0';

/**
 * Acceso: cualquier cuenta activa de la junta, incluido el superadministrador (decisión del responsable, 2026-11-30).
 * Cada capacidad exige el permiso del dato que expone: nadie ve por la IA lo que no ve en su pantalla.
 */

export const periodosPredefinidos = ['hoy', 'ayer', 'esta_semana', 'semana_pasada', 'este_mes', 'mes_anterior', 'este_anio', 'anio_anterior'] as const;
export type PeriodoPredefinido = typeof periodosPredefinidos[number];

const fechaCivil = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha en formato AAAA-MM-DD')
  .refine((v) => { const d = new Date(`${v}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v; }, 'Fecha inexistente');

export const sinArgumentos = z.strictObject({});
export const argumentosRecaudacion = z.strictObject({
  periodo: z.enum(periodosPredefinidos).optional(),
  desde: fechaCivil.optional(),
  hasta: fechaCivil.optional(),
}).superRefine((a, ctx) => {
  const rango = a.desde !== undefined || a.hasta !== undefined;
  if (a.periodo !== undefined && rango) ctx.addIssue({ code: 'custom', message: 'Use un período predefinido o un rango desde/hasta, no ambos' });
  else if (a.periodo === undefined && !(a.desde !== undefined && a.hasta !== undefined)) ctx.addIssue({ code: 'custom', message: 'Indique un período predefinido o ambas fechas desde y hasta' });
  else if (a.desde !== undefined && a.hasta !== undefined && a.desde > a.hasta) ctx.addIssue({ code: 'custom', path: ['desde'], message: 'La fecha inicial es posterior a la final' });
});
export type ArgumentosRecaudacion = z.infer<typeof argumentosRecaudacion>;

/** Período opcional (IA-04, IA-06, IA-07, IA-11): sin período se usa «este_mes»; con rango, ambas fechas. */
export const argumentosPeriodoOpcional = z.strictObject({
  periodo: z.enum(periodosPredefinidos).optional(),
  desde: fechaCivil.optional(),
  hasta: fechaCivil.optional(),
}).superRefine((a, ctx) => {
  const rango = a.desde !== undefined || a.hasta !== undefined;
  if (a.periodo !== undefined && rango) ctx.addIssue({ code: 'custom', message: 'Use un período predefinido o un rango desde/hasta, no ambos' });
  else if (rango && !(a.desde !== undefined && a.hasta !== undefined)) ctx.addIssue({ code: 'custom', message: 'Indique ambas fechas desde y hasta' });
  else if (a.desde !== undefined && a.hasta !== undefined && a.desde > a.hasta) ctx.addIssue({ code: 'custom', path: ['desde'], message: 'La fecha inicial es posterior a la final' });
});
export type ArgumentosPeriodoOpcional = z.infer<typeof argumentosPeriodoOpcional>;

export const argumentosGuia = z.strictObject({ tema: z.enum(temasGuia) });
export type ArgumentosGuia = z.infer<typeof argumentosGuia>;

const esquemaPeriodo = (sinPeriodo: string) => ({
  type: 'object', additionalProperties: false,
  properties: {
    periodo: { type: 'string', enum: [...periodosPredefinidos], description: `Período relativo a hoy. No lo combine con desde/hasta. ${sinPeriodo}` },
    desde: { type: 'string', description: 'Fecha inicial AAAA-MM-DD (incluida). Solo junto con hasta.' },
    hasta: { type: 'string', description: 'Fecha final AAAA-MM-DD (incluida), no futura. Solo junto con desde.' },
  },
});
const sinArgumentosJson = { type: 'object', properties: {}, additionalProperties: false };

export type CodigoCapacidad = 'IA-01' | 'IA-02' | 'IA-03' | 'IA-04' | 'IA-05' | 'IA-06' | 'IA-07' | 'IA-08' | 'IA-09' | 'IA-10' | 'IA-11' | 'IA-12';
export type FuncionCapacidad = 'obtener_resumen_abonados' | 'obtener_estado_cuentas' | 'obtener_recaudacion_periodo'
  | 'obtener_resumen_reclamos' | 'obtener_pagos_por_verificar' | 'obtener_resumen_suspensiones' | 'obtener_resumen_financiero'
  | 'obtener_estado_conciliaciones' | 'obtener_tarifas_y_reglas' | 'obtener_resumen_usuarios' | 'obtener_actividad_bitacora' | 'obtener_guia_de_uso';

export type Capacidad = {
  codigo: CodigoCapacidad;
  nombre: string;
  descripcion: string;
  version: string;
  /** Habilitada por defecto; se apaga con IA_CAPACIDADES_DESHABILITADAS (lista de códigos). */
  habilitadaPorDefecto: boolean;
  /** Permisos del dato que expone; se exigen todos. Lista vacía: no expone datos (IA-12). */
  permisos: readonly string[];
  /** Secciones extra que solo se incluyen si la cuenta tiene ese permiso; sin él, la sección va en null. */
  permisosOpcionales?: Readonly<Record<string, string>>;
  funcion: FuncionCapacidad;
  argumentos: z.ZodType;
  /** Esquema JSON que recibe el modelo; la validación real es la de Zod. */
  esquemaJson: Record<string, unknown>;
  ejemplos: readonly string[];
};

export const capacidades: readonly Capacidad[] = [
  {
    codigo: 'IA-01', nombre: 'Resumen de abonados', version: '1.0.0', habilitadaPorDefecto: true,
    descripcion: 'Total de abonados registrados en la junta, activos, inactivos, porcentaje de actividad y conexiones por estado.',
    permisos: ['abonados.ver'], funcion: 'obtener_resumen_abonados', argumentos: sinArgumentos,
    esquemaJson: { type: 'object', properties: {}, additionalProperties: false },
    ejemplos: [
      '¿Cuántos abonados tenemos registrados?', 'Dame un resumen de los abonados.', '¿Cuántos usuarios están activos?',
      '¿Cuántos abonados están inactivos?', '¿Qué porcentaje de abonados se encuentra activo?',
      '¿Cuál es la distribución de abonados por estado?', '¿Cuál es el total de conexiones registradas?',
      'Muéstrame un resumen general de nuestra población de abonados.', '¿Cuánta gente tiene servicio en la junta?',
      '¿Cuántos clientes hay dados de baja?', '¿Cuántas conexiones están suspendidas?', 'Padrón de abonados',
    ],
  },
  {
    codigo: 'IA-02', nombre: 'Estado de cuentas', version: '1.0.0', habilitadaPorDefecto: true,
    descripcion: 'Cuentas (conexiones activas o suspendidas) al día y en mora a la fecha de hoy, con la misma regla de morosidad del sistema: mensualidades vencidas sin pagar.',
    permisos: ['cobros.ver'], funcion: 'obtener_estado_cuentas', argumentos: sinArgumentos,
    esquemaJson: { type: 'object', properties: {}, additionalProperties: false },
    ejemplos: [
      '¿Cuántas cuentas están al día?', '¿Cuántos abonados tienen mora?', '¿Cuál es el estado general de las cuentas?',
      '¿Cuántas personas deben el servicio de agua?', '¿Cuántas cuentas están pendientes de pago?',
      '¿Qué porcentaje de abonados está en mora?', 'Dame un resumen de las cuentas pendientes.',
      '¿Cómo está la situación de morosidad de nuestra junta?', '¿Cuánto nos deben en mensualidades?',
      '¿Cuántos morosos hay?', '¿Quiénes deberían suspenderse por mora?', '¿Cuántos están atrasados con el pago?',
    ],
  },
  {
    codigo: 'IA-03', nombre: 'Recaudación por período', version: '1.0.0', habilitadaPorDefecto: true,
    descripcion: 'Dinero recaudado en un período con pagos válidos (registrados, no anulados y no rechazados en la verificación), por fecha de pago civil de Honduras.',
    permisos: ['cobros.ver'], funcion: 'obtener_recaudacion_periodo', argumentos: argumentosRecaudacion,
    esquemaJson: {
      type: 'object', additionalProperties: false,
      properties: {
        periodo: { type: 'string', enum: [...periodosPredefinidos], description: 'Período relativo a hoy. Úselo cuando la pregunta lo nombra (este mes, ayer, la semana pasada...). No lo combine con desde/hasta.' },
        desde: { type: 'string', description: 'Fecha inicial AAAA-MM-DD (incluida). Solo junto con hasta.' },
        hasta: { type: 'string', description: 'Fecha final AAAA-MM-DD (incluida), no futura. Solo junto con desde.' },
      },
    },
    ejemplos: [
      '¿Cuánto hemos recaudado este mes?', '¿Cuánto dinero se recaudó durante este año?', '¿Cuánto recaudamos ayer?',
      '¿Cuánto dinero ingresó durante la semana pasada?', '¿Cuál fue la recaudación del mes anterior?',
      '¿Cuánto se recaudó entre el 1 y el 30 de octubre?', 'Dame un resumen de la recaudación de este período.',
      '¿Cuáles fueron los ingresos totales durante las fechas indicadas?', '¿Cuánto cobramos hoy?',
      '¿Cuántos pagos recibimos el mes pasado?', '¿Cuánto entró en caja el año pasado?',
    ],
  },
  {
    codigo: 'IA-04', nombre: 'Reclamos y solicitudes', version: '1.0.0', habilitadaPorDefecto: true,
    descripcion: 'Reclamos, solicitudes y consultas de la junta: cuántos están abiertos o en proceso (por categoría y tipo), cuántos se resolvieron o rechazaron, cuántos se registraron y atendieron en el período, días promedio de respuesta y antigüedad del pendiente más viejo. Sin descripciones ni nombres.',
    permisos: ['reclamos.ver'], funcion: 'obtener_resumen_reclamos', argumentos: argumentosPeriodoOpcional,
    esquemaJson: esquemaPeriodo('Si la pregunta no nombra período, omítalo: se usa el mes actual para lo registrado y atendido; lo pendiente siempre es a hoy.'),
    ejemplos: [
      '¿Cuántos reclamos hay abiertos?', '¿Cuántos reclamos están pendientes de atender?', '¿Cuántas fugas reportaron este mes?',
      '¿Cuánto tardamos en responder los reclamos?', '¿Cuántos reclamos se resolvieron el mes pasado?', '¿Hay solicitudes sin responder?',
      '¿Cuál es el reclamo pendiente más antiguo?', 'Dame un resumen de los reclamos.', '¿Cuántas quejas por falta de agua hay?',
      '¿Cuántas consultas recibimos esta semana?', '¿Qué tipo de reclamo es el más común?',
    ],
  },
  {
    codigo: 'IA-05', nombre: 'Pagos por verificar', version: '1.0.0', habilitadaPorDefecto: true,
    descripcion: 'Pagos por transferencia, depósito o cheque que esperan verificación a hoy: cantidad, monto total, desglose por método, días del más antiguo y cuántos llevan más de 7 días. Sin números de recibo ni referencias.',
    permisos: ['cobros.ver'], funcion: 'obtener_pagos_por_verificar', argumentos: sinArgumentos, esquemaJson: sinArgumentosJson,
    ejemplos: [
      '¿Cuántas transferencias faltan por aprobar?', '¿Hay pagos pendientes de verificar?', '¿Cuánto dinero está sin verificar?',
      '¿Cuántos depósitos tenemos por revisar?', '¿Desde cuándo está esperando el pago más antiguo?', '¿Hay pagos atrasados en la verificación?',
      'Resumen de verificación de pagos', '¿Cuánto falta por confirmar con el banco?', '¿Cuántos cheques faltan por verificar?',
      '¿Qué pagos bloquean la conciliación?', '¿Cuántos pagos llevan más de una semana sin verificar?',
    ],
  },
  {
    codigo: 'IA-06', nombre: 'Suspensiones y reconexiones', version: '1.0.0', habilitadaPorDefecto: true,
    descripcion: 'Conexiones suspendidas ahora, suspensiones abiertas, cuántas conexiones activas ya alcanzan el umbral de suspensión, meses de mora que fija la junta, y suspensiones y reconexiones hechas en el período.',
    permisos: ['cobros.ver'], funcion: 'obtener_resumen_suspensiones', argumentos: argumentosPeriodoOpcional,
    esquemaJson: esquemaPeriodo('Si la pregunta no nombra período, omítalo: se usa el mes actual para las suspensiones y reconexiones hechas; lo actual siempre es a hoy.'),
    ejemplos: [
      '¿Cuántas conexiones están suspendidas?', '¿Cuántas suspensiones hicimos este mes?', '¿Cuántos se reconectaron la semana pasada?',
      '¿Cuántas conexiones toca suspender?', '¿Con cuántos meses de mora se suspende?', 'Resumen de suspensiones y reconexiones',
      '¿Cuántos cortes de servicio hubo este año?', '¿Cuántos siguen sin reconectar?', '¿Cuántas reconexiones hubo el mes anterior?',
      '¿A cuántos les cortamos el agua?', '¿Cuántos recuperaron el servicio?',
    ],
  },
  {
    codigo: 'IA-07', nombre: 'Resumen financiero', version: '1.0.0', habilitadaPorDefecto: true,
    descripcion: 'Saldo actual de cada cuenta activa (banco o caja) y saldo total; ingresos, gastos y resultado del período según los movimientos registrados; gastos e ingresos por categoría.',
    permisos: ['finanzas.ver'], funcion: 'obtener_resumen_financiero', argumentos: argumentosPeriodoOpcional,
    esquemaJson: esquemaPeriodo('Si la pregunta no nombra período, omítalo: se usa el mes actual para ingresos y gastos; los saldos siempre son a hoy.'),
    ejemplos: [
      '¿Cuánto dinero hay en caja?', '¿Cuál es el saldo de las cuentas?', '¿Cuánto gastamos este mes?', '¿En qué se gastó más el mes pasado?',
      '¿Cuáles fueron los ingresos y egresos de este año?', '¿Tuvimos ganancia o pérdida este mes?', 'Dame el resumen financiero del trimestre.',
      '¿Cuánto tenemos en el banco?', '¿Cuánto se pagó en reparaciones?', '¿Cuál es el resultado neto del mes anterior?', 'Estado de las finanzas',
    ],
  },
  {
    codigo: 'IA-08', nombre: 'Estado de las conciliaciones', version: '1.0.0', habilitadaPorDefecto: true,
    descripcion: 'Conciliaciones de la junta: cuántas hay vigentes, desactualizadas (hubo cambios después) o reemplazadas, cuántas tienen diferencia, y los datos de la última generada (origen, período, estado y si cuadró).',
    permisos: ['finanzas.ver'], funcion: 'obtener_estado_conciliaciones', argumentos: sinArgumentos, esquemaJson: sinArgumentosJson,
    ejemplos: [
      '¿Cuándo fue la última conciliación?', '¿Cuadró la última conciliación?', '¿Hay conciliaciones desactualizadas?',
      '¿Cuántas conciliaciones tienen diferencia?', '¿Está al día la conciliación del banco?', 'Estado de las conciliaciones',
      '¿Qué período cubre la última conciliación?', '¿Hay que rehacer alguna conciliación?', '¿Cuántas conciliaciones se han hecho?',
      '¿La caja está conciliada?', '¿Hubo diferencias en la conciliación?',
    ],
  },
  {
    codigo: 'IA-09', nombre: 'Tarifas y reglas de la junta', version: '1.0.0', habilitadaPorDefecto: true,
    descripcion: 'Tipos de tarifa activos con su precio mensual vigente y cuántas conexiones activas o suspendidas la usan; cantidad de sectores y calles activos; y, si el rol puede ver la configuración, las reglas: día de vencimiento, meses de mora para suspender, costo de reconexión, costo de conexión nueva y edad de tercera edad.',
    permisos: ['catalogos.ver'], permisosOpcionales: { reglas: 'juntas.ver' }, funcion: 'obtener_tarifas_y_reglas', argumentos: sinArgumentos, esquemaJson: sinArgumentosJson,
    ejemplos: [
      '¿Cuánto cuesta la mensualidad?', '¿Qué tarifas tenemos?', '¿Cuánto cuesta reconectar?', '¿Qué día vence el pago?',
      '¿Con cuántos meses de mora se suspende el servicio?', '¿Cuánto cuesta una conexión nueva?', '¿Cuántas conexiones pagan tarifa de tercera edad?',
      '¿Cuántos sectores y calles tenemos?', '¿Cuál es la tarifa con cisterna?', '¿Cuáles son las reglas de cobro de la junta?', '¿A partir de qué edad es tercera edad?',
    ],
  },
  {
    codigo: 'IA-10', nombre: 'Usuarios y roles', version: '1.0.0', habilitadaPorDefecto: true,
    descripcion: 'Cuentas de la junta (activas e inactivas), cuántas personas hay en cada rol activo y cuántas no tienen rol; y, si el rol puede ver invitaciones, cuántas están pendientes, vencidas, aceptadas o revocadas. Solo conteos, sin nombres ni correos.',
    permisos: ['usuarios.ver'], permisosOpcionales: { invitaciones: 'invitaciones.ver' }, funcion: 'obtener_resumen_usuarios', argumentos: sinArgumentos, esquemaJson: sinArgumentosJson,
    ejemplos: [
      '¿Cuántos usuarios tiene la junta?', '¿Cuántos tesoreros hay?', '¿Cuántas personas hay en cada rol?', '¿Hay cuentas inactivas?',
      '¿Cuántas invitaciones están pendientes?', '¿Cuántas invitaciones vencieron?', '¿Hay usuarios sin rol?', 'Resumen de usuarios y roles',
      '¿Cuántos miembros tiene la directiva en el sistema?', '¿Cuántas invitaciones se aceptaron?', '¿Cuántos administradores hay?',
    ],
  },
  {
    codigo: 'IA-11', nombre: 'Actividad registrada en la bitácora', version: '1.0.0', habilitadaPorDefecto: true,
    descripcion: 'Actividad de la junta en la bitácora durante el período: total de eventos, cuántas personas distintas actuaron, eventos por módulo y por tipo de acción (sesión, creación, edición, anulación) y fecha del último evento. Sin nombres; el detalle de quién hizo qué está en la pantalla Bitácora.',
    permisos: ['bitacora.ver'], funcion: 'obtener_actividad_bitacora', argumentos: argumentosPeriodoOpcional,
    esquemaJson: esquemaPeriodo('Si la pregunta no nombra período, omítalo: se usa el mes actual.'),
    ejemplos: [
      '¿Cuánta actividad hubo hoy en el sistema?', '¿Cuántas anulaciones se hicieron este mes?', '¿En qué módulo se trabajó más esta semana?',
      '¿Cuántas personas usaron el sistema este mes?', '¿Cuándo fue el último movimiento registrado?', 'Resumen de la bitácora',
      '¿Cuántos cambios se hicieron en cobros el mes pasado?', '¿Cuántos inicios de sesión hubo ayer?', '¿Hubo ediciones en finanzas esta semana?',
      '¿Cuántos registros nuevos se crearon este año?', '¿Qué tanto se ha usado el sistema?',
    ],
  },
  {
    codigo: 'IA-12', nombre: 'Guía de uso del sistema', version: '1.1.0', habilitadaPorDefecto: true,
    descripcion: 'Pasos para hacer una tarea en el sistema (dónde está en el menú, qué botón usar, qué permiso exige y si la cuenta lo tiene). No consulta datos de la junta. Úsala SIEMPRE que el usuario pregunte cómo o dónde hacer algo, y también cuando ordene hacer o cambiar algo (anular, cobrar, registrar, suspender, reconectar, invitar, generar…): el asistente no ejecuta acciones, así que responde con estos pasos. Es la única fuente válida de menús y botones.',
    permisos: [], funcion: 'obtener_guia_de_uso', argumentos: argumentosGuia,
    esquemaJson: { type: 'object', additionalProperties: false, required: ['tema'], properties: { tema: { type: 'string', enum: [...temasGuia], description: 'Tarea sobre la que pregunta el usuario.' } } },
    ejemplos: [
      '¿Cómo registro un pago?', 'Anula el último pago', 'Suspende la conexión A-12', '¿Cómo apruebo una transferencia?',
      '¿Cómo genero las mensualidades?', '¿Cómo cobro en la caja?', '¿Cómo suspendo una conexión?', '¿Cómo reconecto a un abonado?', '¿Cómo registro un reclamo?', '¿Cómo invito a alguien a la junta?',
      '¿Cómo cambio la tarifa?', '¿Cómo hago una conciliación?', '¿Cómo saco un reporte?', '¿Cómo recupero mi contraseña?', '¿Cómo registro un gasto?',
    ],
  },
];

export function capacidadPorFuncion(nombre: string): Capacidad | undefined {
  return capacidades.find((c) => c.funcion === nombre);
}

export function capacidadHabilitada(capacidad: Capacidad, deshabilitadas: readonly string[]): boolean {
  return capacidad.habilitadaPorDefecto && !deshabilitadas.includes(capacidad.codigo);
}
