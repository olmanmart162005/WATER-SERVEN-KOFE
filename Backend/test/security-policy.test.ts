import { expect, it } from 'vitest';
import { administrationPermissions, permissionsForRole } from '../src/security/policy.js';
it('V23: solo códigos exactos de administración conceden privilegios', () => {
  expect(permissionsForRole('superadmin', 1)).toEqual(administrationPermissions);
  expect(permissionsForRole('admin_j2', 2)).toEqual(administrationPermissions);
  for (const code of ['admin_j1', 'admin_j02', 'superadmin_extra', 'SUPERADMIN', 'tesorero_j2', 'secretario_j2', 'fontanero_j2', 'cobrador_j2', 'desconocido']) {
    expect(permissionsForRole(code, 2), code).toEqual([]);
  }
});
it('cobros: admin y superadmin reciben cobros.ver y cobros.suspender; otros roles nada', () => {
  for (const [code, junta] of [['superadmin', 1], ['admin_j2', 2]] as const) {
    expect(permissionsForRole(code, junta)).toEqual(expect.arrayContaining(['cobros.ver', 'cobros.suspender']));
  }
  expect(permissionsForRole('tesorero_j1', 1)).toEqual([]);
  expect(permissionsForRole('admin_j2', 1)).toEqual([]);
});
