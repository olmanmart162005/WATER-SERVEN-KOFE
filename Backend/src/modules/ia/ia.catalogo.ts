import { z } from 'zod';

/**
 * Catálogo versionado de capacidades del asistente de IA (lista cerrada, solo lectura).
 *
 * Cada capacidad es una función controlada del backend: el modelo solo puede pedir que se ejecute una de estas
 * funciones con argumentos que se validan aquí con Zod (estrictos: un campo desconocido se rechaza). El modelo
 * nunca escribe SQL ni recibe herramientas de escritura. Cambiar una capacidad o sus argumentos sube la versión.
 */
export const IA_CATALOGO_VERSION = '1.0.0';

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

export type CodigoCapacidad = 'IA-01' | 'IA-02' | 'IA-03';
export type FuncionCapacidad = 'obtener_resumen_abonados' | 'obtener_estado_cuentas' | 'obtener_recaudacion_periodo';

export type Capacidad = {
  codigo: CodigoCapacidad;
  nombre: string;
  descripcion: string;
  version: string;
  /** Habilitada por defecto; se apaga con IA_CAPACIDADES_DESHABILITADAS (lista de códigos). */
  habilitadaPorDefecto: boolean;
  /** Permisos del dato que expone; se exigen todos. */
  permisos: readonly string[];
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
];

export function capacidadPorFuncion(nombre: string): Capacidad | undefined {
  return capacidades.find((c) => c.funcion === nombre);
}

export function capacidadHabilitada(capacidad: Capacidad, deshabilitadas: readonly string[]): boolean {
  return capacidad.habilitadaPorDefecto && !deshabilitadas.includes(capacidad.codigo);
}
