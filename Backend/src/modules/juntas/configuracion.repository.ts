import type { SqlConnection } from '../../security/repository.js';
import { AppError } from '../../errors/app-error.js';
import type { ConfiguracionJuntaInput } from './configuracion.schema.js';
import type { ConfiguracionRepository } from './configuracion.service.js';
const fields = `meses_suspension AS "mesesSuspension",dia_vencimiento_mes AS "diaVencimientoMes",'HNL' AS moneda,
 costo_reconexion::text AS "costoReconexion",costo_pegue::text AS "costoPegue",multa_inasistencia::text AS "multaInasistencia",costo_reposicion_talonario::text AS "costoReposicionTalonario"`;
export class PostgresConfiguracionRepository implements ConfiguracionRepository {
 constructor(private readonly pool:SqlConnection) {}
 async findByJuntaId(id:number):Promise<ConfiguracionJuntaInput|null> {return (await this.pool.query<ConfiguracionJuntaInput>(`SELECT ${fields} FROM public.juntas WHERE junta_id=$1`,[id])).rows[0]??null;}
 async save(id:number,data:ConfiguracionJuntaInput):Promise<ConfiguracionJuntaInput> {
   const rows=(await this.pool.query<ConfiguracionJuntaInput>(`UPDATE public.juntas SET meses_suspension=$2,dia_vencimiento_mes=$3,costo_reconexion=$4,costo_pegue=$5,multa_inasistencia=$6,costo_reposicion_talonario=$7 WHERE junta_id=$1 RETURNING ${fields}`,
    [id,data.mesesSuspension,data.diaVencimientoMes,data.costoReconexion,data.costoPegue,data.multaInasistencia,data.costoReposicionTalonario])).rows;
   if(!rows[0]) throw new AppError('NOT_FOUND','La junta no existe'); return rows[0];
 }
}
