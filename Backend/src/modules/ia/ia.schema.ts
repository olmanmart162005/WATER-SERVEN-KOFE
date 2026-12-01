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

const rango = { desde: fecha, hasta: fecha, periodo: z.string() };
const decimal1 = z.string().regex(/^\d+\.\d$/);
const enteroNulo = entero.nullable();

export const resumenReclamosSchema = z.object({
  ...rango,
  estados: z.object({ abiertos: entero, enProceso: entero, resueltos: entero, rechazados: entero }),
  pendientesPorCategoria: z.array(z.object({ categoria: z.string(), cantidad: entero })),
  pendientesPorTipo: z.array(z.object({ tipo: z.string(), cantidad: entero })),
  registradosEnPeriodo: entero,
  registradosPorTipo: z.array(z.object({ tipo: z.string(), cantidad: entero })),
  atendidosEnPeriodo: entero, promedioDiasRespuesta: decimal1.nullable(), pendienteMasAntiguoDias: enteroNulo, fechaCorte: fecha,
});
export const pagosPorVerificarSchema = z.object({
  pendientes: entero, totalPendiente: dinero, porMetodo: z.array(z.object({ metodo: z.string(), pagos: entero, total: dinero })),
  masAntiguoDias: enteroNulo, masDe7Dias: entero, fechaCorte: fecha,
});
export const resumenSuspensionesSchema = z.object({
  ...rango, suspendidasAhora: entero, sinReconectar: entero, activasParaSuspender: entero, mesesParaSuspender: entero,
  suspensionesEnPeriodo: entero, reconexionesEnPeriodo: entero, fechaCorte: fecha,
});
const porCategoriaFinanzas = z.array(z.object({ categoria: z.string(), movimientos: entero, total: dinero }));
export const resumenFinancieroSchema = z.object({
  ...rango, cuentas: z.array(z.object({ nombre: z.string(), tipo: z.string(), saldo: dinero })), saldoTotal: dinero,
  ingresos: dinero, egresos: dinero, resultado: dinero, movimientos: entero,
  gastosPorCategoria: porCategoriaFinanzas, ingresosPorCategoria: porCategoriaFinanzas, fechaCorte: fecha,
});
export const estadoConciliacionesSchema = z.object({
  total: entero, vigentes: entero, desactualizadas: entero, reemplazadas: entero, conDiferencia: entero,
  ultima: z.object({
    tipoOrigen: z.enum(['cuenta', 'banco']), origen: z.string().nullable(), desde: fecha, hasta: fecha, generadaEl: fecha,
    estado: z.string(), diferenciaTotal: dinero.nullable(), cuadra: z.boolean().nullable(),
  }).nullable(),
  fechaCorte: fecha,
});
export const tarifasYReglasSchema = z.object({
  tarifas: z.array(z.object({ tipo: z.string(), terceraEdad: z.boolean(), cisterna: z.boolean(), montoMensual: dinero.nullable(), vigenteDesde: fecha.nullable(), conexiones: entero })),
  conexionesSinTarifa: entero, sectores: entero, calles: entero,
  reglas: z.object({ diaVencimiento: entero, mesesParaSuspender: entero, costoReconexion: dinero, costoConexionNueva: dinero, edadTerceraEdad: entero }).nullable(),
  fechaCorte: fecha,
});
export const resumenUsuariosSchema = z.object({
  usuarios: z.object({ total: entero, activos: entero, inactivos: entero, activosSinRol: entero }),
  porRol: z.array(z.object({ rol: z.string(), usuarios: entero })),
  invitaciones: z.object({ pendientes: entero, vencidas: entero, aceptadas: entero, revocadas: entero }).nullable(),
  fechaCorte: fecha,
});
export const actividadBitacoraSchema = z.object({
  ...rango, totalEventos: entero, personas: entero, porModulo: z.array(z.object({ modulo: z.string(), eventos: entero })),
  porCategoria: z.object({ sesion: entero, creacion: entero, edicion: entero, anulacion: entero }),
  ultimoEvento: z.string().regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/).nullable(), fechaCorte: fecha,
});
export const guiaUsoSchema = z.object({
  tema: z.string(), titulo: z.string(), ubicacion: z.string(), pasos: z.array(z.string()), notas: z.array(z.string()),
  permisoNombre: z.string().nullable(), tienesPermiso: z.boolean(),
});

const base = { version: z.string(), argumentos: z.record(z.string(), z.unknown()) };
export const capacidadUsadaSchema = z.discriminatedUnion('funcion', [
  z.object({ codigo: z.literal('IA-01'), funcion: z.literal('obtener_resumen_abonados'), ...base, datos: resumenAbonadosSchema }),
  z.object({ codigo: z.literal('IA-02'), funcion: z.literal('obtener_estado_cuentas'), ...base, datos: estadoCuentasSchema }),
  z.object({ codigo: z.literal('IA-03'), funcion: z.literal('obtener_recaudacion_periodo'), ...base, datos: recaudacionSchema }),
  z.object({ codigo: z.literal('IA-04'), funcion: z.literal('obtener_resumen_reclamos'), ...base, datos: resumenReclamosSchema }),
  z.object({ codigo: z.literal('IA-05'), funcion: z.literal('obtener_pagos_por_verificar'), ...base, datos: pagosPorVerificarSchema }),
  z.object({ codigo: z.literal('IA-06'), funcion: z.literal('obtener_resumen_suspensiones'), ...base, datos: resumenSuspensionesSchema }),
  z.object({ codigo: z.literal('IA-07'), funcion: z.literal('obtener_resumen_financiero'), ...base, datos: resumenFinancieroSchema }),
  z.object({ codigo: z.literal('IA-08'), funcion: z.literal('obtener_estado_conciliaciones'), ...base, datos: estadoConciliacionesSchema }),
  z.object({ codigo: z.literal('IA-09'), funcion: z.literal('obtener_tarifas_y_reglas'), ...base, datos: tarifasYReglasSchema }),
  z.object({ codigo: z.literal('IA-10'), funcion: z.literal('obtener_resumen_usuarios'), ...base, datos: resumenUsuariosSchema }),
  z.object({ codigo: z.literal('IA-11'), funcion: z.literal('obtener_actividad_bitacora'), ...base, datos: actividadBitacoraSchema }),
  z.object({ codigo: z.literal('IA-12'), funcion: z.literal('obtener_guia_de_uso'), ...base, datos: guiaUsoSchema }),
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
