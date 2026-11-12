import type { SqlConnection } from '../../security/repository.js';
import type { ReconexionResultado, SuspensionItem } from './cobros.schema.js';
import type { ConexionBloqueada, HistorialFiltro, SuspensionesRepository } from './suspensiones.service.js';

export class PostgresSuspensionesRepository implements SuspensionesRepository {
  constructor(private readonly connection: SqlConnection) {}

  async bloquearConexion(juntaId: number, conexionId: number): Promise<ConexionBloqueada | null> {
    const locked = (await this.connection.query<{ conexionId: number; estado: ConexionBloqueada['estado'] }>(
      'SELECT conexion_id AS "conexionId", estado FROM public.conexiones WHERE conexion_id=$1 AND junta_id=$2 FOR UPDATE',
      [conexionId, juntaId])).rows[0];
    if (!locked) return null;
    const regla = (await this.connection.query<{ mesesAdeudados: number; umbral: number; cargoReconexionId: number | null }>(
      `SELECT public.fn_meses_adeudados($1)::int AS "mesesAdeudados", meses_suspension::int AS umbral,
        (SELECT s.cargo_reconexion_id::int FROM public.suspensiones s WHERE s.conexion_id=$1 AND s.fecha_reconexion IS NULL) AS "cargoReconexionId"
       FROM public.juntas WHERE junta_id=$2`,
      [conexionId, juntaId])).rows[0]!;
    return { ...locked, ...regla };
  }

  async suspender(conexionId: number, usuarioId: number, motivo: string | null, forzar: boolean): Promise<number> {
    return (await this.connection.query<{ id: number }>(
      'SELECT public.sp_suspender_conexion($1,$2,$3,$4) AS id', [conexionId, usuarioId, motivo, forzar])).rows[0]!.id;
  }

  async reconectar(conexionId: number, usuarioId: number): Promise<ReconexionResultado> {
    return (await this.connection.query<ReconexionResultado>(`
      SELECT (r->>'reconectada')::boolean AS reconectada,
        (r->>'mensualidades_adeudadas')::int AS "mensualidadesAdeudadas",
        COALESCE((r->>'deuda_mensualidades')::numeric,0)::numeric(14,2)::text AS "deudaMensualidades",
        (r->>'cargo_reconexion_id')::int AS "cargoReconexionId",
        COALESCE((r->>'saldo_reconexion')::numeric,0)::numeric(14,2)::text AS "saldoReconexion"
      FROM public.sp_reconectar_conexion($1,$2) AS r`, [conexionId, usuarioId])).rows[0]!;
  }

  async historial(juntaId: number, f: HistorialFiltro): Promise<{ items: SuspensionItem[]; total: number }> {
    const values: unknown[] = [juntaId];
    const conditions = ['co.junta_id=$1'];
    const add = (sql: string, value?: unknown) => {
      if (value !== undefined) { values.push(value); conditions.push(sql.replace('?', `$${values.length}`)); } else conditions.push(sql);
    };
    if (f.conexionId !== undefined) add('s.conexion_id=?', f.conexionId);
    if (f.abiertas === true) add('s.fecha_reconexion IS NULL');
    if (f.abiertas === false) add('s.fecha_reconexion IS NOT NULL');
    const where = conditions.join(' AND ');
    const total = (await this.connection.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM public.suspensiones s JOIN public.conexiones co ON co.conexion_id=s.conexion_id WHERE ${where}`,
      values)).rows[0]!.total;
    const items = (await this.connection.query<SuspensionItem>(`
      SELECT s.suspension_id AS "suspensionId", s.conexion_id AS "conexionId", co.codigo AS "conexionCodigo",
        s.fecha_suspension::text AS "fechaSuspension", s.motivo, s.meses_adeudados::int AS "mesesAdeudados",
        s.fecha_reconexion::text AS "fechaReconexion", s.usuario_id AS "usuarioId",
        s.usuario_reconexion_id AS "usuarioReconexionId", s.cargo_reconexion_id::int AS "cargoReconexionId"
      FROM public.suspensiones s JOIN public.conexiones co ON co.conexion_id=s.conexion_id
      WHERE ${where} ORDER BY s.fecha_suspension DESC, s.suspension_id DESC
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}`, [...values, f.limit, f.offset])).rows;
    return { items, total };
  }
}
