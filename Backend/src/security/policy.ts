export const administrationPermissions = ['usuarios.ver', 'usuarios.crear', 'usuarios.editar', 'usuarios.asignar_roles', 'roles.ver',
  'juntas.ver', 'juntas.editar', 'catalogos.ver', 'catalogos.editar', 'bitacora.ver'] as const;
export const operationPermissions = [
  'abonados.ver', 'abonados.crear', 'abonados.editar',
  'conexiones.ver', 'conexiones.crear', 'conexiones.editar', 'conexiones.estado',
  'cobros.ver', 'cobros.editar', 'cobros.verificar', 'cobros.anular', 'cobros.suspender',
  'finanzas.ver', 'finanzas.editar', 'servicio.ver', 'servicio.editar',
] as const;
export const knownPermissions = [...administrationPermissions, ...operationPermissions] as const;
export function permissionsForRole(code: string, juntaId: number): string[] {
  return code === 'superadmin' || code === `admin_j${juntaId}` ? [...knownPermissions] : [];
}
