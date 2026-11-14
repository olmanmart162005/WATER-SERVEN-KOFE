import { readFile } from 'node:fs/promises';
import { expect,it } from 'vitest';
import { knownPermissions } from '../src/security/policy.js';
it('el catálogo tiene exactamente los 29 códigos entregados al DBA', async () => {
  const doc=await readFile(new URL('../../docs/solicitudes/dba/2026-11-13T20-00-00-carga-permisos-rbac.md',import.meta.url),'utf8');
  const insert=doc.split('INSERT INTO public.permisos (codigo, descripcion) VALUES')[1]!.split('ON CONFLICT')[0]!;
  const codes=[...insert.matchAll(/\('([a-z]+\.[a-z_]+)'/g)].map(match => match[1]);
  expect(knownPermissions).toHaveLength(29);
  expect(new Set(knownPermissions).size).toBe(29);
  for(const code of knownPermissions) expect(code).toMatch(/^[a-z]+\.[a-z_]+$/);
  expect([...knownPermissions].sort()).toEqual(codes.sort());
});
