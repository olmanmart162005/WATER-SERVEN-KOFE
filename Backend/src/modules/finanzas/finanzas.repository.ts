import type { SqlConnection } from '../../security/repository.js';
import { AppError } from '../../errors/app-error.js';
import type {
  CreateCategoriaInput,
  UpdateCategoriaInput,
  CreateCuentaInput,
  UpdateCuentaInput,
  CreateMovimientoManualInput,
  FiltroMovimientosInput,
  CreateSaldoBancarioInput,
  FiltroSaldosInput,
  FiltroTrimestralInput,
} from './finanzas.schema.js';
import type {
  FinanzasRepository,
  CategoriaRecord,
  CuentaRecord,
  MapeoCargoRecord,
  MovimientoRecord,
  SaldoBancarioRecord,
  ResumenTrimestralRecord,
} from './finanzas.service.js';

const categoriaFields = `categoria_id AS "categoriaId", nombre, tipo, descripcion, estado = 'activo' AS activo`;

const cuentaFields = `cuenta_id AS "cuentaId", junta_id AS "juntaId", alias, tipo, banco, numero_cuenta AS "numeroCuenta", saldo_inicial::text AS "saldoInicial", estado = 'activo' AS activo, creado_en::text AS "creadoEn"`;

const mapeoFields = `m.tipo_cargo AS "tipoCargo", m.categoria_id AS "categoriaId", c.nombre AS "categoriaNombre", c.tipo AS "categoriaTipo"`;

const movimientoFields = `m.movimiento_id AS "movimientoId", m.cuenta_id AS "cuentaId", cb.alias AS "cuentaAlias", m.categoria_id AS "categoriaId", cf.nombre AS "categoriaNombre", cf.tipo AS "tipoMovimiento", m.pago_id AS "pagoId", m.monto::text AS "monto", m.fecha::text AS "fecha", m.descripcion, m.comprobante_ref AS "comprobanteRef", m.estado, m.usuario_id AS "usuarioId", m.fecha_registro::text AS "fechaRegistro", m.anulado_por AS "anuladoPor", m.anulado_en::text AS "anuladoEn", m.motivo_anulacion AS "motivoAnulacion"`;

const saldoFields = `sb.saldo_id AS "saldoId", sb.cuenta_id AS "cuentaId", cb.alias AS "cuentaAlias", sb.fecha_corte::text AS "fechaCorte", sb.saldo::text AS "saldo", sb.usuario_id AS "usuarioId", sb.registrado_en::text AS "registradoEn"`;

const resumenTrimestralFields = `junta_id AS "juntaId", anio, trimestre, inicio::text AS inicio, fin::text AS fin, saldo_inicial::text AS "saldoInicial", ingresos_mensualidades::text AS "ingresosMensualidades", otros_ingresos::text AS "otrosIngresos", gastos::text AS gastos, saldo_calculado::text AS "saldoCalculado", saldo_registrado::text AS "saldoRegistrado", diferencia::text AS diferencia`;

export class PostgresFinanzasRepository implements FinanzasRepository {
  constructor(private readonly pool: SqlConnection) {}

  private async patch(
    table: string,
    idColumn: string,
    id: number,
    data: Record<string, unknown>,
    mapping: Record<string, string>,
    scopeClause?: string,
    scopeParams: unknown[] = []
  ): Promise<void> {
    const entries = Object.entries(data).filter(([k, v]) => v !== undefined && k in mapping);
    if (!entries.length) throw new AppError('BAD_REQUEST', 'Indique al menos un cambio');

    const setClauses = entries.map(([k], i) => `${mapping[k]} = $${i + 2}`);
    const values: unknown[] = [id, ...entries.map(([k, v]) => {
      if (k === 'activo') return v ? 'activo' : 'inactivo';
      if (k === 'saldoInicial') return Number(v).toFixed(2);
      return v;
    })];

    let whereClause = `${idColumn} = $1`;
    if (scopeClause) {
      const offset = values.length;
      whereClause += ` AND ${scopeClause.replace(/\$(\d+)/g, (_, n) => `$${Number(n) + offset}`)}`;
      values.push(...scopeParams);
    }

    const query = `UPDATE public.${table} SET ${setClauses.join(', ')} WHERE ${whereClause} RETURNING ${idColumn}`;
    const result = await this.pool.query(query, values);
    if (!result.rows[0]) throw new AppError('NOT_FOUND', 'El registro no existe');
  }

