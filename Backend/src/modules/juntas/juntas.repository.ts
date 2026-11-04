import type { Pool } from 'pg';
import type { CreateJuntaInput, UpdateJuntaInput } from './juntas.schema.js';
import type { JuntasRepository, JuntaRecord } from './juntas.service.js';

type JuntaRow = {
  junta_id: number;
  nombre: string;
  departamento: string | null;
  municipio: string | null;
  direccion: string | null;
  personeria_juridica: string | null;
  telefono: string | null;
  correo: string | null;
  logo_url: string | null;
  activa: boolean;
  fecha_creacion?: string;
};

const SELECT_FIELDS = `
  junta_id, nombre, departamento, municipio, direccion,
  personeria_juridica, telefono, correo, logo_url, activa, fecha_creacion
`;

export class PostgresJuntasRepository implements JuntasRepository {
  constructor(private readonly pool: Pool) {}

  async findAll(): Promise<JuntaRecord[]> {
    const result = await this.pool.query<JuntaRow>(
      `SELECT ${SELECT_FIELDS}
       FROM public.juntas
       ORDER BY nombre ASC`,
    );

    return result.rows.map(this.toRecord);
  }

  async findById(id: number): Promise<JuntaRecord | null> {
    const result = await this.pool.query<JuntaRow>(
      `SELECT ${SELECT_FIELDS}
       FROM public.juntas
       WHERE junta_id = $1`,
      [id],
    );

    return result.rows[0] ? this.toRecord(result.rows[0]) : null;
  }

  async create(data: CreateJuntaInput): Promise<JuntaRecord> {
    const result = await this.pool.query<JuntaRow>(
      `INSERT INTO public.juntas (
         nombre, departamento, municipio, direccion,
         personeria_juridica, telefono, correo, logo_url, activa
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING ${SELECT_FIELDS}`,
      [
        data.nombre,
        data.departamento ?? null,
        data.municipio ?? null,
        data.direccion ?? null,
        data.personeriaJuridica ?? null,
        data.telefono ?? null,
        data.correo ?? null,
        data.logoUrl ?? null,
        data.activa ?? true,
      ],
    );

    return this.toRecord(result.rows[0]!);
  }

  async update(id: number, data: UpdateJuntaInput): Promise<JuntaRecord> {
    const fields: string[] = [];
    const values: unknown[] = [];

    const columnMapping: Record<keyof UpdateJuntaInput, string> = {
      nombre: 'nombre',
      departamento: 'departamento',
      municipio: 'municipio',
      direccion: 'direccion',
      personeriaJuridica: 'personeria_juridica',
      telefono: 'telefono',
      correo: 'correo',
      logoUrl: 'logo_url',
      activa: 'activa',
    };

    for (const [key, column] of Object.entries(columnMapping)) {
      const val = (data as any)[key];
      if (val !== undefined) {
        values.push(val);
        fields.push(`${column} = $${values.length}`);
      }
    }

    if (fields.length === 0) {
      const junta = await this.findById(id);
      if (!junta) {
        throw new Error('La junta no existe');
      }
      return junta;
    }

    values.push(id);

    const result = await this.pool.query<JuntaRow>(
      `UPDATE public.juntas
       SET ${fields.join(', ')}
       WHERE junta_id = $${values.length}
       RETURNING ${SELECT_FIELDS}`,
      values,
    );

    if (!result.rows[0]) {
      throw new Error('La junta no existe');
    }

    return this.toRecord(result.rows[0]);
  }

  async setActive(id: number, activa: boolean): Promise<void> {
    const result = await this.pool.query(
      `UPDATE public.juntas SET activa = $1 WHERE junta_id = $2`,
      [activa, id],
    );

    if (result.rowCount === 0) {
      throw new Error('La junta no existe');
    }
  }

  private toRecord(row: JuntaRow): JuntaRecord {
    return {
      id: row.junta_id,
      nombre: row.nombre,
      departamento: row.departamento ?? null,
      municipio: row.municipio ?? null,
      direccion: row.direccion ?? null,
      personeriaJuridica: row.personeria_juridica ?? null,
      telefono: row.telefono ?? null,
      correo: row.correo ?? null,
      logoUrl: row.logo_url ?? null,
      activa: row.activa,
      fechaCreacion: row.fecha_creacion,
    };
  }
}
