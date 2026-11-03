import { randomUUID } from 'node:crypto';
import { AppError } from '../errors/app-error.js';
import { AccessTokens, hashPassword, randomToken, tokenHash, verifyPassword } from './crypto.js';
import { publicUser, SecurityRepository, type Identity, type SecurityTx, type Session, type User } from './repository.js';

export interface ResetMailer { sendReset(email: string, token: string): Promise<void> }
export type SecuritySettings = { accessSeconds: number; sessionSeconds: number; idleSeconds: number; resetSeconds: number };
export const defaultSecuritySettings: SecuritySettings = {
  accessSeconds: 900, sessionSeconds: 28800, idleSeconds: 1800, resetSeconds: 900,
};
export type NewUser = { username: string; email: string; name: string; password: string; roleIds: number[] };
export type MemberView = { id: number; username: string; email: string; name: string; active: boolean; mustChangePassword: boolean; membershipActive: boolean; roleIds: number[] };
export type RoleView = { id: number; code: string; name: string; description: string | null; permissions: string[] };
const unauthenticated = () => new AppError('UNAUTHORIZED', 'Sesión no válida o vencida');
const globalOnly = (user: User) => {
  if (!user.superadmin) throw new AppError('FORBIDDEN', 'Esta operación requiere superadministrador');
};

