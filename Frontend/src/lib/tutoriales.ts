/**
 * Tutoriales en video de los módulos principales (botón «?» junto al título de cada pantalla).
 *
 * Para publicar o cambiar el video de un módulo, pega en `video` su enlace de YouTube (watch, youtu.be o embed) o solo su identificador.
 * Mientras valga `null`, el botón muestra que el tutorial aún no está disponible. Los 10 videos del manual de usuario («Videos_Water_Seven»)
 * ya están publicados; los módulos que no aparecen en ese manual siguen en `null`.
 */
export type ModuloTutorial =
  | "nueva-junta" | "dashboard" | "miembros" | "invitaciones" | "cuentas-plataforma" | "solicitudes-registro" | "roles" | "configuracion"
  | "sectores" | "calles" | "tipos-tarifa" | "tarifas" | "bitacora"
  | "abonados" | "conexiones" | "reclamos" | "suspensiones" | "tarifa-conexion"
  | "generar-mensualidades" | "cargos" | "caja" | "pagos-por-verificar"
  | "cuentas" | "categorias" | "cierre-de-cuentas" | "conciliacion" | "informes"

export const TUTORIALES: Record<ModuloTutorial, { titulo: string; video: string | null }> = {
  "nueva-junta": { titulo: "Nueva junta", video: "https://youtu.be/WoxWifcvzUE" },
  dashboard: { titulo: "Resumen de la junta", video: null },
  miembros: { titulo: "Miembros de la junta", video: null },
  invitaciones: { titulo: "Invitaciones", video: "https://youtu.be/YwO-o7nhQlY" },
  "cuentas-plataforma": { titulo: "Todas las cuentas", video: null },
  "solicitudes-registro": { titulo: "Solicitudes de registro", video: null },
  roles: { titulo: "Roles y permisos", video: "https://youtu.be/hGBTFCahWGc" },
  configuracion: { titulo: "Configuración de la junta", video: "https://youtu.be/8D7GhnpDOW4" },
  sectores: { titulo: "Sectores", video: "https://youtu.be/MsjFQn5fHEY" },
  calles: { titulo: "Calles", video: "https://youtu.be/MsjFQn5fHEY" },
  "tipos-tarifa": { titulo: "Tipos de tarifa", video: "https://youtu.be/lLlY_YEo2kA" },
  tarifas: { titulo: "Tarifas", video: "https://youtu.be/VJJfJE2pxac" },
  bitacora: { titulo: "Bitácora", video: "https://youtu.be/VDWp-RRcRjs" },
  abonados: { titulo: "Abonados", video: "https://youtu.be/XxHtNyD2oFY" },
  conexiones: { titulo: "Conexiones", video: null },
  reclamos: { titulo: "Reclamos", video: "https://youtu.be/pwFTPp0ro6k" },
  suspensiones: { titulo: "Suspensiones", video: null },
  "tarifa-conexion": { titulo: "Tarifa por conexión", video: null },
  "generar-mensualidades": { titulo: "Generar mensualidades", video: null },
  cargos: { titulo: "Cargos", video: null },
  caja: { titulo: "Caja", video: null },
  "pagos-por-verificar": { titulo: "Pagos por verificar", video: null },
  cuentas: { titulo: "Cuentas y fondos", video: null },
  categorias: { titulo: "Categorías y destino contable", video: null },
  "cierre-de-cuentas": { titulo: "Cierre de cuentas", video: null },
  conciliacion: { titulo: "Conciliación", video: null },
  informes: { titulo: "Informes", video: null },
}

/** Identificador de YouTube a partir de un enlace (watch, youtu.be, embed, shorts) o del propio identificador; null si no es válido. */
export function idDeYoutube(valor: string | null): string | null {
  const texto = valor?.trim()
  if (!texto) return null
  if (/^[\w-]{11}$/.test(texto)) return texto
  try {
    const url = new URL(texto)
    const anfitrion = url.hostname.replace(/^www\./, "")
    const candidato = anfitrion === "youtu.be" ? url.pathname.slice(1) : ["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(anfitrion)
      ? url.searchParams.get("v") ?? url.pathname.split("/").filter(Boolean).at(-1) ?? ""
      : ""
    return /^[\w-]{11}$/.test(candidato) ? candidato : null
  } catch {
    return null
  }
}
