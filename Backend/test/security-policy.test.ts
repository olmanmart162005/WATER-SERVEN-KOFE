import { expect, it } from 'vitest';
import { administrationPermissions, permissionsForRole } from '../src/security/policy.js';
it('V23: solo códigos exactos de administración conceden privilegios', () => {
  expect(permissionsForRole('superadmin', 1)).toEqual(administrationPermissions);
  expect(permissionsForRole('admin_j2', 2)).toEqual(administrationPermissions);
  for (const code of ['admin_j1', 'admin_j02', 'superadmin_extra', 'SUPERADMIN', 'tesorero_j2', 'secretario_j2', 'fontanero_j2', 'cobrador_j2', 'desconocido']) {
    expect(permissionsForRole(code, 2), code).toEqual([]);
  }
});