export class SecurityService {
  private constructor(
    readonly repository: SecurityRepository,
    readonly tokens: AccessTokens,
    readonly mailer: ResetMailer,
    readonly settings: SecuritySettings,
    readonly now: () => Date,
    private readonly dummyHash: string,
  ) {}
  static async create(repository: SecurityRepository, secret: string, mailer: ResetMailer,
    settings: SecuritySettings = defaultSecuritySettings, now: () => Date = () => new Date()) {
    return new SecurityService(repository, new AccessTokens(secret, settings.accessSeconds, now), mailer, settings, now,
      await hashPassword(randomToken()));
  }
  identity(token: string) { return this.tokens.verify(token); }
  private validSession(user: User | undefined, session: Session | undefined, now: Date): asserts user is User {
    if (!user?.active || !session || session.userId !== user.id || session.version !== user.authVersion ||
      session.revokedAt || session.expiresAt.getTime() <= now.getTime() ||
      session.lastUsed.getTime() + this.settings.idleSeconds * 1000 <= now.getTime()) throw unauthenticated();
  }
  async withActor<T>(identity: Identity, work: (tx: SecurityTx, user: User) => Promise<T>, allowPasswordChange = false): Promise<T> {
    return this.repository.transaction(async (tx) => {
      const now = this.now();
      const user = await tx.user(identity.userId, true);
      const session = await tx.session(identity.sessionId);
      this.validSession(user, session, now);
      if (user.mustChangePassword && !allowPasswordChange) throw new AppError('FORBIDDEN', 'Debe cambiar su contraseña antes de continuar');
      await tx.rows('UPDATE public.auth_sesiones SET ultimo_uso=$2 WHERE sesion_id=$1', [identity.sessionId, now]);
      return work(tx, user);
    });
  }
  async authorize(identity: Identity, juntaId: number, permission: string) {
    return this.withActor(identity, async (tx, user) => {
      await tx.authorize(user, juntaId, permission);
      return publicUser(user);
    });
  }
  private async issue(tx: SecurityTx, user: User, sessionId: string, expiresAt: Date) {
    const refreshToken = `${sessionId}.${randomToken()}`;
    await tx.rows(`INSERT INTO public.auth_refresh_tokens(token_hash,sesion_id,creada_en,vence_en)
      VALUES($1,$2,$3,$4)`, [tokenHash(refreshToken), sessionId, this.now(), expiresAt]);
    const accessToken = await this.tokens.sign({ userId: user.id, sessionId });
    return { accessToken, expiresIn: this.settings.accessSeconds, refreshToken, user: publicUser(user), juntas: await tx.memberships(user.id) };
  }
  async login(login: string, password: string) {
    return this.repository.transaction(async (tx) => {
      let user = await tx.loginUser(login);
      const valid = await verifyPassword(user?.passwordHash ?? this.dummyHash, password);
      if (!valid || !user?.active) throw new AppError('UNAUTHORIZED', 'Credenciales inválidas');
      if (!user.passwordHash.startsWith('$argon2id$')) {
        const hash = await hashPassword(password);
        await tx.rows('UPDATE public.usuarios SET password_hash=$2 WHERE usuario_id=$1', [user.id, hash]);
        user = (await tx.user(user.id))!;
      }
      const now = this.now();
      const sessionId = randomUUID();
      const expiresAt = new Date(now.getTime() + this.settings.sessionSeconds * 1000);
      await tx.rows(`INSERT INTO public.auth_sesiones(sesion_id,usuario_id,version_credencial,creada_en,ultimo_uso,vence_en)
        VALUES($1,$2,$3,$4,$4,$5)`, [sessionId, user.id, user.authVersion, now, expiresAt]);
      await tx.rows('UPDATE public.usuarios SET ultimo_acceso=$2 WHERE usuario_id=$1', [user.id, now]);
      await tx.audit(user.id, null, 'LOGIN', 'auth_sesiones');
      return this.issue(tx, user, sessionId, expiresAt);
    });
  }
  async refresh(raw: string) {
    if (!/^[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}$/.test(raw)) throw unauthenticated();
    const sessionId = raw.slice(0, 36);
    const result = await this.repository.transaction(async (tx) => {
      const owner = (await tx.rows<{ id: number }>('SELECT usuario_id AS id FROM public.auth_sesiones WHERE sesion_id=$1', [sessionId]))[0];
      if (!owner) return null;
      const user = await tx.user(owner.id, true);
      const session = await tx.session(sessionId);
      this.validSession(user, session, this.now());
      const token = (await tx.rows<{ usedAt: Date | null; expiresAt: Date }>(`SELECT usado_en AS "usedAt",vence_en AS "expiresAt"
        FROM public.auth_refresh_tokens WHERE token_hash=$1 AND sesion_id=$2 FOR UPDATE`, [tokenHash(raw), sessionId]))[0];
      if (!token) return null;
      if (token.usedAt) {
        await tx.rows('UPDATE public.auth_sesiones SET revocada_en=$2 WHERE sesion_id=$1', [sessionId, this.now()]);
        await tx.audit(user.id, null, 'REFRESH_REUTILIZADO', 'auth_sesiones');
        return null; // COMMIT antes del 401: la revocación debe persistir.
      }
      if (token.expiresAt.getTime() <= this.now().getTime()) return null;
      await tx.rows('UPDATE public.auth_refresh_tokens SET usado_en=$2 WHERE token_hash=$1', [tokenHash(raw), this.now()]);
      await tx.rows('UPDATE public.auth_sesiones SET ultimo_uso=$2 WHERE sesion_id=$1', [sessionId, this.now()]);
      await tx.audit(user.id, null, 'REFRESH', 'auth_sesiones');
      return this.issue(tx, user, sessionId, session!.expiresAt);
    });
    if (!result) throw unauthenticated();
    return result;
  }
  async logout(identity: Identity) {
    await this.withActor(identity, async (tx, user) => {
      await tx.rows('UPDATE public.auth_sesiones SET revocada_en=$2 WHERE sesion_id=$1', [identity.sessionId, this.now()]);
      await tx.audit(user.id, null, 'LOGOUT', 'auth_sesiones');
    }, true);
  }
  me(identity: Identity) {
    return this.withActor(identity, async (tx, user) => ({ user: publicUser(user), juntas: await tx.memberships(user.id) }), true);
  }
  async changePassword(identity: Identity, current: string, next: string) {
    const nextHash = await hashPassword(next);
    await this.withActor(identity, async (tx, user) => {
      if (!await verifyPassword(user.passwordHash, current)) throw new AppError('UNAUTHORIZED', 'Contraseña actual inválida');
      if (await verifyPassword(user.passwordHash, next)) throw new AppError('BAD_REQUEST', 'La nueva contraseña debe ser diferente');
      await tx.rows('UPDATE public.usuarios SET password_hash=$2,debe_cambiar_password=false WHERE usuario_id=$1', [user.id, nextHash]);
      await tx.revokeUserSessions(user.id, this.now());
      await tx.audit(user.id, null, 'CAMBIO_PASSWORD', 'usuarios', user.id);
    }, true);
  }
  async forgotPassword(email: string) {
    const raw = randomToken();
    const hash = tokenHash(raw);
    const recipient = await this.repository.transaction(async (tx) => {
      const user = await tx.loginUser(email);
      if (!user?.active) return null;
      const now = this.now();
      await tx.rows('UPDATE public.auth_recuperaciones SET usado_en=$2 WHERE usuario_id=$1 AND usado_en IS NULL', [user.id, now]);
      await tx.rows(`INSERT INTO public.auth_recuperaciones(token_hash,usuario_id,version_credencial,creada_en,vence_en) VALUES($1,$2,$3,$4,$5)`,
        [hash, user.id, user.authVersion, now, new Date(now.getTime() + this.settings.resetSeconds * 1000)]);
      await tx.audit(user.id, null, 'SOLICITUD_RECUPERACION', 'usuarios', user.id);
      return user.email;
    });
    if (recipient) {
      try { await this.mailer.sendReset(recipient, raw); }
      catch {
        await this.repository.transaction(async (tx) => {
          await tx.rows('UPDATE public.auth_recuperaciones SET usado_en=$2 WHERE token_hash=$1', [hash, this.now()]);
        });
        // Respuesta uniforme para impedir enumeración. Fallos de transporte se supervisan en el mailer.
      }
    }
  }
  async resetPassword(raw: string, password: string) {
    const nextHash = await hashPassword(password);
    await this.repository.transaction(async (tx) => {
      const token = (await tx.rows<{ userId: number }>('SELECT usuario_id AS "userId" FROM public.auth_recuperaciones WHERE token_hash=$1', [tokenHash(raw)]))[0];
      if (!token) throw new AppError('BAD_REQUEST', 'Enlace inválido o vencido');
      const user = await tx.user(token.userId, true);
      const ticket = (await tx.rows<{ usedAt: Date | null; expiresAt: Date; version: number }>(`SELECT usado_en AS "usedAt",vence_en AS "expiresAt",version_credencial AS version
        FROM public.auth_recuperaciones WHERE token_hash=$1 FOR UPDATE`, [tokenHash(raw)]))[0];
      if (!user?.active || !ticket || ticket.version !== user.authVersion || ticket.usedAt || ticket.expiresAt.getTime() <= this.now().getTime()) {
        throw new AppError('BAD_REQUEST', 'Enlace inválido o vencido');
      }
      if (await verifyPassword(user.passwordHash, password)) throw new AppError('BAD_REQUEST', 'La nueva contraseña debe ser diferente');
      await tx.rows('UPDATE public.usuarios SET password_hash=$2,debe_cambiar_password=false WHERE usuario_id=$1', [user.id, nextHash]);
      await tx.revokeUserSessions(user.id, this.now());
      await tx.audit(user.id, null, 'RESET_PASSWORD', 'usuarios', user.id);
    });
  }
  juntas(identity: Identity) {
    return this.withActor(identity, async (tx, user) => user.superadmin
      ? tx.rows<{ id: number; name: string; active: boolean }>('SELECT junta_id AS id,nombre AS name,activa AS active FROM public.juntas ORDER BY junta_id')
      : (await tx.memberships(user.id)).map((j) => ({ id: j.id, name: j.name, active: true })));
  }
  listUsers(identity: Identity, juntaId: number, limit: number, offset: number) {
    return this.withActor(identity, async (tx, actor) => {
      await tx.authorize(actor, juntaId, 'usuarios.ver');
      return tx.rows<MemberView>(`SELECT u.usuario_id AS id,u.nombre_usuario AS username,u.correo AS email,u.nombre_completo AS name,
        u.activo AS active,u.debe_cambiar_password AS "mustChangePassword",
        bool_or(m.activo) AS "membershipActive", array_agg(m.rol_id ORDER BY m.rol_id) AS "roleIds"
        FROM public.usuarios u JOIN public.usuario_junta_rol m USING(usuario_id)
        WHERE m.junta_id=$1 GROUP BY u.usuario_id ORDER BY u.usuario_id LIMIT $2 OFFSET $3`, [juntaId, limit, offset]);
    });
  }
  createUser(identity: Identity, juntaId: number, input: NewUser) {
    return this.withActor(identity, async (tx, actor) => {
      await tx.authorize(actor, juntaId, 'usuarios.crear');
      await tx.authorize(actor, juntaId, 'usuarios.asignar_roles');
      await tx.checkRoles(actor, juntaId, input.roleIds);
      const hash = await hashPassword(input.password);
      const user = (await tx.rows<User>(`INSERT INTO public.usuarios(nombre_usuario,correo,nombre_completo,password_hash,debe_cambiar_password)
        VALUES($1,$2,$3,$4,true) RETURNING ${userColumnsForInsert}`, [input.username, input.email.toLowerCase(), input.name, hash]))[0]!;
      for (const roleId of input.roleIds) {
        await tx.rows('INSERT INTO public.usuario_junta_rol(usuario_id,junta_id,rol_id) VALUES($1,$2,$3)', [user.id, juntaId, roleId]);
      }
      await tx.audit(actor.id, juntaId, 'CREAR_USUARIO', 'usuarios', user.id, { roleIds: input.roleIds });
      return publicUser(user);
    });
  }
  setMembership(identity: Identity, juntaId: number, targetId: number, active: boolean) {
    return this.withActor(identity, async (tx, actor) => {
      await tx.authorize(actor, juntaId, 'usuarios.editar');
      await this.checkTarget(tx, actor, juntaId, targetId);
      const rows = await tx.rows('UPDATE public.usuario_junta_rol SET activo=$3 WHERE junta_id=$1 AND usuario_id=$2 RETURNING rol_id', [juntaId, targetId, active]);
      if (!rows.length) throw new AppError('NOT_FOUND', 'Miembro no encontrado en la junta');
      await tx.audit(actor.id, juntaId, 'ESTADO_MEMBRESIA', 'usuario_junta_rol', targetId, { active });
    });
  }
  private async checkTarget(tx: SecurityTx, actor: User, juntaId: number, targetId: number) {
    const target = await tx.user(targetId, true);
    const membership = await tx.rows('SELECT 1 FROM public.usuario_junta_rol WHERE junta_id=$1 AND usuario_id=$2', [juntaId, targetId]);
    if (!target || (!actor.superadmin && !membership.length)) throw new AppError('NOT_FOUND', 'Miembro no encontrado en la junta');
    if (!actor.superadmin) {
      if (actor.id === targetId || target.superadmin) throw new AppError('FORBIDDEN', 'No puede modificar esta membresía');
      const own = new Set((await tx.memberships(actor.id)).find((j) => j.id === juntaId)?.permissions ?? []);
      const currentRoles = await tx.rows<{ id: number }>('SELECT rol_id AS id FROM public.usuario_junta_rol WHERE junta_id=$1 AND usuario_id=$2', [juntaId, targetId]);
      for (const role of currentRoles) {
        if ((await tx.rolePermissions(role.id)).some((p) => !own.has(p))) throw new AppError('FORBIDDEN', 'No puede modificar una membresía con privilegios superiores');
      }
    }
  }
  setRoles(identity: Identity, juntaId: number, targetId: number, roleIds: number[]) {
    return this.withActor(identity, async (tx, actor) => {
      await tx.authorize(actor, juntaId, 'usuarios.asignar_roles');
      await this.checkTarget(tx, actor, juntaId, targetId);
      await tx.checkRoles(actor, juntaId, roleIds);
      await tx.rows('DELETE FROM public.usuario_junta_rol WHERE junta_id=$1 AND usuario_id=$2', [juntaId, targetId]);
      for (const roleId of roleIds) await tx.rows('INSERT INTO public.usuario_junta_rol(usuario_id,junta_id,rol_id) VALUES($1,$2,$3)', [targetId, juntaId, roleId]);
      await tx.audit(actor.id, juntaId, 'ASIGNAR_ROLES', 'usuario_junta_rol', targetId, { roleIds });
    });
  }
  listRoles(identity: Identity, juntaId?: number) {
    return this.withActor(identity, async (tx, actor) => {
      if (juntaId !== undefined) await tx.authorize(actor, juntaId, 'roles.ver');
      else globalOnly(actor);
      return tx.rows<RoleView>(`SELECT r.rol_id AS id,r.codigo AS code,r.nombre AS name,r.descripcion AS description,
        COALESCE(array_agg(p.codigo ORDER BY p.codigo) FILTER(WHERE p.permiso_id IS NOT NULL),'{}') AS permissions
        FROM public.roles r LEFT JOIN public.rol_permiso rp USING(rol_id) LEFT JOIN public.permisos p USING(permiso_id)
        ${juntaId !== undefined ? 'WHERE EXISTS(SELECT 1 FROM public.junta_roles_asignables a WHERE a.rol_id=r.rol_id AND a.junta_id=$1)' : ''}
        GROUP BY r.rol_id ORDER BY r.rol_id`, juntaId !== undefined ? [juntaId] : []);
    });
  }
  saveRole(identity: Identity, input: { code: string; name: string; description?: string | null }, roleId?: number) {
    return this.withActor(identity, async (tx, actor) => {
      globalOnly(actor);
      const rows = roleId === undefined
        ? await tx.rows('INSERT INTO public.roles(codigo,nombre,descripcion) VALUES($1,$2,$3) RETURNING rol_id AS id', [input.code, input.name, input.description ?? null])
        : await tx.rows('UPDATE public.roles SET codigo=$2,nombre=$3,descripcion=$4 WHERE rol_id=$1 RETURNING rol_id AS id', [roleId, input.code, input.name, input.description ?? null]);
      if (!rows.length) throw new AppError('NOT_FOUND', 'Rol no encontrado');
      await tx.audit(actor.id, null, roleId === undefined ? 'CREAR_ROL' : 'EDITAR_ROL', 'roles', rows[0]!.id);
      return rows[0] as { id: number };
    });
  }
  permissions(identity: Identity) {
    return this.withActor(identity, async (tx, actor) => {
      globalOnly(actor);
      return tx.rows<{ id: number; code: string; description: string | null }>('SELECT permiso_id AS id,codigo AS code,descripcion AS description FROM public.permisos ORDER BY codigo');
    });
  }
  setRolePermissions(identity: Identity, roleId: number, permissionIds: number[]) {
    return this.withActor(identity, async (tx, actor) => {
      globalOnly(actor);
      if (!(await tx.rows('SELECT 1 FROM public.roles WHERE rol_id=$1 FOR UPDATE', [roleId])).length) throw new AppError('NOT_FOUND', 'Rol no encontrado');
      const found = await tx.rows('SELECT permiso_id FROM public.permisos WHERE permiso_id=ANY($1::integer[])', [permissionIds]);
      if (found.length !== permissionIds.length) throw new AppError('BAD_REQUEST', 'Permiso desconocido');
      await tx.rows('DELETE FROM public.rol_permiso WHERE rol_id=$1', [roleId]);
      for (const id of permissionIds) await tx.rows('INSERT INTO public.rol_permiso(rol_id,permiso_id) VALUES($1,$2)', [roleId, id]);
      await tx.audit(actor.id, null, 'PERMISOS_ROL', 'roles', roleId, { permissionIds });
    });
  }
  setAllowedRoles(identity: Identity, juntaId: number, roleIds: number[]) {
    return this.withActor(identity, async (tx, actor) => {
      globalOnly(actor);
      await tx.authorize(actor, juntaId, 'usuarios.asignar_roles');
      const used = await tx.rows<{ id: number }>('SELECT DISTINCT rol_id AS id FROM public.usuario_junta_rol WHERE junta_id=$1', [juntaId]);
      if (used.some((r) => !roleIds.includes(r.id))) throw new AppError('CONFLICT', 'Hay membresías que utilizan roles que intenta retirar');
      await tx.rows('DELETE FROM public.junta_roles_asignables WHERE junta_id=$1 AND NOT (rol_id=ANY($2::integer[]))', [juntaId, roleIds]);
      for (const id of roleIds) await tx.rows('INSERT INTO public.junta_roles_asignables(junta_id,rol_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [juntaId, id]);
      await tx.audit(actor.id, juntaId, 'ROLES_HABILITADOS', 'junta_roles_asignables', juntaId, { roleIds });
    });
  }
  listAccounts(identity: Identity, limit: number, offset: number) {
    return this.withActor(identity, async (tx, actor) => {
      globalOnly(actor);
      const accounts = await tx.rows<User>(`SELECT ${userColumnsForInsert} FROM public.usuarios ORDER BY usuario_id LIMIT $1 OFFSET $2`, [limit, offset]);
      return accounts.map(publicUser);
    });
  }
  updateAccount(identity: Identity, targetId: number,
    input: { username?: string; email?: string; name?: string; active?: boolean; superadmin?: boolean }) {
    return this.withActor(identity, async (tx, actor) => {
      globalOnly(actor);
      const target = await tx.user(targetId, true);
      if (!target) throw new AppError('NOT_FOUND', 'Usuario no encontrado');
      if (actor.id === targetId && (input.active === false || input.superadmin === false)) {
        throw new AppError('CONFLICT', 'No puede desactivar ni retirar sus propios privilegios de superadministrador');
      }
      const columns = { username: 'nombre_usuario', email: 'correo', name: 'nombre_completo', active: 'activo', superadmin: 'es_superadmin' } as const;
      const entries = Object.entries(input).filter(([, value]) => value !== undefined) as [keyof typeof columns, string | boolean][];
      if (!entries.length) throw new AppError('BAD_REQUEST', 'Debe indicar al menos un cambio');
      const assignments = entries.map(([key], index) => `${columns[key]}=$${index + 2}`).join(',');
      await tx.rows(`UPDATE public.usuarios SET ${assignments} WHERE usuario_id=$1`, [targetId, ...entries.map(([key, value]) => key === 'email' ? String(value).toLowerCase() : value)]);
      await tx.revokeUserSessions(targetId, this.now());
      await tx.audit(actor.id, null, 'EDITAR_USUARIO_GLOBAL', 'usuarios', targetId, { fields: entries.map(([key]) => key) });
      return publicUser((await tx.user(targetId))!);
    });
  }
  updateOwnName(identity: Identity, name: string) {
    return this.withActor(identity, async (tx, user) => {
      await tx.rows('UPDATE public.usuarios SET nombre_completo=$2 WHERE usuario_id=$1', [user.id, name]);
      await tx.audit(user.id, null, 'EDITAR_PERFIL', 'usuarios', user.id, { fields: ['name'] });
      return publicUser((await tx.user(user.id))!);
    });
  }
  savePermission(identity: Identity, input: { code?: string; description?: string | null }, permissionId?: number) {
    return this.withActor(identity, async (tx, actor) => {
      globalOnly(actor);
      const rows = permissionId === undefined
        ? await tx.rows<{ id: number }>('INSERT INTO public.permisos(codigo,descripcion) VALUES($1,$2) RETURNING permiso_id AS id', [input.code, input.description ?? null])
        : await tx.rows<{ id: number }>('UPDATE public.permisos SET descripcion=$2 WHERE permiso_id=$1 RETURNING permiso_id AS id', [permissionId, input.description ?? null]);
      if (!rows.length) throw new AppError('NOT_FOUND', 'Permiso no encontrado');
      await tx.audit(actor.id, null, permissionId === undefined ? 'CREAR_PERMISO' : 'EDITAR_PERMISO', 'permisos', rows[0]!.id);
      return rows[0]!;
    });
  }
}

// Alias explícitos: INSERT RETURNING no incluye columnas de seguridad en respuestas públicas.
const userColumnsForInsert = `usuario_id AS id,nombre_usuario AS username,correo AS email,nombre_completo AS name,
  password_hash AS "passwordHash",activo AS active,es_superadmin AS superadmin,
  debe_cambiar_password AS "mustChangePassword",auth_version AS "authVersion"`;
