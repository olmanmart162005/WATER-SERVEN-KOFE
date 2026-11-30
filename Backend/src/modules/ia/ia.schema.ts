import { z } from 'zod';

const dinero = z.string().regex(/^-?\d+\.\d{2}$/, 'Importe decimal con dos decimales');
const porcentaje = z.string().regex(/^\d{1,3}\.\d$/).nullable();
const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const entero = z.number().int().nonnegative();

/** Pregunta y contexto. El historial es solo texto: no lleva datos, permisos ni identificadores de junta. */
export const consultaInput = z.strictObject({
  pregunta: z.string().trim().min(2, 'Escriba una pregunta').max(500, 'La pregunta no puede superar 500 caracteres'),
  historial: z.array(z.strictObject({ rol: z.enum(['usuario', 'asistente']), texto: z.string().trim().min(1).max(2000) })).max(12).optional(),
});
export type ConsultaInput = z.infer<typeof consultaInput>;

export const resumenAbonadosSchema = z.object({
  totalAbonados: entero, activos: entero, inactivos: entero, porcentajeActivos: porcentaje, porcentajeInactivos: porcentaje,
  conexiones: z.object({ total: entero, solicitadas: entero, activas: entero, suspendidas: entero, canceladas: entero }),
  fechaCorte: fecha,
});
export const estadoCuentasSchema = z.object({
  poblacionEvaluada: entero, alDia: entero, enMora: entero, porcentajeAlDia: porcentaje, porcentajeMora: porcentaje,
  debenSuspenderse: entero, deudaMensualidades: dinero, fechaCorte: fecha,
});
export const recaudacionSchema = z.object({
  desde: fecha, hasta: fecha, periodo: z.string(), totalRecaudado: dinero, pagosValidos: entero,
  porMetodo: z.array(z.object({ metodo: z.string(), pagos: entero, total: dinero })), pendientesVerificacion: entero, fechaCorte: fecha,
});

const base = { version: z.string(), argumentos: z.record(z.string(), z.unknown()) };
export const capacidadUsadaSchema = z.discriminatedUnion('funcion', [
  z.object({ codigo: z.literal('IA-01'), funcion: z.literal('obtener_resumen_abonados'), ...base, datos: resumenAbonadosSchema }),
  z.object({ codigo: z.literal('IA-02'), funcion: z.literal('obtener_estado_cuentas'), ...base, datos: estadoCuentasSchema }),
  z.object({ codigo: z.literal('IA-03'), funcion: z.literal('obtener_recaudacion_periodo'), ...base, datos: recaudacionSchema }),
]);

export const consultaResponse = z.object({
  consultaId: z.uuid(),
  pregunta: z.string(),
  respuesta: z.string(),
  /** respondida: con datos verificados · sin_datos: aclaración o fuera de alcance, sin consultar · error_datos: no se pudo verificar. */
  estado: z.enum(['respondida', 'sin_datos', 'error_datos']),
  capacidades: z.array(capacidadUsadaSchema),
  generadaEn: z.iso.datetime({ offset: true }),
  modelo: z.string(),
  catalogoVersion: z.string(),
});
export type ConsultaResponse = z.infer<typeof consultaResponse>;

export const capacidadesResponse = z.object({
  catalogoVersion: z.string(),
  proveedorConfigurado: z.boolean(),
  capacidades: z.array(z.object({
    codigo: z.string(), nombre: z.string(), descripcion: z.string(), version: z.string(), funcion: z.string(),
    habilitada: z.boolean(), disponible: z.boolean(), permisos: z.array(z.string()), ejemplos: z.array(z.string()),
  })),
});
