import { readFile } from 'node:fs/promises';
import type { SqlConnection } from '../src/security/repository.js';
export interface DevelopmentDatabase extends SqlConnection {
  exec(text: string): Promise<unknown>;
}
// Reconstrucción de fixtures locales; el adaptador controla el destino desechable.
export async function initializeDevelopmentFixture(db: DevelopmentDatabase) {
  const raw = await readFile(new URL('../src/db/generated-development/0000_tired_richard_fisk.sql', import.meta.url), 'utf8');
  const start = raw.indexOf('/*'), end = raw.lastIndexOf('*/');
  if (start < 0 || end <= start) throw new Error('Snapshot DBA local inválido');
  await db.exec('CREATE EXTENSION IF NOT EXISTS btree_gist;');
  const ddl=raw.slice(start+2,end);
  const views=[...ddl.matchAll(/^CREATE VIEW [^\n]+/gm)].map(match=>match[0]);
  await db.exec(ddl.replace(/^CREATE VIEW [^\n]+/gm,''));
  // Como pg_dump: las rutinas pueden referirse entre sí antes de estar creadas.
  await db.exec('SET check_function_bodies=off;');
  try {await db.exec(await readFile(new URL('../database/reference/development-behavior.sql', import.meta.url), 'utf8'));}
  finally {await db.exec('SET check_function_bodies=on;');}
  // Las vistas también dependen de funciones DBA, además de otras vistas.
  if(views.length)await db.exec(views.join('\n'));
}
export async function seedDevelopmentFixture(db: DevelopmentDatabase, passwordHash: string) {
  await db.exec(`INSERT INTO juntas(nombre,estado) VALUES('Demo Junta A','activo'),('Demo Junta B','activo'),('Demo Inactiva','inactivo');
    INSERT INTO roles(junta_id,codigo,nombre) VALUES(1,'superadmin','Superadministrador'),(1,'admin_j1','Administrador demo'),
      (1,'tesorero_j1','Tesorero demo'),(2,'admin_j2','Administrador demo B'),(2,'tesorero_j2','Tesorero demo B'),(3,'admin_j3','Administrador inactivo');`);
  const seeds = [
    ['demo.root',1,1,'activo'],['demo.admin_a',1,2,'activo'],['demo.tesorero',1,3,'activo'],
    ['demo.admin_b',2,4,'activo'],['demo.inactivo',1,3,'inactivo'],['demo.junta_inactiva',3,6,'activo'],
  ] as const;
  for (const [username,junta,role,state] of seeds) {
    const user=(await db.query<{id:number}>(`INSERT INTO usuarios(usuario,correo,junta_id,primer_nombre,primer_apellido,contrasena_hash,estado,debe_cambiar_password)
      VALUES($1,$2,$3,$1,'Demo',$4,$5,false) RETURNING usuario_id AS id`,[username,`${username}@example.test`,junta,passwordHash,state])).rows[0]!;
    await db.query('INSERT INTO usuarios_roles(usuario_id,junta_id,rol_id) VALUES($1,$2,$3)',[user.id,junta,role]);
  }
}
