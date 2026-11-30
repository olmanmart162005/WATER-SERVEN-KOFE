import { z } from "zod"

/**
 * Contrato del asistente de IA (Backend/src/modules/ia/ia.schema.ts). Las pruebas de Backend validan sus respuestas con
 * estos mismos esquemas, así que un cambio de un lado rompe la prueba del otro.
 */
const dinero = z.string().regex(/^-?\d+\.\d{2}$/)
const porcentaje = z.string().regex(/^\d{1,3}\.\d$/).nullable()
const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const entero = z.number().int().nonnegative()

export const resumenAbonadosIaSchema = z.object({
  totalAbonados: entero, activos: entero, inactivos: entero, porcentajeActivos: porcentaje, porcentajeInactivos: porcentaje,
  conexiones: z.object({ total: entero, solicitadas: entero, activas: entero, suspendidas: entero, canceladas: entero }),
  fechaCorte: fecha,
})
export const estadoCuentasIaSchema = z.object({
  poblacionEvaluada: entero, alDia: entero, enMora: entero, porcentajeAlDia: porcentaje, porcentajeMora: porcentaje,
  debenSuspenderse: entero, deudaMensualidades: dinero, fechaCorte: fecha,
})
export const recaudacionIaSchema = z.object({
  desde: fecha, hasta: fecha, periodo: z.string(), totalRecaudado: dinero, pagosValidos: entero,
  porMetodo: z.array(z.object({ metodo: z.string(), pagos: entero, total: dinero })), pendientesVerificacion: entero, fechaCorte: fecha,
})

const base = { version: z.string(), argumentos: z.record(z.string(), z.unknown()) }
export const capacidadUsadaIaSchema = z.discriminatedUnion("funcion", [
  z.object({ codigo: z.literal("IA-01"), funcion: z.literal("obtener_resumen_abonados"), ...base, datos: resumenAbonadosIaSchema }),
  z.object({ codigo: z.literal("IA-02"), funcion: z.literal("obtener_estado_cuentas"), ...base, datos: estadoCuentasIaSchema }),
  z.object({ codigo: z.literal("IA-03"), funcion: z.literal("obtener_recaudacion_periodo"), ...base, datos: recaudacionIaSchema }),
])
export type CapacidadUsadaIa = z.infer<typeof capacidadUsadaIaSchema>

export const consultaIaRespuestaSchema = z.object({
  consultaId: z.string(),
  pregunta: z.string(),
  respuesta: z.string(),
  estado: z.enum(["respondida", "sin_datos", "error_datos"]),
  capacidades: z.array(capacidadUsadaIaSchema),
  generadaEn: z.string(),
  modelo: z.string(),
  catalogoVersion: z.string(),
})
export type ConsultaIaRespuesta = z.infer<typeof consultaIaRespuestaSchema>

export const capacidadesIaSchema = z.object({
  catalogoVersion: z.string(),
  proveedorConfigurado: z.boolean(),
  capacidades: z.array(z.object({
    codigo: z.string(), nombre: z.string(), descripcion: z.string(), version: z.string(), funcion: z.string(),
    habilitada: z.boolean(), disponible: z.boolean(), permisos: z.array(z.string()), ejemplos: z.array(z.string()),
  })),
})
export type CapacidadesIa = z.infer<typeof capacidadesIaSchema>
