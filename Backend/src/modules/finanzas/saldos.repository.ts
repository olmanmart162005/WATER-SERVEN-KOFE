import type { SqlConnection } from '../../security/repository.js';
import type { ConciliacionItem, SaldoBody, SaldoItem, SaldosFiltro } from './finanzas.schema.js';
import type { CuentaBloqueada, SaldosRepository } from './saldos.service.js';

const saldoColumns = `sb.saldo_id AS "saldoId", sb.cuenta_id AS "cuentaId", cb.alias AS "cuentaAlias",
  sb.fecha_corte::text AS "fechaCorte", sb.saldo::numeric(14,2)::text AS saldo, sb.usuario_id AS "usuarioId"`;

export class PostgresSaldosRepository implements SaldosRepository {
  constructor(private readonly connection: SqlConnection) {}

  async hoy(): Promise<string> {
    return (await this.connection.query<{ hoy: string }>('SELECT public.fn_hoy()::text AS hoy')).rows[0]!.hoy;
  }

  async bloquearCuenta(juntaId: number, cuentaId: number): Promise<CuentaBloqueada | null> {
    return (await this.connection.query<CuentaBloqueada>(
      'SELECT cuenta_id AS "cuentaId", estado FROM public.cuentas_bancarias WHERE cuenta_id=$1 AND junta_id=$2 FOR UPDATE',
      [cuentaId, juntaId])).rows[0] ?? null;
  }

  async existeCuenta(juntaId: number, cuentaId: number): Promise<boolean> {
    return (await this.connection.query('SELECT 1 FROM public.cuentas_bancarias WHERE cuenta_id=$1 AND junta_id=$2',
      [cuentaId, juntaId])).rows.length > 0;
  }

  async crear(body: SaldoBody, usuarioId: number): Promise<SaldoItem> {
    return (await this.connection.query<SaldoItem>(`
      WITH sb AS (INSERT INTO public.saldos_bancarios(cuenta_id, fecha_corte, saldo, usuario_id)
        VALUES($1, $2::date, $3::numeric, $4) RETURNING *)
      SELECT ${saldoColumns} FROM sb JOIN public.cuentas_bancarias cb ON cb.cuenta_id=sb.cuenta_id`,
      [body.cuentaId, body.fechaCorte, body.saldo, usuarioId])).rows[0]!;
  }

  async listar(juntaId: number, f: SaldosFiltro): Promise<SaldoItem[]> {
    return (await this.connection.query<SaldoItem>(`
      SELECT ${saldoColumns} FROM public.saldos_bancarios sb JOIN public.cuentas_bancarias cb ON cb.cuenta_id=sb.cuenta_id
      WHERE cb.junta_id=$1 AND ($2::int IS NULL OR sb.cuenta_id=$2)
        AND ($3::date IS NULL OR sb.fecha_corte >= $3) AND ($4::date IS NULL OR sb.fecha_corte <= $4)
      ORDER BY sb.fecha_corte DESC, sb.saldo_id DESC`,
      [juntaId, f.cuentaId ?? null, f.desde ?? null, f.hasta ?? null])).rows;
  }

  /**
   * Calculado = saldo_inicial + ingresos − egresos de movimientos registrados hasta la fecha (numeric en SQL).
   * Registrado = saldo de corte de esa fecha exacta, o null. Solo cuentas activas de la junta.
   */
  async conciliar(juntaId: number, fechaCorte: string | null): Promise<ConciliacionItem[]> {
    return (await this.connection.query<ConciliacionItem>(`
      WITH f AS (SELECT COALESCE($2::date, date_trunc('month', public.fn_hoy())::date - 1) AS d),
      c AS (
        SELECT cb.cuenta_id, cb.alias, sb.saldo AS registrado, cb.saldo_inicial + COALESCE(mv.neto, 0) AS calculado
        FROM public.cuentas_bancarias cb CROSS JOIN f
        LEFT JOIN LATERAL (
          SELECT sum(CASE WHEN cf.tipo='ingreso' THEN m.monto ELSE -m.monto END) AS neto
          FROM public.movimientos m JOIN public.categorias_financieras cf ON cf.categoria_id=m.categoria_id
          WHERE m.cuenta_id=cb.cuenta_id AND m.estado='registrado' AND m.fecha <= f.d
        ) mv ON true
        LEFT JOIN public.saldos_bancarios sb ON sb.cuenta_id=cb.cuenta_id AND sb.fecha_corte=f.d
        WHERE cb.junta_id=$1 AND cb.estado='activo'
      )
      SELECT cuenta_id AS "cuentaId", alias, registrado::numeric(14,2)::text AS "saldoRegistrado",
        calculado::numeric(14,2)::text AS "saldoCalculado", (registrado - calculado)::numeric(14,2)::text AS diferencia
      FROM c ORDER BY cuenta_id`, [juntaId, fechaCorte])).rows;
  }
}
