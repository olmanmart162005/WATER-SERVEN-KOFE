import type { Pool } from 'pg';
import type {
  SectorInput,
  UpdateSectorInput,
  CalleInput,
  UpdateCalleInput,
  TipoTarifaInput,
  UpdateTipoTarifaInput,
  TarifaInput,
  UpdateTarifaInput,
} from './catalogos.schema.js';
import type {
  CatalogosRepository,
  SectorRecord,
  CalleRecord,
  TipoTarifaRecord,
  TarifaRecord,
} from './catalogos.service.js';
import type {
  CreateCalendarioInput,
  UpdateCalendarioInput,
} from './calendario.schema.js';
import type { CalendarioRecord } from './calendario.service.js';

type SectorRow = {
  sector_id: number;
  junta_id: number;
  nombre: string;
  activo: boolean;
};

type CalleRow = {
  calle_id: number;
  junta_id: number;
  sector_id: number | null;
  nombre: string;
  activa: boolean;
  sector_nombre?: string | null;
};

type TipoTarifaRow = {
  tipo_tarifa_id: number;
  junta_id: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
};

type TarifaRow = {
  tarifa_id: number;
  junta_id: number;
  tipo_tarifa_id: number;
  monto_mensual: string | number;
  vigente_desde: string;
  vigente_hasta: string | null;
  tipo_tarifa_nombre?: string | null;
};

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

export class PostgresCatalogosRepository implements CatalogosRepository {
  constructor(private readonly pool: Pool) {}

  // ==================== SECTORES ====================
  async listarSectores(juntaId: number): Promise<SectorRecord[]> {
    const result = await this.pool.query<SectorRow>(
      `SELECT sector_id, junta_id, nombre, activo
       FROM public.sectores
       WHERE junta_id = $1
       ORDER BY nombre ASC`,
      [juntaId],
    );
    return result.rows.map(this.toSectorRecord);
  }

  async findSectorById(juntaId: number, sectorId: number): Promise<SectorRecord | null> {
    const result = await this.pool.query<SectorRow>(
      `SELECT sector_id, junta_id, nombre, activo
       FROM public.sectores
       WHERE junta_id = $1 AND sector_id = $2`,
      [juntaId, sectorId],
    );
    return result.rows[0] ? this.toSectorRecord(result.rows[0]) : null;
  }

  async crearSector(juntaId: number, data: SectorInput): Promise<SectorRecord> {
    const result = await this.pool.query<SectorRow>(
      `INSERT INTO public.sectores (junta_id, nombre, activo)
       VALUES ($1, $2, $3)
       RETURNING sector_id, junta_id, nombre, activo`,
      [juntaId, data.nombre, data.activo ?? true],
    );
    return this.toSectorRecord(result.rows[0]!);
  }

  async actualizarSector(
    juntaId: number,
    sectorId: number,
    data: UpdateSectorInput,
  ): Promise<SectorRecord> {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.nombre !== undefined) {
      values.push(data.nombre);
      fields.push(`nombre = $${values.length}`);
    }
    if (data.activo !== undefined) {
      values.push(data.activo);
      fields.push(`activo = $${values.length}`);
    }

    if (fields.length === 0) {
      const existing = await this.findSectorById(juntaId, sectorId);
      if (!existing) throw new Error('Sector no encontrado');
      return existing;
    }

