import type { QueryResultRow } from 'pg';
import { AppError } from '../errors/app-error.js';

export interface SqlConnection {
  query<T extends QueryResultRow = QueryResultRow>(text: string, values?: unknown[]): Promise<{ rows: T[] }>;
}
export interface SqlPool extends SqlConnection {
  connect(): Promise<SqlConnection & { release(): void }>;
}
export type User = {
  id: number; username: string; email: string; name: string; passwordHash: string;
  active: boolean; superadmin: boolean; mustChangePassword: boolean; authVersion: number;
};
export type Session = {
  id: string; userId: number; version: number; expiresAt: Date; lastUsed: Date; revokedAt: Date | null;
};
export type Identity = { userId: number; sessionId: string };
export const userColumns = `usuario_id AS id, nombre_usuario AS username, correo AS email,
  nombre_completo AS name, password_hash AS "passwordHash", activo AS active,
  es_superadmin AS superadmin, debe_cambiar_password AS "mustChangePassword", auth_version AS "authVersion"`;
export function publicUser(user: User) {
  const { passwordHash: _hash, authVersion: _version, ...safe } = user;
  return safe;
}

export class SecurityTx {
  constructor(readonly connection: SqlConnection) {}
  async rows<T extends QueryResultRow = QueryResultRow>(query: string, args: unknown[] = []): Promise<T[]> {
    return (await this.connection.query<T>(query, args)).rows;
  }
  async user(id: number, lock = false): Promise<User | undefined> {
    return (await this.rows<User>(`SELECT ${userColumns} FROM public.usuarios WHERE usuario_id=$1 ${lock ? 'FOR UPDATE' : ''}`, [id]))[0];
  }
  async loginUser(login: string): Promise<User | undefined> {
    // Dos identidades podrían cruzar nombre_usuario y correo: el login con @ se interpreta como correo.
    const column = login.includes('@') ? 'correo' : 'nombre_usuario';
    return (await this.rows<User>(`SELECT ${userColumns} FROM public.usuarios WHERE lower(btrim(${column}))=lower(btrim($1)) FOR UPDATE`, [login]))[0];
  }
  async session(id: string): Promise<Session | undefined> {
    return (await this.rows<Session>(`SELECT sesion_id AS id, usuario_id AS "userId", version_credencial AS version,
      vence_en AS "expiresAt", ultimo_uso AS "lastUsed", revocada_en AS "revokedAt"
      FROM public.auth_sesiones WHERE sesion_id=$1 FOR UPDATE`, [id]))[0];
  }
  async audit(userId: number, juntaId: number | null, action: string, table: string, recordId: number | null = null,
    detail: Record<string, string | number | boolean | number[] | string[] | null> = {}) {
    await this.rows(`INSERT INTO public.bitacora(usuario_id,junta_id,accion,tabla,registro_id,detalle)
      VALUES($1,$2,$3,$4,$5,$6)`, [userId, juntaId, action, table, recordId, JSON.stringify({ module: 'security', ...detail })]);
  }
  async memberships(userId: number) {
    const rows = await this.rows<{ id: number; name: string; roleId: number; role: string; permission: string | null }>(`
      SELECT j.junta_id AS id,j.nombre AS name,r.rol_id AS "roleId",r.nombre AS role,p.codigo AS permission
      FROM public.usuario_junta_rol m JOIN public.juntas j USING(junta_id)
      JOIN public.roles r USING(rol_id) LEFT JOIN public.rol_permiso rp USING(rol_id)
      LEFT JOIN public.permisos p USING(permiso_id)
      WHERE m.usuario_id=$1 AND m.activo AND j.activa ORDER BY j.junta_id,r.rol_id,p.codigo`, [userId]);
    const juntas = new Map<number, { id: number; name: string; roles: { id: number; name: string }[]; permissions: string[] }>();
    for (const row of rows) {
      const junta = juntas.get(row.id) ?? { id: row.id, name: row.name, roles: [], permissions: [] };
      if (!junta.roles.some((r) => r.id === row.roleId)) junta.roles.push({ id: row.roleId, name: row.role });
      if (row.permission && !junta.permissions.includes(row.permission)) junta.permissions.push(row.permission);
      juntas.set(row.id, junta);
    }
    return [...juntas.values()];
  }
  async authorize(user: User, juntaId: number, permission: string) {
    const junta = (await this.rows<{ active: boolean }>('SELECT activa AS active FROM public.juntas WHERE junta_id=$1', [juntaId]))[0];
    if (!junta?.active) throw new AppError('FORBIDDEN', 'Junta no disponible o acceso no autorizado');
    if (user.superadmin) return;
    const memberships = await this.memberships(user.id);
    if (!memberships.find((j) => j.id === juntaId)?.permissions.includes(permission)) {
      throw new AppError('FORBIDDEN', 'No tiene permisos para esta acción en la junta');
    }
  }
  async rolePermissions(roleId: number): Promise<string[]> {
    return (await this.rows<{ code: string }>(`SELECT p.codigo AS code FROM public.permisos p
      JOIN public.rol_permiso rp USING(permiso_id) WHERE rp.rol_id=$1`, [roleId])).map((r) => r.code);
  }
  async checkRoles(actor: User, juntaId: number, roleIds: number[]) {
    const allowed = await this.rows<{ id: number }>('SELECT rol_id AS id FROM public.junta_roles_asignables WHERE junta_id=$1', [juntaId]);
    const own = new Set((await this.memberships(actor.id)).find((j) => j.id === juntaId)?.permissions ?? []);
    for (const roleId of roleIds) {
      if (!allowed.some((r) => r.id === roleId)) throw new AppError('FORBIDDEN', 'Rol no habilitado para la junta');
      if (!actor.superadmin && (await this.rolePermissions(roleId)).some((p) => !own.has(p))) {
        throw new AppError('FORBIDDEN', 'No puede conceder permisos superiores a los propios');
      }
    }
  }
  async revokeUserSessions(userId: number, now: Date) {
    await this.rows('UPDATE public.auth_sesiones SET revocada_en=$2 WHERE usuario_id=$1 AND revocada_en IS NULL', [userId, now]);
    await this.rows('UPDATE public.auth_recuperaciones SET usado_en=$2 WHERE usuario_id=$1 AND usado_en IS NULL', [userId, now]);
  }
}

export class SecurityRepository {
  constructor(readonly pool: SqlPool) {}
  async transaction<T>(work: (tx: SecurityTx) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(new SecurityTx(client));
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      const code = (error as { code?: string }).code;
      if (code === '23505') throw new AppError('CONFLICT', 'El usuario, correo o código ya existe');
      if (code === '23503') throw new AppError('CONFLICT', 'La relación solicitada no está disponible');
      throw error;
    } finally {
      client.release();
    }
  }
}