  // ==========================================
  // Categorías Financieras
  // ==========================================
  async listarCategorias(tipo?: string, activo?: boolean): Promise<CategoriaRecord[]> {
    const clauses: string[] = [];
    const values: unknown[] = [];

    if (tipo !== undefined) {
      values.push(tipo);
      clauses.push(`tipo = $${values.length}`);
    }
    if (activo !== undefined) {
      values.push(activo ? 'activo' : 'inactivo');
      clauses.push(`estado = $${values.length}`);
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const sql = `SELECT ${categoriaFields} FROM public.categorias_financieras ${where} ORDER BY nombre, categoria_id`;
    return (await this.pool.query<CategoriaRecord>(sql, values)).rows;
  }

  async findCategoriaById(id: number): Promise<CategoriaRecord | null> {
    const sql = `SELECT ${categoriaFields} FROM public.categorias_financieras WHERE categoria_id = $1`;
    return (await this.pool.query<CategoriaRecord>(sql, [id])).rows[0] ?? null;
  }

  async crearCategoria(d: CreateCategoriaInput): Promise<CategoriaRecord> {
    const sql = `INSERT INTO public.categorias_financieras(nombre, tipo, descripcion, estado)
                 VALUES ($1, $2, $3, $4)
                 RETURNING ${categoriaFields}`;
    return (
      await this.pool.query<CategoriaRecord>(sql, [
        d.nombre,
        d.tipo,
        d.descripcion ?? null,
        d.activo === false ? 'inactivo' : 'activo',
      ])
    ).rows[0]!;
  }

  async actualizarCategoria(id: number, d: UpdateCategoriaInput): Promise<CategoriaRecord> {
    await this.patch(
      'categorias_financieras',
      'categoria_id',
      id,
      d as Record<string, unknown>,
      { nombre: 'nombre', tipo: 'tipo', descripcion: 'descripcion', activo: 'estado' }
    );
    return (await this.findCategoriaById(id))!;
  }

  async cambiarEstadoCategoria(id: number, activo: boolean): Promise<void> {
    await this.actualizarCategoria(id, { activo });
  }

  // ==========================================
  // Cuentas Bancarias
  // ==========================================
  async listarCuentas(juntaId: number, tipo?: string, activo?: boolean): Promise<CuentaRecord[]> {
    const clauses: string[] = ['junta_id = $1'];
    const values: unknown[] = [juntaId];

    if (tipo !== undefined) {
      values.push(tipo);
      clauses.push(`tipo = $${values.length}`);
    }
    if (activo !== undefined) {
      values.push(activo ? 'activo' : 'inactivo');
      clauses.push(`estado = $${values.length}`);
    }

    const sql = `SELECT ${cuentaFields} FROM public.cuentas_bancarias WHERE ${clauses.join(' AND ')} ORDER BY alias, cuenta_id`;
    return (await this.pool.query<CuentaRecord>(sql, values)).rows;
  }

  async findCuentaById(juntaId: number, cuentaId: number): Promise<CuentaRecord | null> {
    const sql = `SELECT ${cuentaFields} FROM public.cuentas_bancarias WHERE junta_id = $1 AND cuenta_id = $2`;
    return (await this.pool.query<CuentaRecord>(sql, [juntaId, cuentaId])).rows[0] ?? null;
  }

  async crearCuenta(juntaId: number, d: CreateCuentaInput): Promise<CuentaRecord> {
    const sql = `INSERT INTO public.cuentas_bancarias(junta_id, alias, tipo, banco, numero_cuenta, saldo_inicial, estado)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 RETURNING ${cuentaFields}`;
    return (
      await this.pool.query<CuentaRecord>(sql, [
        juntaId,
        d.alias,
        d.tipo,
        d.tipo === 'caja' ? null : (d.banco ?? null),
        d.tipo === 'caja' ? null : (d.numeroCuenta ?? null),
        d.saldoInicial,
        d.activo === false ? 'inactivo' : 'activo',
      ])
    ).rows[0]!;
  }

  async actualizarCuenta(juntaId: number, cuentaId: number, d: UpdateCuentaInput): Promise<CuentaRecord> {
    const normalized: Record<string, unknown> = { ...d };
    if (d.tipo === 'caja') {
      normalized.banco = null;
      normalized.numeroCuenta = null;
    }

    await this.patch(
      'cuentas_bancarias',
      'cuenta_id',
      cuentaId,
      normalized,
      {
        alias: 'alias',
        tipo: 'tipo',
        banco: 'banco',
        numeroCuenta: 'numero_cuenta',
        saldoInicial: 'saldo_inicial',
        activo: 'estado',
      },
      'junta_id = $1',
      [juntaId]
    );
    return (await this.findCuentaById(juntaId, cuentaId))!;
  }

  async cambiarEstadoCuenta(juntaId: number, cuentaId: number, activo: boolean): Promise<void> {
    await this.actualizarCuenta(juntaId, cuentaId, { activo });
  }

  // ==========================================
  // Mapeo de Cargos
  // ==========================================
  async listarMapeosCargos(): Promise<MapeoCargoRecord[]> {
    const sql = `SELECT ${mapeoFields}
                 FROM public.mapeo_cargo_categoria m
                 JOIN public.categorias_financieras c USING(categoria_id)
                 ORDER BY m.tipo_cargo`;
    return (await this.pool.query<MapeoCargoRecord>(sql)).rows;
  }

  async findMapeoCargo(tipoCargo: string): Promise<MapeoCargoRecord | null> {
    const sql = `SELECT ${mapeoFields}
                 FROM public.mapeo_cargo_categoria m
                 JOIN public.categorias_financieras c USING(categoria_id)
                 WHERE m.tipo_cargo = $1`;
    return (await this.pool.query<MapeoCargoRecord>(sql, [tipoCargo])).rows[0] ?? null;
  }

  async actualizarMapeoCargo(tipoCargo: string, categoriaId: number): Promise<MapeoCargoRecord> {
    const sql = `UPDATE public.mapeo_cargo_categoria SET categoria_id = $2 WHERE tipo_cargo = $1 RETURNING tipo_cargo`;
    const res = await this.pool.query(sql, [tipoCargo, categoriaId]);
    if (!res.rows[0]) throw new AppError('NOT_FOUND', `No existe el mapeo para el tipo de cargo '${tipoCargo}'`);
    return (await this.findMapeoCargo(tipoCargo))!;
  }

  // ==========================================
  // Movimientos
  // ==========================================
  async listarMovimientos(juntaId: number, filtros: FiltroMovimientosInput): Promise<MovimientoRecord[]> {
    const clauses: string[] = ['cb.junta_id = $1'];
    const values: unknown[] = [juntaId];

    if (filtros.cuentaId !== undefined) {
      values.push(filtros.cuentaId);
      clauses.push(`m.cuenta_id = $${values.length}`);
    }
    if (filtros.categoriaId !== undefined) {
      values.push(filtros.categoriaId);
      clauses.push(`m.categoria_id = $${values.length}`);
    }
    if (filtros.tipo !== undefined) {
      values.push(filtros.tipo);
      clauses.push(`cf.tipo = $${values.length}`);
    }
    if (filtros.estado !== undefined) {
      values.push(filtros.estado);
      clauses.push(`m.estado = $${values.length}`);
    }
    if (filtros.desde !== undefined) {
      values.push(filtros.desde);
      clauses.push(`m.fecha >= $${values.length}::date`);
    }
    if (filtros.hasta !== undefined) {
      values.push(filtros.hasta);
      clauses.push(`m.fecha <= $${values.length}::date`);
    }

    values.push(filtros.limit);
    const limitPlaceholder = `$${values.length}`;
    values.push(filtros.offset);
    const offsetPlaceholder = `$${values.length}`;

    const sql = `SELECT ${movimientoFields}
                 FROM public.movimientos m
                 JOIN public.cuentas_bancarias cb ON cb.cuenta_id = m.cuenta_id
                 JOIN public.categorias_financieras cf ON cf.categoria_id = m.categoria_id
                 WHERE ${clauses.join(' AND ')}
                 ORDER BY m.fecha DESC, m.movimiento_id DESC
                 LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}`;
    return (await this.pool.query<MovimientoRecord>(sql, values)).rows;
  }

  async findMovimientoById(juntaId: number, movimientoId: number): Promise<MovimientoRecord | null> {
    const sql = `SELECT ${movimientoFields}
                 FROM public.movimientos m
                 JOIN public.cuentas_bancarias cb ON cb.cuenta_id = m.cuenta_id
                 JOIN public.categorias_financieras cf ON cf.categoria_id = m.categoria_id
                 WHERE cb.junta_id = $1 AND m.movimiento_id = $2`;
    return (await this.pool.query<MovimientoRecord>(sql, [juntaId, movimientoId])).rows[0] ?? null;
  }

  async crearMovimientoManual(
    juntaId: number,
    usuarioId: number,
    d: CreateMovimientoManualInput,
    _tipoEsperado: 'ingreso' | 'egreso'
  ): Promise<MovimientoRecord> {
    const fecha = d.fecha ?? new Date().toISOString().slice(0, 10);
    const sql = `INSERT INTO public.movimientos(categoria_id, cuenta_id, fecha, monto, descripcion, comprobante_ref, usuario_id, estado)
                 SELECT $2, cuenta_id, $3::date, $4::numeric, $5, $6, $7, 'registrado'
                 FROM public.cuentas_bancarias
                 WHERE junta_id = $1 AND cuenta_id = $8
                 RETURNING movimiento_id AS id`;

    const row = (
      await this.pool.query<{ id: number }>(sql, [
        juntaId,
        d.categoriaId,
        fecha,
        d.monto,
        d.descripcion,
        d.comprobanteRef ?? null,
        usuarioId,
        d.cuentaId,
      ])
    ).rows[0];

    if (!row) throw new AppError('NOT_FOUND', 'La cuenta bancaria o caja no pertenece a esta junta');
    return (await this.findMovimientoById(juntaId, row.id))!;
  }

  async anularMovimiento(
    juntaId: number,
    movimientoId: number,
    usuarioId: number,
    motivo: string
  ): Promise<MovimientoRecord> {
    const sql = `UPDATE public.movimientos m
                 SET estado = 'anulado', anulado_por = $3, anulado_en = now(), motivo_anulacion = $4
                 FROM public.cuentas_bancarias cb
                 WHERE m.cuenta_id = cb.cuenta_id AND cb.junta_id = $1 AND m.movimiento_id = $2 AND m.estado = 'registrado'
                 RETURNING m.movimiento_id AS id`;

    const res = await this.pool.query(sql, [juntaId, movimientoId, usuarioId, motivo]);
    if (!res.rows[0]) throw new AppError('NOT_FOUND', 'El movimiento no existe o ya no puede ser anulado');
    return (await this.findMovimientoById(juntaId, movimientoId))!;
  }

  // ==========================================
  // Saldos Bancarios
  // ==========================================
  async listarSaldos(juntaId: number, filtros: FiltroSaldosInput): Promise<SaldoBancarioRecord[]> {
    const clauses: string[] = ['cb.junta_id = $1'];
    const values: unknown[] = [juntaId];

    if (filtros.cuentaId !== undefined) {
      values.push(filtros.cuentaId);
      clauses.push(`sb.cuenta_id = $${values.length}`);
    }
    if (filtros.desde !== undefined) {
      values.push(filtros.desde);
      clauses.push(`sb.fecha_corte >= $${values.length}::date`);
    }
    if (filtros.hasta !== undefined) {
      values.push(filtros.hasta);
      clauses.push(`sb.fecha_corte <= $${values.length}::date`);
    }

    values.push(filtros.limit);
    const limitPlaceholder = `$${values.length}`;
    values.push(filtros.offset);
    const offsetPlaceholder = `$${values.length}`;

    const sql = `SELECT ${saldoFields}
                 FROM public.saldos_bancarios sb
                 JOIN public.cuentas_bancarias cb ON cb.cuenta_id = sb.cuenta_id
                 WHERE ${clauses.join(' AND ')}
                 ORDER BY sb.fecha_corte DESC, sb.saldo_id DESC
                 LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}`;
    return (await this.pool.query<SaldoBancarioRecord>(sql, values)).rows;
  }

  async findSaldoById(juntaId: number, saldoId: number): Promise<SaldoBancarioRecord | null> {
    const sql = `SELECT ${saldoFields}
                 FROM public.saldos_bancarios sb
                 JOIN public.cuentas_bancarias cb ON cb.cuenta_id = sb.cuenta_id
                 WHERE cb.junta_id = $1 AND sb.saldo_id = $2`;
    return (await this.pool.query<SaldoBancarioRecord>(sql, [juntaId, saldoId])).rows[0] ?? null;
  }

  async registrarSaldo(
    juntaId: number,
    usuarioId: number,
    d: CreateSaldoBancarioInput
  ): Promise<SaldoBancarioRecord> {
    const sql = `INSERT INTO public.saldos_bancarios(cuenta_id, fecha_corte, saldo, usuario_id)
                 SELECT cuenta_id, $3::date, $4::numeric, $5
                 FROM public.cuentas_bancarias
                 WHERE junta_id = $1 AND cuenta_id = $2
                 RETURNING saldo_id AS id`;

    const row = (
      await this.pool.query<{ id: number }>(sql, [juntaId, d.cuentaId, d.fechaCorte, d.saldo, usuarioId])
    ).rows[0];

    if (!row) throw new AppError('NOT_FOUND', 'La cuenta bancaria o caja no pertenece a esta junta');
    return (await this.findSaldoById(juntaId, row.id))!;
  }

  // ==========================================
  // Resumen Trimestral y Reportes
  // ==========================================
  async obtenerResumenTrimestral(juntaId: number, filtros: FiltroTrimestralInput): Promise<ResumenTrimestralRecord[]> {
    const clauses: string[] = ['junta_id = $1'];
    const values: unknown[] = [juntaId];

    if (filtros.anio !== undefined) {
      values.push(filtros.anio);
      clauses.push(`anio = $${values.length}`);
    }
    if (filtros.trimestre !== undefined) {
      values.push(filtros.trimestre);
      clauses.push(`trimestre = $${values.length}`);
    }

    const sql = `SELECT ${resumenTrimestralFields}
                 FROM public.vw_resumen_trimestral
                 WHERE ${clauses.join(' AND ')}
                 ORDER BY anio DESC, trimestre DESC`;
    return (await this.pool.query<ResumenTrimestralRecord>(sql, values)).rows;
  }
}
