import { expect, it } from 'vitest';
const v = await import(new URL('../../Frontend/src/lib/validaciones.ts', import.meta.url).href);

it('correo: mismo criterio que Backend (z.email), con dominio con punto y hasta 120', () => {
  for (const bueno of ['ana@correo.com', ' ana@correo.com ', 'a.b+c@sub.dominio.hn']) expect(v.errorCorreo(bueno), bueno).toBeNull();
  for (const malo of ['a@b', 'ana@', '@correo.com', 'ana correo@x.com', 'ana@@x.com', `${'a'.repeat(115)}@x.com`]) expect(v.errorCorreo(malo), malo).toMatch(/correo válido/);
  expect(v.errorCorreo('')).toBeNull(); // vacío lo reporta «obligatorio», no esta capa
  expect(v.errorCorreo('   ')).toBeNull();
});
it('DNI: exactamente 13 dígitos', () => {
  expect(v.errorDni('0801199901234')).toBeNull();
  expect(v.errorDni('')).toBeNull();
  for (const malo of ['0801-1999-01234', '080119990123', '08011999012345', '08011999O1234', ' 0801199901234']) expect(v.errorDni(malo), malo).toMatch(/13 dígitos/);
});
it('usuario: 3 a 50 caracteres de letras sin tilde, números, punto, guion y guion bajo', () => {
  for (const bueno of ['ana', 'ana.perez', 'a-b_c.9', 'x'.repeat(50)]) expect(v.errorUsuario(bueno), bueno).toBeNull();
  for (const malo of ['ab', 'ana perez', 'añá', 'ana@x', 'x'.repeat(51), 'ana/x']) expect(v.errorUsuario(malo), malo).toMatch(/3 a 50/);
  expect(v.errorUsuario('')).toBeNull();
});
it('texto vacío: solo espacios cuenta como vacío', () => {
  expect(v.esTextoVacio('   ')).toBe(true);
  expect(v.esTextoVacio(' a ')).toBe(false);
});
