import type { SqlConnection } from '../../security/repository.js';
import type { Cargo, CargoQuery, PegueInput } from './cargos.schema.js';

const columns = `c.cargo_id::int AS "cargoId",c.junta_id AS "juntaId",c.conexion_id AS "conexionId",c.tipo,c.periodo::text AS periodo,c.descripcion,
  c.monto::text AS monto,coalesce(a.pagado,0)::numeric(14,2)::text AS pagado,(c.monto-coalesce(a.pagado,0))::numeric(14,2)::text AS saldo,
  c.fecha_emision::text AS "fechaEmision",c.fecha_vencimiento::text AS "fechaVencimiento",c.estado,c.tarifa_id AS "tarifaId"`;
const paid = `LEFT JOIN LATERAL (SELECT sum(pd.monto_aplicado) AS pagado FROM public.pago_detalle pd
  JOIN public.pagos p ON p.pago_id=pd.pago_id AND p.estado='registrado' WHERE pd.cargo_id=c.cargo_id) a ON true`;

export class PostgresCargosRepository {
  constructor(private readonly connection: SqlConnection) {}
  async conexion(juntaId: number, conexionId: number, lock = false) {
    return (await this.connection.query<{ estado: string }>(`SELECT estado FROM public.conexiones WHERE junta_id=$1 AND conexion_id=$2 ${lock ? 'FOR UPDATE' : ''}`, [juntaId, conexionId])).rows[0] ?? null;
  }
  async list(juntaId: number, conexionId: number, q: CargoQuery) {
    return (await this.connection.query<Cargo>(`SELECT ${columns} FROM public.cargos c ${paid}
      WHERE c.junta_id=$1 AND c.conexion_id=$2 AND ($3::text IS NULL OR c.estado=$3) AND ($4::text IS NULL OR c.tipo=$4)
      ORDER BY c.fecha_vencimiento,c.cargo_id LIMIT $5 OFFSET $6`, [juntaId, conexionId, q.estado ?? null, q.tipo ?? null, q.limit, q.offset])).rows;
  }
  async find(juntaId: number, cargoId: number, lock = false) {
    return (await this.connection.query<Cargo>(`SELECT ${columns} FROM public.cargos c ${paid} WHERE c.junta_id=$1 AND c.cargo_id=$2 ${lock ? 'FOR UPDATE OF c' : ''}`, [juntaId, cargoId])).rows[0] ?? null;
  }
  async generarMensualidades(juntaId: number, periodo: string, usuarioId: number) {
    return (await this.connection.query<{ creadas: number }>('SELECT public.sp_generar_mensualidades($1,$2::date,$3) AS creadas', [juntaId, periodo, usuarioId])).rows[0]!;
  }
  async generarAnticipados(conexionId: number, meses: number, usuarioId: number) {
    return (await this.connection.query<{ creados: number }>('SELECT public.sp_generar_cargos_anticipados($1,$2,$3) AS creados', [conexionId, meses, usuarioId])).rows[0]!;
  }
  async insertPegue(juntaId: number, conexionId: number, usuarioId: number, d: PegueInput) {
    return (await this.connection.query<{ id: number }>(`INSERT INTO public.cargos(junta_id,conexion_id,tipo,descripcion,monto,fecha_emision,fecha_vencimiento,estado,usuario_id)
      SELECT $1,$2,'pegue','Derecho de conexión',coalesce($3::numeric,j.costo_pegue),public.fn_hoy(),coalesce($4::date,public.fn_hoy()),'pendiente',$5
      FROM public.juntas j WHERE j.junta_id=$1 RETURNING cargo_id::int AS id`, [juntaId, conexionId, d.monto ?? null, d.fechaVencimiento ?? null, usuarioId])).rows[0]!.id;
  }
  async anular(cargoId: number, usuarioId: number, motivo: string) {
    await this.connection.query("UPDATE public.cargos SET estado='anulado',anulado_por=$2,anulado_en=now(),motivo_anulacion=$3 WHERE cargo_id=$1", [cargoId, usuarioId, motivo]);
  }
}
