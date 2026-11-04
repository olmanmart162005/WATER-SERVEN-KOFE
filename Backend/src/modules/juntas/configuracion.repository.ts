import type { Pool } from 'pg';
import type { ConfiguracionJuntaInput } from './configuracion.schema.js';
import type { ConfiguracionRepository } from './configuracion.service.js';

type ConfiguracionRow = {
  meses_suspension: number;
  dia_vencimiento_mes: number;
  moneda: string;
  costo_reconexion: string;
  costo_pegue: string;
  multa_inasistencia: string;
  costo_reposicion_talonario: string;
};

export class PostgresConfiguracionRepository implements ConfiguracionRepository {
  constructor(private readonly pool: Pool) {}

  async findByJuntaId(juntaId: number): Promise<ConfiguracionJuntaInput | null> {
    const result = await this.pool.query<ConfiguracionRow>(
      `SELECT meses_suspension, dia_vencimiento_mes, moneda,
              costo_reconexion, costo_pegue, multa_inasistencia,
              costo_reposicion_talonario
       FROM public.junta_configuracion
       WHERE junta_id = $1`,
      [juntaId],
    );

    const row = result.rows[0];
    if (!row) return null;

    return {
      mesesSuspension: Number(row.meses_suspension),
      diaVencimientoMes: Number(row.dia_vencimiento_mes),
      moneda: row.moneda.trim() as 'HNL' | 'USD',
      costoReconexion: String(row.costo_reconexion),
      costoPegue: String(row.costo_pegue),
      multaInasistencia: String(row.multa_inasistencia),
      costoReposicionTalonario: String(row.costo_reposicion_talonario),
    };
  }

  async save(
    juntaId: number,
    data: ConfiguracionJuntaInput,
  ): Promise<ConfiguracionJuntaInput> {
    await this.pool.query(
      `INSERT INTO public.junta_configuracion (
         junta_id, meses_suspension, dia_vencimiento_mes, moneda,
         costo_reconexion, costo_pegue, multa_inasistencia,
         costo_reposicion_talonario
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (junta_id) DO UPDATE SET
         meses_suspension = EXCLUDED.meses_suspension,
         dia_vencimiento_mes = EXCLUDED.dia_vencimiento_mes,
         moneda = EXCLUDED.moneda,
         costo_reconexion = EXCLUDED.costo_reconexion,
         costo_pegue = EXCLUDED.costo_pegue,
         multa_inasistencia = EXCLUDED.multa_inasistencia,
         costo_reposicion_talonario = EXCLUDED.costo_reposicion_talonario`,
      [
        juntaId,
        data.mesesSuspension,
        data.diaVencimientoMes,
        data.moneda,
        data.costoReconexion,
        data.costoPegue,
        data.multaInasistencia,
        data.costoReposicionTalonario,
      ],
    );

    return data;
  }
}
