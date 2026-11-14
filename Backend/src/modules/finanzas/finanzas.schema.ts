import { z } from 'zod';

export const resourceId = z.coerce.number().int().positive().max(2147483647);

// Decimal/dinero con máximo 12 enteros y 2 decimales
export const moneySchema = z.union([
  z.string().trim().regex(/^-?\d{1,12}(\.\d{1,2})?$/, 'Importe no valido'),
  z.number().refine(n => n === Number(n.toFixed(2)), 'Maximo dos decimales'),
]).transform(v => Number(v).toFixed(2));

export const positiveMoneySchema = z.union([
  z.string().trim().regex(/^\d{1,10}(\.\d{1,2})?$/, 'Importe no valido'),
  z.number().min(0.01).max(9999999999.99).refine(n => n === Number(n.toFixed(2)), 'Maximo dos decimales'),
]).transform(v => Number(v).toFixed(2)).refine(v => Number(v) > 0, 'El monto debe ser mayor que cero');

export const dateSchema = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha debe ser YYYY-MM-DD');

const notEmpty = (v: object) => Object.keys(v).length > 0;

// ==========================================
// 1. Categorías Financieras
// ==========================================
export const categoriaTipoEnum = z.enum(['ingreso', 'egreso']);
export const categoriaEstadoEnum = z.enum(['activo', 'inactivo']);

export const createCategoriaSchema = z.strictObject({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(80, 'Maximo 80 caracteres'),
  tipo: categoriaTipoEnum,
  descripcion: z.string().trim().max(250, 'Maximo 250 caracteres').nullable().optional(),
  activo: z.boolean().optional(),
});

export const updateCategoriaSchema = z.strictObject({
  nombre: z.string().trim().min(1).max(80).optional(),
  tipo: categoriaTipoEnum.optional(),
  descripcion: z.string().trim().max(250).nullable().optional(),
  activo: z.boolean().optional(),
}).refine(notEmpty, 'Indique al menos un cambio');

export const queryCategoriasSchema = z.strictObject({
  tipo: categoriaTipoEnum.optional(),
  activo: z.preprocess(v => v === 'true' ? true : v === 'false' ? false : v, z.boolean().optional()),
});

export const categoriaResponseSchema = z.object({
  categoriaId: z.number(),
  nombre: z.string(),
  tipo: categoriaTipoEnum,
  descripcion: z.string().nullable(),
  activo: z.boolean(),
});

// ==========================================
// 2. Cuentas Bancarias y Cajas
// ==========================================
export const cuentaTipoEnum = z.enum(['ahorro', 'corriente', 'caja']);
export const cuentaEstadoEnum = z.enum(['activo', 'inactivo']);

export const createCuentaSchema = z.strictObject({
  juntaId: resourceId.optional(),
  alias: z.string().trim().min(1, 'El alias es obligatorio').max(60, 'Maximo 60 caracteres'),
  tipo: cuentaTipoEnum.default('ahorro'),
  banco: z.string().trim().min(1, 'El banco no puede estar vacio').max(80, 'Maximo 80 caracteres').nullable().optional(),
  numeroCuenta: z.string().trim().min(1, 'El numero de cuenta no puede estar vacio').max(30, 'Maximo 30 caracteres').nullable().optional(),
  saldoInicial: moneySchema.default('0.00'),
  activo: z.boolean().optional(),
}).refine(data => {
  if (data.tipo === 'caja') return true;
  return Boolean(data.banco && data.banco.trim() !== '' && data.numeroCuenta && data.numeroCuenta.trim() !== '');
}, {
  message: 'Las cuentas bancarias (ahorro o corriente) requieren banco y numero de cuenta',
  path: ['banco'],
});

export const updateCuentaSchema = z.strictObject({
  alias: z.string().trim().min(1).max(60).optional(),
  tipo: cuentaTipoEnum.optional(),
  banco: z.string().trim().min(1).max(80).nullable().optional(),
  numeroCuenta: z.string().trim().min(1).max(30).nullable().optional(),
  saldoInicial: moneySchema.optional(),
  activo: z.boolean().optional(),
}).refine(notEmpty, 'Indique al menos un cambio').refine(data => {
  if (data.tipo === 'caja') return true;
  if (data.tipo !== undefined) {
    if ((data.banco !== undefined && !data.banco) || (data.numeroCuenta !== undefined && !data.numeroCuenta)) {
      return false;
    }
  }
  return true;
}, {
  message: 'Las cuentas bancarias requieren banco y numero de cuenta validos',
  path: ['banco'],
});

export const queryCuentasSchema = z.strictObject({
  tipo: cuentaTipoEnum.optional(),
  activo: z.preprocess(v => v === 'true' ? true : v === 'false' ? false : v, z.boolean().optional()),
});

export const cuentaResponseSchema = z.object({
  cuentaId: z.number(),
  juntaId: z.number(),
  alias: z.string(),
  tipo: cuentaTipoEnum,
  banco: z.string().nullable(),
  numeroCuenta: z.string().nullable(),
  saldoInicial: z.string(),
  activo: z.boolean(),
  creadoEn: z.string(),
});

// ==========================================
// 3. Mapeo de Cargos a Categorías
// ==========================================
export const tipoCargoEnum = z.enum(['mensualidad', 'reconexion', 'pegue', 'multa']);

export const updateMapeoCargoSchema = z.strictObject({
  categoriaId: resourceId,
});

