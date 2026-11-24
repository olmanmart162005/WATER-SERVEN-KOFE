import { z } from "zod"

/**
 * Validaciones de entrada compartidas (RULES §6.4: la validación del formulario es UX; el servidor decide). Cada función devuelve el mensaje
 * de error en español neutro o `null` si el dato es válido o aún no se escribió (un campo vacío lo reporta `required`, no esta capa).
 * Las reglas son las de Backend y del DBA: correo `z.email()` hasta 120, DNI de 13 dígitos, usuario `^[A-Za-z0-9_.-]{3,50}$`.
 */

/** Mismo esquema que Backend (`z.email()` de Zod 4 exige dominio con punto, a diferencia del `type="email"` del navegador, que acepta «a@b»). */
const correoSchema = z.string().trim().pipe(z.email().max(120))
export const PATRON_USUARIO = /^[A-Za-z0-9_.-]{3,50}$/
export const PATRON_DNI = /^\d{13}$/

export const errorCorreo = (texto: string) =>
  texto.trim() === "" || correoSchema.safeParse(texto).success ? null : "Escribe un correo válido, por ejemplo nombre@dominio.com."

export const errorDni = (texto: string) =>
  texto === "" || PATRON_DNI.test(texto) ? null : "El DNI tiene 13 dígitos, sin guiones ni espacios."

export const errorUsuario = (texto: string) =>
  texto.trim() === "" || PATRON_USUARIO.test(texto.trim()) ? null : "Usa de 3 a 50 caracteres: letras sin tilde, números, punto, guion o guion bajo."

/** Texto obligatorio: una cadena de solo espacios cuenta como vacía (el servidor la rechaza al recortarla). */
export const esTextoVacio = (texto: string) => texto.trim() === ""
