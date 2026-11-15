import type { SqlConnection } from '../../security/repository.js';
import type { TrimestreItem } from './finanzas.schema.js';

/** Lee vw_resumen_trimestral del DBA tal cual; solo anula saldo registrado y diferencia del trimestre no cerrado. */
export class PostgresInformesRepository {
  constructor(private readonly connection: SqlConnection) {}

  async resumenTrimestral(juntaId: number, anio?: number): Promise<TrimestreItem[]> {
    return (await this.connection.query<TrimestreItem>(`
      SELECT v.anio::int AS anio, v.trimestre::int AS trimestre, v.inicio::text AS inicio, v.fin::text AS fin,
        COALESCE(v.saldo_inicial,0)::numeric(14,2)::text AS "saldoInicial",
        COALESCE(v.ingresos_mensualidades,0)::numeric(14,2)::text AS "ingresosMensualidades",
        COALESCE(v.otros_ingresos,0)::numeric(14,2)::text AS "otrosIngresos",
        COALESCE(v.gastos,0)::numeric(14,2)::text AS gastos,
        COALESCE(v.saldo_calculado,0)::numeric(14,2)::text AS "saldoCalculado",
        CASE WHEN v.fin >= public.fn_hoy() THEN NULL ELSE v.saldo_registrado::numeric(14,2)::text END AS "saldoRegistrado",
        CASE WHEN v.fin >= public.fn_hoy() THEN NULL ELSE v.diferencia::numeric(14,2)::text END AS diferencia
      FROM public.vw_resumen_trimestral v
      WHERE v.junta_id=$1 AND v.anio=COALESCE($2::int, EXTRACT(year FROM public.fn_hoy())::int)
      ORDER BY v.trimestre`, [juntaId, anio ?? null])).rows;
  }
}
