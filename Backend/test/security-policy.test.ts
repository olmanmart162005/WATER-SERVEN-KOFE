import { expect, it } from 'vitest';
import { administrationPermissions, knownPermissions, operationPermissions, permissionsForRole } from '../src/security/policy.js';

it('V23: solo códigos exactos de administración conceden privilegios', () => {
  expect(permissionsForRole('superadmin', 1)).toEqual(knownPermissions);
  expect(permissionsForRole('admin_j2', 2)).toEqual(knownPermissions);
  for (const code of ['admin_j1', 'admin_j02', 'superadmin_extra', 'SUPERADMIN', 'tesorero_j2', 'secretario_j2', 'fontanero_j2', 'cobrador_j2', 'desconocido']) {
    expect(permissionsForRole(code, 2), code).toEqual([]);
  }
});

it('S2: los permisos operativos se suman a los de administración sin duplicados', () => {
  expect(knownPermissions).toEqual([...administrationPermissions, ...operationPermissions]);
  expect(new Set(knownPermissions).size).toBe(knownPermissions.length);
  expect(operationPermissions).toEqual(expect.arrayContaining([
    'abonados.ver', 'abonados.crear', 'abonados.editar',
    'conexiones.ver', 'conexiones.crear', 'conexiones.editar', 'conexiones.estado',
    'cobros.ver', 'cobros.editar', 'cobros.verificar', 'cobros.anular', 'cobros.suspender',
    'finanzas.ver', 'finanzas.editar', 'servicio.ver', 'servicio.editar',
  ]));
});

it('S2: todo permiso sigue el formato modulo.accion', () => {
  for (const permission of knownPermissions) expect(permission).toMatch(/^[a-z]+\.[a-z_]+$/);
});

it('Fase 1: catálogo estático de 26 permisos, sin grupos retirados', () => {
  expect(knownPermissions).toHaveLength(26);
  expect(knownPermissions.some(code => /^(cargos|pagos|mensualidades)\./.test(code))).toBe(false);
});