export const mapeoCargoResponseSchema = z.object({
  tipoCargo: tipoCargoEnum,
  categoriaId: z.number(),
  categoriaNombre: z.string().optional(),
  categoriaTipo: z.string().optional(),
});

// ==========================================
// 4. Movimientos (Ingresos y Egresos)
// ==========================================
export const movimientoTipoEnum = z.enum(['ingreso', 'egreso']);
export const movimientoEstadoEnum = z.enum(['registrado', 'anulado']);

export const createMovimientoManualSchema = z.strictObject({
  cuentaId: resourceId,
  categoriaId: resourceId,
  monto: positiveMoneySchema,
  fecha: dateSchema.optional(),
  descripcion: z.string().trim().min(1, 'La descripcion es obligatoria').max(250, 'Maximo 250 caracteres'),
  comprobanteRef: z.string().trim().max(60, 'Maximo 60 caracteres').nullable().optional(),
});

export const anularMovimientoSchema = z.strictObject({
  motivo: z.string().trim().min(1, 'El motivo de anulacion es obligatorio').max(250, 'Maximo 250 caracteres'),
});

export const filtroMovimientosSchema = z.strictObject({
  desde: dateSchema.optional(),
  hasta: dateSchema.optional(),
  cuentaId: resourceId.optional(),
  categoriaId: resourceId.optional(),
  tipo: movimientoTipoEnum.optional(),
  estado: movimientoEstadoEnum.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(1000000).default(0),
}).refine(q => !q.desde || !q.hasta || q.hasta >= q.desde, {
  message: 'Rango de fechas invalido: hasta debe ser posterior o igual a desde',
  path: ['hasta'],
});

export const movimientoResponseSchema = z.object({
  movimientoId: z.number(),
  cuentaId: z.number(),
  cuentaAlias: z.string().optional(),
  categoriaId: z.number(),
  categoriaNombre: z.string().optional(),
  tipoMovimiento: movimientoTipoEnum,
  pagoId: z.number().nullable().optional(),
  monto: z.string(),
  fecha: z.string(),
  descripcion: z.string(),
  comprobanteRef: z.string().nullable(),
  estado: movimientoEstadoEnum,
  usuarioId: z.number(),
  fechaRegistro: z.string(),
  anuladoPor: z.number().nullable().optional(),
  anuladoEn: z.string().nullable().optional(),
  motivoAnulacion: z.string().nullable().optional(),
});

// ==========================================
// 5. Saldos Bancarios (Arqueos / Conciliación)
// ==========================================
export const createSaldoBancarioSchema = z.strictObject({
  cuentaId: resourceId,
  fechaCorte: dateSchema,
  saldo: moneySchema,
});

export const filtroSaldosSchema = z.strictObject({
  cuentaId: resourceId.optional(),
  desde: dateSchema.optional(),
  hasta: dateSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(1000000).default(0),
}).refine(q => !q.desde || !q.hasta || q.hasta >= q.desde, {
  message: 'Rango de fechas invalido: hasta debe ser posterior o igual a desde',
  path: ['hasta'],
});

export const saldoBancarioResponseSchema = z.object({
  saldoId: z.number(),
  cuentaId: z.number(),
  cuentaAlias: z.string().optional(),
  fechaCorte: z.string(),
  saldo: z.string(),
  usuarioId: z.number(),
  registradoEn: z.string(),
});

// ==========================================
// 6. Reportes y Vistas Financieras
// ==========================================
export const filtroTrimestralSchema = z.strictObject({
  anio: z.coerce.number().int().min(2000).max(2100).optional(),
  trimestre: z.coerce.number().int().min(1).max(4).optional(),
});

export const resumenTrimestralResponseSchema = z.object({
  juntaId: z.number(),
  anio: z.number(),
  trimestre: z.number(),
  inicio: z.string(),
  fin: z.string(),
  saldoInicial: z.string(),
  ingresosMensualidades: z.string(),
  otrosIngresos: z.string(),
  gastos: z.string(),
  saldoCalculado: z.string(),
  saldoRegistrado: z.string().nullable(),
  diferencia: z.string().nullable(),
});

// Estado booleano genérico
export const estadoFinanzasSchema = z.strictObject({
  activo: z.boolean(),
});

// Tipos inferidos
export type CreateCategoriaInput = z.infer<typeof createCategoriaSchema>;
export type UpdateCategoriaInput = z.infer<typeof updateCategoriaSchema>;
export type QueryCategoriasInput = z.infer<typeof queryCategoriasSchema>;

export type CreateCuentaInput = z.infer<typeof createCuentaSchema>;
export type UpdateCuentaInput = z.infer<typeof updateCuentaSchema>;
export type QueryCuentasInput = z.infer<typeof queryCuentasSchema>;

export type UpdateMapeoCargoInput = z.infer<typeof updateMapeoCargoSchema>;

export type CreateMovimientoManualInput = z.infer<typeof createMovimientoManualSchema>;
export type AnularMovimientoInput = z.infer<typeof anularMovimientoSchema>;
export type FiltroMovimientosInput = z.infer<typeof filtroMovimientosSchema>;

export type CreateSaldoBancarioInput = z.infer<typeof createSaldoBancarioSchema>;
export type FiltroSaldosInput = z.infer<typeof filtroSaldosSchema>;

export type FiltroTrimestralInput = z.infer<typeof filtroTrimestralSchema>;
export type EstadoFinanzasInput = z.infer<typeof estadoFinanzasSchema>;
