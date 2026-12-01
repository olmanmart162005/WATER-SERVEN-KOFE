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

const rango = { desde: fecha, hasta: fecha, periodo: z.string() }
const decimal1 = z.string().regex(/^\d+\.\d$/)
const enteroNulo = entero.nullable()

export const resumenReclamosIaSchema = z.object({
  ...rango,
  estados: z.object({ abiertos: entero, enProceso: entero, resueltos: entero, rechazados: entero }),
  pendientesPorCategoria: z.array(z.object({ categoria: z.string(), cantidad: entero })),
  pendientesPorTipo: z.array(z.object({ tipo: z.string(), cantidad: entero })),
  registradosEnPeriodo: entero,
  registradosPorTipo: z.array(z.object({ tipo: z.string(), cantidad: entero })),
  atendidosEnPeriodo: entero, promedioDiasRespuesta: decimal1.nullable(), pendienteMasAntiguoDias: enteroNulo, fechaCorte: fecha,
})
export const pagosPorVerificarIaSchema = z.object({
  pendientes: entero, totalPendiente: dinero, porMetodo: z.array(z.object({ metodo: z.string(), pagos: entero, total: dinero })),
  masAntiguoDias: enteroNulo, masDe7Dias: entero, fechaCorte: fecha,
})
export const resumenSuspensionesIaSchema = z.object({
  ...rango, suspendidasAhora: entero, sinReconectar: entero, activasParaSuspender: entero, mesesParaSuspender: entero,
  suspensionesEnPeriodo: entero, reconexionesEnPeriodo: entero, fechaCorte: fecha,
})
const porCategoriaFinanzas = z.array(z.object({ categoria: z.string(), movimientos: entero, total: dinero }))
export const resumenFinancieroIaSchema = z.object({
  ...rango, cuentas: z.array(z.object({ nombre: z.string(), tipo: z.string(), saldo: dinero })), saldoTotal: dinero,
  ingresos: dinero, egresos: dinero, resultado: dinero, movimientos: entero,
  gastosPorCategoria: porCategoriaFinanzas, ingresosPorCategoria: porCategoriaFinanzas, fechaCorte: fecha,
})
export const estadoConciliacionesIaSchema = z.object({
  total: entero, vigentes: entero, desactualizadas: entero, reemplazadas: entero, conDiferencia: entero,
  ultima: z.object({
    tipoOrigen: z.enum(["cuenta", "banco"]), origen: z.string().nullable(), desde: fecha, hasta: fecha, generadaEl: fecha,
    estado: z.string(), diferenciaTotal: dinero.nullable(), cuadra: z.boolean().nullable(),
  }).nullable(),
  fechaCorte: fecha,
})
export const tarifasYReglasIaSchema = z.object({
  tarifas: z.array(z.object({ tipo: z.string(), terceraEdad: z.boolean(), cisterna: z.boolean(), montoMensual: dinero.nullable(), vigenteDesde: fecha.nullable(), conexiones: entero })),
  conexionesSinTarifa: entero, sectores: entero, calles: entero,
  reglas: z.object({ diaVencimiento: entero, mesesParaSuspender: entero, costoReconexion: dinero, costoConexionNueva: dinero, edadTerceraEdad: entero }).nullable(),
  fechaCorte: fecha,
})
export const resumenUsuariosIaSchema = z.object({
  usuarios: z.object({ total: entero, activos: entero, inactivos: entero, activosSinRol: entero }),
  porRol: z.array(z.object({ rol: z.string(), usuarios: entero })),
  invitaciones: z.object({ pendientes: entero, vencidas: entero, aceptadas: entero, revocadas: entero }).nullable(),
  fechaCorte: fecha,
})
export const actividadBitacoraIaSchema = z.object({
  ...rango, totalEventos: entero, personas: entero, porModulo: z.array(z.object({ modulo: z.string(), eventos: entero })),
  porCategoria: z.object({ sesion: entero, creacion: entero, edicion: entero, anulacion: entero }),
  ultimoEvento: z.string().regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/).nullable(), fechaCorte: fecha,
})
export const guiaUsoIaSchema = z.object({
  tema: z.string(), titulo: z.string(), ubicacion: z.string(), pasos: z.array(z.string()), notas: z.array(z.string()),
  permisoNombre: z.string().nullable(), tienesPermiso: z.boolean(),
})

const base = { version: z.string(), argumentos: z.record(z.string(), z.unknown()) }
export const capacidadUsadaIaSchema = z.discriminatedUnion("funcion", [
  z.object({ codigo: z.literal("IA-01"), funcion: z.literal("obtener_resumen_abonados"), ...base, datos: resumenAbonadosIaSchema }),
  z.object({ codigo: z.literal("IA-02"), funcion: z.literal("obtener_estado_cuentas"), ...base, datos: estadoCuentasIaSchema }),
  z.object({ codigo: z.literal("IA-03"), funcion: z.literal("obtener_recaudacion_periodo"), ...base, datos: recaudacionIaSchema }),
  z.object({ codigo: z.literal("IA-04"), funcion: z.literal("obtener_resumen_reclamos"), ...base, datos: resumenReclamosIaSchema }),
  z.object({ codigo: z.literal("IA-05"), funcion: z.literal("obtener_pagos_por_verificar"), ...base, datos: pagosPorVerificarIaSchema }),
  z.object({ codigo: z.literal("IA-06"), funcion: z.literal("obtener_resumen_suspensiones"), ...base, datos: resumenSuspensionesIaSchema }),
  z.object({ codigo: z.literal("IA-07"), funcion: z.literal("obtener_resumen_financiero"), ...base, datos: resumenFinancieroIaSchema }),
  z.object({ codigo: z.literal("IA-08"), funcion: z.literal("obtener_estado_conciliaciones"), ...base, datos: estadoConciliacionesIaSchema }),
  z.object({ codigo: z.literal("IA-09"), funcion: z.literal("obtener_tarifas_y_reglas"), ...base, datos: tarifasYReglasIaSchema }),
  z.object({ codigo: z.literal("IA-10"), funcion: z.literal("obtener_resumen_usuarios"), ...base, datos: resumenUsuariosIaSchema }),
  z.object({ codigo: z.literal("IA-11"), funcion: z.literal("obtener_actividad_bitacora"), ...base, datos: actividadBitacoraIaSchema }),
  z.object({ codigo: z.literal("IA-12"), funcion: z.literal("obtener_guia_de_uso"), ...base, datos: guiaUsoIaSchema }),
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