    values.push(juntaId, sectorId);
    const result = await this.pool.query<SectorRow>(
      `UPDATE public.sectores
       SET ${fields.join(', ')}
       WHERE junta_id = $${values.length - 1} AND sector_id = $${values.length}
       RETURNING sector_id, junta_id, nombre, activo`,
      values,
    );
    if (!result.rows[0]) throw new Error('Sector no encontrado');
    return this.toSectorRecord(result.rows[0]);
  }

  async cambiarEstadoSector(
    juntaId: number,
    sectorId: number,
    activo: boolean,
  ): Promise<void> {
    const result = await this.pool.query(
      `UPDATE public.sectores SET activo = $1 WHERE junta_id = $2 AND sector_id = $3`,
      [activo, juntaId, sectorId],
    );
    if (result.rowCount === 0) throw new Error('Sector no encontrado');
  }

  // ==================== CALLES ====================
  async listarCalles(juntaId: number, sectorId?: number): Promise<CalleRecord[]> {
    let query = `
      SELECT c.calle_id, c.junta_id, c.sector_id, c.nombre, c.activa, s.nombre AS sector_nombre
      FROM public.calles c
      LEFT JOIN public.sectores s ON c.sector_id = s.sector_id AND c.junta_id = s.junta_id
      WHERE c.junta_id = $1
    `;
    const params: unknown[] = [juntaId];

    if (sectorId !== undefined) {
      params.push(sectorId);
      query += ` AND c.sector_id = $${params.length}`;
    }

    query += ` ORDER BY c.nombre ASC`;

    const result = await this.pool.query<CalleRow>(query, params);
    return result.rows.map(this.toCalleRecord);
  }

  async findCalleById(juntaId: number, calleId: number): Promise<CalleRecord | null> {
    const result = await this.pool.query<CalleRow>(
      `SELECT c.calle_id, c.junta_id, c.sector_id, c.nombre, c.activa, s.nombre AS sector_nombre
       FROM public.calles c
       LEFT JOIN public.sectores s ON c.sector_id = s.sector_id AND c.junta_id = s.junta_id
       WHERE c.junta_id = $1 AND c.calle_id = $2`,
      [juntaId, calleId],
    );
    return result.rows[0] ? this.toCalleRecord(result.rows[0]) : null;
  }

  async crearCalle(juntaId: number, data: CalleInput): Promise<CalleRecord> {
    const result = await this.pool.query<CalleRow>(
      `INSERT INTO public.calles (junta_id, sector_id, nombre, activa)
       VALUES ($1, $2, $3, $4)
       RETURNING calle_id, junta_id, sector_id, nombre, activa`,
      [juntaId, data.sectorId ?? null, data.nombre, data.activa ?? true],
    );
    return this.toCalleRecord(result.rows[0]!);
  }

  async actualizarCalle(
    juntaId: number,
    calleId: number,
    data: UpdateCalleInput,
  ): Promise<CalleRecord> {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.sectorId !== undefined) {
      values.push(data.sectorId);
      fields.push(`sector_id = $${values.length}`);
    }
    if (data.nombre !== undefined) {
      values.push(data.nombre);
      fields.push(`nombre = $${values.length}`);
    }
    if (data.activa !== undefined) {
      values.push(data.activa);
      fields.push(`activa = $${values.length}`);
    }

    if (fields.length === 0) {
      const existing = await this.findCalleById(juntaId, calleId);
      if (!existing) throw new Error('Calle no encontrada');
      return existing;
    }

    values.push(juntaId, calleId);
    const result = await this.pool.query<CalleRow>(
      `UPDATE public.calles
       SET ${fields.join(', ')}
       WHERE junta_id = $${values.length - 1} AND calle_id = $${values.length}
       RETURNING calle_id, junta_id, sector_id, nombre, activa`,
      values,
    );
    if (!result.rows[0]) throw new Error('Calle no encontrada');
    return this.toCalleRecord(result.rows[0]);
  }

  async cambiarEstadoCalle(
    juntaId: number,
    calleId: number,
    activa: boolean,
  ): Promise<void> {
    const result = await this.pool.query(
      `UPDATE public.calles SET activa = $1 WHERE junta_id = $2 AND calle_id = $3`,
      [activa, juntaId, calleId],
    );
    if (result.rowCount === 0) throw new Error('Calle no encontrada');
  }

  // ==================== TIPOS DE TARIFA ====================
  async listarTiposTarifa(juntaId: number): Promise<TipoTarifaRecord[]> {
    const result = await this.pool.query<TipoTarifaRow>(
      `SELECT tipo_tarifa_id, junta_id, nombre, descripcion, activo
       FROM public.tipos_tarifa
       WHERE junta_id = $1
       ORDER BY nombre ASC`,
      [juntaId],
    );
    return result.rows.map(this.toTipoTarifaRecord);
  }

  async findTipoTarifaById(juntaId: number, tipoTarifaId: number): Promise<TipoTarifaRecord | null> {
    const result = await this.pool.query<TipoTarifaRow>(
      `SELECT tipo_tarifa_id, junta_id, nombre, descripcion, activo
       FROM public.tipos_tarifa
       WHERE junta_id = $1 AND tipo_tarifa_id = $2`,
      [juntaId, tipoTarifaId],
    );
    return result.rows[0] ? this.toTipoTarifaRecord(result.rows[0]) : null;
  }

  async crearTipoTarifa(juntaId: number, data: TipoTarifaInput): Promise<TipoTarifaRecord> {
    const result = await this.pool.query<TipoTarifaRow>(
      `INSERT INTO public.tipos_tarifa (junta_id, nombre, descripcion, activo)
       VALUES ($1, $2, $3, $4)
       RETURNING tipo_tarifa_id, junta_id, nombre, descripcion, activo`,
      [juntaId, data.nombre, data.descripcion ?? null, data.activo ?? true],
    );
    return this.toTipoTarifaRecord(result.rows[0]!);
  }

  async actualizarTipoTarifa(
    juntaId: number,
    tipoTarifaId: number,
    data: UpdateTipoTarifaInput,
  ): Promise<TipoTarifaRecord> {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.nombre !== undefined) {
      values.push(data.nombre);
      fields.push(`nombre = $${values.length}`);
    }
    if (data.descripcion !== undefined) {
      values.push(data.descripcion);
      fields.push(`descripcion = $${values.length}`);
    }
    if (data.activo !== undefined) {
      values.push(data.activo);
      fields.push(`activo = $${values.length}`);
    }

    if (fields.length === 0) {
      const existing = await this.findTipoTarifaById(juntaId, tipoTarifaId);
      if (!existing) throw new Error('Tipo de tarifa no encontrado');
      return existing;
    }

    values.push(juntaId, tipoTarifaId);
    const result = await this.pool.query<TipoTarifaRow>(
      `UPDATE public.tipos_tarifa
       SET ${fields.join(', ')}
       WHERE junta_id = $${values.length - 1} AND tipo_tarifa_id = $${values.length}
       RETURNING tipo_tarifa_id, junta_id, nombre, descripcion, activo`,
      values,
    );
    if (!result.rows[0]) throw new Error('Tipo de tarifa no encontrado');
    return this.toTipoTarifaRecord(result.rows[0]);
  }

  async cambiarEstadoTipoTarifa(
    juntaId: number,
    tipoTarifaId: number,
    activo: boolean,
  ): Promise<void> {
    const result = await this.pool.query(
      `UPDATE public.tipos_tarifa SET activo = $1 WHERE junta_id = $2 AND tipo_tarifa_id = $3`,
      [activo, juntaId, tipoTarifaId],
    );
    if (result.rowCount === 0) throw new Error('Tipo de tarifa no encontrado');
  }

  // ==================== TARIFAS ====================
  async listarTarifas(juntaId: number, tipoTarifaId?: number): Promise<TarifaRecord[]> {
    let query = `
      SELECT t.tarifa_id, t.junta_id, t.tipo_tarifa_id, t.monto_mensual,
             t.vigente_desde, t.vigente_hasta, tt.nombre AS tipo_tarifa_nombre
      FROM public.tarifas t
      INNER JOIN public.tipos_tarifa tt ON t.tipo_tarifa_id = tt.tipo_tarifa_id AND t.junta_id = tt.junta_id
      WHERE t.junta_id = $1
    `;
    const params: unknown[] = [juntaId];

    if (tipoTarifaId !== undefined) {
      params.push(tipoTarifaId);
      query += ` AND t.tipo_tarifa_id = $${params.length}`;
    }

    query += ` ORDER BY t.vigente_desde DESC`;

    const result = await this.pool.query<TarifaRow>(query, params);
    return result.rows.map(this.toTarifaRecord);
  }

  async findTarifaById(juntaId: number, tarifaId: number): Promise<TarifaRecord | null> {
    const result = await this.pool.query<TarifaRow>(
      `SELECT t.tarifa_id, t.junta_id, t.tipo_tarifa_id, t.monto_mensual,
              t.vigente_desde, t.vigente_hasta, tt.nombre AS tipo_tarifa_nombre
       FROM public.tarifas t
       INNER JOIN public.tipos_tarifa tt ON t.tipo_tarifa_id = tt.tipo_tarifa_id AND t.junta_id = tt.junta_id
       WHERE t.junta_id = $1 AND t.tarifa_id = $2`,
      [juntaId, tarifaId],
    );
    return result.rows[0] ? this.toTarifaRecord(result.rows[0]) : null;
  }

  async crearTarifa(juntaId: number, data: TarifaInput): Promise<TarifaRecord> {
    const result = await this.pool.query<TarifaRow>(
      `INSERT INTO public.tarifas (junta_id, tipo_tarifa_id, monto_mensual, vigente_desde, vigente_hasta)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING tarifa_id, junta_id, tipo_tarifa_id, monto_mensual, vigente_desde, vigente_hasta`,
      [juntaId, data.tipoTarifaId, data.montoMensual, data.vigenteDesde, data.vigenteHasta ?? null],
    );
    return this.toTarifaRecord(result.rows[0]!);
  }

  async actualizarTarifa(
    juntaId: number,
    tarifaId: number,
    data: UpdateTarifaInput,
  ): Promise<TarifaRecord> {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.tipoTarifaId !== undefined) {
      values.push(data.tipoTarifaId);
      fields.push(`tipo_tarifa_id = $${values.length}`);
    }
    if (data.montoMensual !== undefined) {
      values.push(data.montoMensual);
      fields.push(`monto_mensual = $${values.length}`);
    }
    if (data.vigenteDesde !== undefined) {
      values.push(data.vigenteDesde);
      fields.push(`vigente_desde = $${values.length}`);
    }
    if (data.vigenteHasta !== undefined) {
      values.push(data.vigenteHasta);
      fields.push(`vigente_hasta = $${values.length}`);
    }

    if (fields.length === 0) {
      const existing = await this.findTarifaById(juntaId, tarifaId);
      if (!existing) throw new Error('Tarifa no encontrada');
      return existing;
    }

    values.push(juntaId, tarifaId);
    const result = await this.pool.query<TarifaRow>(
      `UPDATE public.tarifas
       SET ${fields.join(', ')}
       WHERE junta_id = $${values.length - 1} AND tarifa_id = $${values.length}
       RETURNING tarifa_id, junta_id, tipo_tarifa_id, monto_mensual, vigente_desde, vigente_hasta`,
      values,
    );
    if (!result.rows[0]) throw new Error('Tarifa no encontrada');
    return this.toTarifaRecord(result.rows[0]);
  }

  // ==================== CALENDARIO (dentro de Catálogos) ====================
  async listarCalendario(juntaId: number, sectorId?: number): Promise<CalendarioRecord[]> {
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
    return result.rows.map(this.toCalendarioRecord);
  }

  async findCalendarioById(juntaId: number, calendarioId: number): Promise<CalendarioRecord | null> {
    const result = await this.pool.query<CalendarioRow>(
      `SELECT cd.calendario_id, cd.junta_id, cd.sector_id, cd.dia_semana,
              cd.hora_inicio, cd.hora_fin, cd.activo, s.nombre AS sector_nombre
       FROM public.calendario_distribucion cd
       INNER JOIN public.sectores s ON cd.sector_id = s.sector_id AND cd.junta_id = s.junta_id
       WHERE cd.junta_id = $1 AND cd.calendario_id = $2`,
      [juntaId, calendarioId],
    );
    return result.rows[0] ? this.toCalendarioRecord(result.rows[0]) : null;
  }

  async crearCalendario(juntaId: number, data: CreateCalendarioInput): Promise<CalendarioRecord> {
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
    return this.toCalendarioRecord(result.rows[0]!);
  }

  async actualizarCalendario(
    juntaId: number,
    calendarioId: number,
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
      const existing = await this.findCalendarioById(juntaId, calendarioId);
      if (!existing) throw new Error('Horario no encontrado');
      return existing;
    }

    values.push(juntaId, calendarioId);
    const result = await this.pool.query<CalendarioRow>(
      `UPDATE public.calendario_distribucion
       SET ${fields.join(', ')}
       WHERE junta_id = $${values.length - 1} AND calendario_id = $${values.length}
       RETURNING calendario_id, junta_id, sector_id, dia_semana, hora_inicio, hora_fin, activo`,
      values,
    );
    if (!result.rows[0]) throw new Error('Horario no encontrado');
    return this.toCalendarioRecord(result.rows[0]);
  }

  async cambiarEstadoCalendario(
    juntaId: number,
    calendarioId: number,
    activo: boolean,
  ): Promise<void> {
    const result = await this.pool.query(
      `UPDATE public.calendario_distribucion SET activo = $1 WHERE junta_id = $2 AND calendario_id = $3`,
      [activo, juntaId, calendarioId],
    );
    if (result.rowCount === 0) throw new Error('Horario no encontrado');
  }

  // ==================== MAPPERS ====================
  private toSectorRecord(row: SectorRow): SectorRecord {
    return {
      sectorId: row.sector_id,
      juntaId: row.junta_id,
      nombre: row.nombre,
      activo: row.activo,
    };
  }

  private toCalleRecord(row: CalleRow): CalleRecord {
    return {
      calleId: row.calle_id,
      juntaId: row.junta_id,
      sectorId: row.sector_id,
      nombre: row.nombre,
      activa: row.activa,
      sectorNombre: row.sector_nombre ?? null,
    };
  }

  private toTipoTarifaRecord(row: TipoTarifaRow): TipoTarifaRecord {
    return {
      tipoTarifaId: row.tipo_tarifa_id,
      juntaId: row.junta_id,
      nombre: row.nombre,
      descripcion: row.descripcion ?? null,
      activo: row.activo,
    };
  }

  private toTarifaRecord(row: TarifaRow): TarifaRecord {
    return {
      tarifaId: row.tarifa_id,
      juntaId: row.junta_id,
      tipoTarifaId: row.tipo_tarifa_id,
      montoMensual: Number(row.monto_mensual),
      vigenteDesde: typeof row.vigente_desde === 'string' ? row.vigente_desde : new Date(row.vigente_desde).toISOString().slice(0, 10),
      vigenteHasta: row.vigente_hasta ? (typeof row.vigente_hasta === 'string' ? row.vigente_hasta : new Date(row.vigente_hasta).toISOString().slice(0, 10)) : null,
      tipoTarifaNombre: row.tipo_tarifa_nombre ?? null,
    };
  }

  private toCalendarioRecord(row: CalendarioRow): CalendarioRecord {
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

