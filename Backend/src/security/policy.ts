export const administrationPermissions = ['usuarios.ver', 'usuarios.crear', 'usuarios.editar', 'usuarios.asignar_roles', 'roles.ver',
  'juntas.ver', 'juntas.editar', 'catalogos.ver', 'catalogos.editar', 'bitacora.ver', 'finanzas.ver', 'finanzas.editar'] as const;
export function permissionsForRole(code: string, juntaId: number): string[] {
  return code === 'superadmin' || code === `admin_j${juntaId}` ? [...administrationPermissions] : [];
}
