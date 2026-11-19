/**
 * Firma o sello de la junta para los recibos, guardado SOLO en este navegador (localStorage, una imagen por junta).
 * Es una solución local mientras Backend y el DBA no publiquen el almacenamiento en servidor
 * (solicitudes `docs/solicitudes/backend|dba/2026-11-18T09-10-09-*`): no viaja a ningún servidor y no se comparte entre equipos.
 */
export const MAX_BYTES_SELLO = 1_000_000
/** Lado mayor tras reducir la imagen: basta para el recibo y mantiene pequeño lo que se guarda. */
const MAX_LADO = 800
const FIRMA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const EVENTO = "water7:sello-recibo"

/** Error con un mensaje que se puede mostrar tal cual a la persona. */
export class ErrorSello extends Error {}

const clave = (juntaId: number) => `water7:sello-recibo:${juntaId}`

export function leerSello(juntaId: number | null): string | null {
  if (!juntaId) return null
  try { return localStorage.getItem(clave(juntaId)) } catch { return null }
}

function notificar() { window.dispatchEvent(new Event(EVENTO)) }

export function suscribirSello(alCambiar: () => void): () => void {
  window.addEventListener(EVENTO, alCambiar)
  window.addEventListener("storage", alCambiar)
  return () => { window.removeEventListener(EVENTO, alCambiar); window.removeEventListener("storage", alCambiar) }
}

export function quitarSello(juntaId: number) {
  try { localStorage.removeItem(clave(juntaId)) } catch { /* sin almacenamiento: no hay nada que quitar */ }
  notificar()
}

/**
 * Valida y prepara la imagen: debe ser un PNG de verdad (se revisa la firma del archivo, no solo la extensión),
 * pesar hasta 1 MB y estar SIN FONDO: esquinas transparentes y buena parte de la imagen transparente. Devuelve un
 * PNG reducido (con su transparencia) en formato `data:` listo para guardar.
 */
export async function prepararSello(archivo: File): Promise<string> {
  if (archivo.type !== "image/png") throw new ErrorSello("El archivo debe ser una imagen PNG.")
  if (archivo.size > MAX_BYTES_SELLO) throw new ErrorSello("La imagen pesa más de 1 MB. Usa una más liviana.")
  const cabecera = new Uint8Array(await archivo.slice(0, 8).arrayBuffer())
  if (cabecera.length < 8 || FIRMA_PNG.some((byte, i) => cabecera[i] !== byte)) throw new ErrorSello("El archivo no es un PNG válido.")

  let mapa: ImageBitmap
  try { mapa = await createImageBitmap(archivo) } catch { throw new ErrorSello("No se pudo leer la imagen. Prueba con otro PNG.") }
  const escala = Math.min(1, MAX_LADO / Math.max(mapa.width, mapa.height))
  const ancho = Math.max(1, Math.round(mapa.width * escala))
  const alto = Math.max(1, Math.round(mapa.height * escala))
  const lienzo = document.createElement("canvas")
  lienzo.width = ancho
  lienzo.height = alto
  const ctx = lienzo.getContext("2d", { willReadFrequently: true })
  if (!ctx) throw new ErrorSello("Este navegador no puede procesar la imagen.")
  ctx.drawImage(mapa, 0, 0, ancho, alto)
  mapa.close()

  const { data } = ctx.getImageData(0, 0, ancho, alto)
  let transparentes = 0
  let visibles = 0
  for (let i = 3; i < data.length; i += 4) {
    if (data[i]! < 10) transparentes++
    else if (data[i]! >= 128) visibles++
  }
  const total = ancho * alto
  const alfaEn = (x: number, y: number) => data[(y * ancho + x) * 4 + 3]!
  const esquinasLibres = [alfaEn(0, 0), alfaEn(ancho - 1, 0), alfaEn(0, alto - 1), alfaEn(ancho - 1, alto - 1)].every((a) => a < 10)
  if (!esquinasLibres || transparentes / total < 0.1) throw new ErrorSello("La imagen tiene fondo. Carga un PNG sin fondo (transparente).")
  if (visibles / total < 0.002) throw new ErrorSello("La imagen está vacía: no se ve ninguna firma ni sello.")
  return lienzo.toDataURL("image/png")
}

/** Guarda en este navegador una imagen que ya pasó por `prepararSello`. */
export function guardarSelloPreparado(juntaId: number, url: string): void {
  try { localStorage.setItem(clave(juntaId), url) } catch { throw new ErrorSello("No hay espacio para guardar la imagen en este navegador.") }
  notificar()
}
