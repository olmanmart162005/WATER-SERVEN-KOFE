import type { Pool } from 'pg';
import type {
  CreateCalendarioInput,
  UpdateCalendarioInput,
} from './calendario.schema.js';
import type {
  CalendarioRepository,
  CalendarioRecord,
} from './calendario.service.js';

type CalendarioRow = {
  calendario_id: number;
  junta_id: number;
  sector_id: number;
  dia_semana: number;
  hora_inicio: string;
  hora_fin: string;
  activo: boolean;
  sector_nombre?: string | null;
};

export class PostgresCalendarioRepository implements CalendarioRepository {
  constructor(private readonly pool: Pool) {}

  async findByJunta(juntaId: number, sectorId?: number): Promise<CalendarioRecord[]> {
    let query = `
      SELECT cd.calendario_id, cd.junta_id, cd.sector_id, cd.dia_semana,
             cd.hora_inicio, cd.hora_fin, cd.activo, s.nombre AS sector_nombre
      FROM public.calendario_distribucion cd
      INNER JOIN public.sectores s ON cd.sector_id = s.sector_id AND cd.junta_id = s.junta_id
      WHERE cd.junta_id = $1
    `;
    const params: unknown[] = [juntaId];

    if (sectorId !== undefined) {
      params.push(sectorId);
      query += ` AND cd.sector_id = $${params.length}`;
    }

    query += ` ORDER BY cd.dia_semana ASC, cd.hora_inicio ASC`;

    const result = await this.pool.query<CalendarioRow>(query, params);
    return result.rows.map(this.toRecord);
  }

  async findById(juntaId: number, id: number): Promise<CalendarioRecord | null> {
    const result = await this.pool.query<CalendarioRow>(
      `SELECT cd.calendario_id, cd.junta_id, cd.sector_id, cd.dia_semana,
              cd.hora_inicio, cd.hora_fin, cd.activo, s.nombre AS sector_nombre
       FROM public.calendario_distribucion cd
       INNER JOIN public.sectores s ON cd.sector_id = s.sector_id AND cd.junta_id = s.junta_id
       WHERE cd.junta_id = $1 AND cd.calendario_id = $2`,
      [juntaId, id],
    );

    return result.rows[0] ? this.toRecord(result.rows[0]) : null;
  }

  async create(juntaId: number, data: CreateCalendarioInput): Promise<CalendarioRecord> {
    const result = await this.pool.query<CalendarioRow>(
      `INSERT INTO public.calendario_distribucion (
         junta_id, sector_id, dia_semana, hora_inicio, hora_fin, activo
       )
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING calendario_id, junta_id, sector_id, dia_semana, hora_inicio, hora_fin, activo`,
      [
        juntaId,
        data.sectorId,
        data.diaSemana,
        data.horaInicio,
        data.horaFin,
        data.activo ?? true,
      ],
    );

    return this.toRecord(result.rows[0]!);
  }

  async update(
    juntaId: number,
    id: number,
    data: UpdateCalendarioInput,
  ): Promise<CalendarioRecord> {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.sectorId !== undefined) {
      values.push(data.sectorId);
      fields.push(`sector_id = $${values.length}`);
    }
    if (data.diaSemana !== undefined) {
      values.push(data.diaSemana);
      fields.push(`dia_semana = $${values.length}`);
    }
    if (data.horaInicio !== undefined) {
      values.push(data.horaInicio);
      fields.push(`hora_inicio = $${values.length}`);
    }
    if (data.horaFin !== undefined) {
      values.push(data.horaFin);
      fields.push(`hora_fin = $${values.length}`);
    }
    if (data.activo !== undefined) {
      values.push(data.activo);
      fields.push(`activo = $${values.length}`);
    }

    if (fields.length === 0) {
      const existing = await this.findById(juntaId, id);
      if (!existing) throw new Error('Horario no encontrado');
      return existing;
    }

    values.push(juntaId, id);
    const result = await this.pool.query<CalendarioRow>(
      `UPDATE public.calendario_distribucion
       SET ${fields.join(', ')}
       WHERE junta_id = $${values.length - 1} AND calendario_id = $${values.length}
       RETURNING calendario_id, junta_id, sector_id, dia_semana, hora_inicio, hora_fin, activo`,
      values,
    );

    if (!result.rows[0]) throw new Error('Horario no encontrado');
    return this.toRecord(result.rows[0]);
  }

  async setActive(juntaId: number, id: number, activo: boolean): Promise<void> {
    const result = await this.pool.query(
      `UPDATE public.calendario_distribucion
       SET activo = $1
       WHERE junta_id = $2 AND calendario_id = $3`,
      [activo, juntaId, id],
    );

    if (result.rowCount === 0) throw new Error('Horario no encontrado');
  }

  private toRecord(row: CalendarioRow): CalendarioRecord {
    return {
      calendarioId: row.calendario_id,
      juntaId: row.junta_id,
      sectorId: row.sector_id,
      diaSemana: row.dia_semana,
      horaInicio: typeof row.hora_inicio === 'string' ? row.hora_inicio.slice(0, 5) : String(row.hora_inicio),
      horaFin: typeof row.hora_fin === 'string' ? row.hora_fin.slice(0, 5) : String(row.hora_fin),
      activo: row.activo,
      sectorNombre: row.sector_nombre ?? null,
    };
  }
}

