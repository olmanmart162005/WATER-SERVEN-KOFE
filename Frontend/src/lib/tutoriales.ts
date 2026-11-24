/**
 * Tutoriales en video de los módulos principales (botón «?» junto al título de cada pantalla).
 *
 * Para publicar el video de un módulo, pega en `video` su enlace de YouTube (watch, youtu.be o embed) o solo su identificador.
 * Mientras valga `null`, el botón muestra que el tutorial aún no está disponible.
 */
export type ModuloTutorial =
  | "dashboard" | "miembros" | "invitaciones" | "cuentas-plataforma" | "solicitudes-registro" | "roles" | "configuracion"
  | "sectores" | "calles" | "tipos-tarifa" | "tarifas" | "calendario" | "bitacora"
  | "abonados" | "conexiones" | "reclamos" | "suspensiones" | "tarifa-conexion"
  | "generar-mensualidades" | "cargos" | "caja" | "pagos-por-verificar"
  | "cuentas" | "categorias" | "cierre-de-cuentas" | "conciliacion" | "informes"

export const TUTORIALES: Record<ModuloTutorial, { titulo: string; video: string | null }> = {
  dashboard: { titulo: "Resumen de la junta", video: null },
  miembros: { titulo: "Miembros de la junta", video: null },
  invitaciones: { titulo: "Invitaciones", video: null },
  "cuentas-plataforma": { titulo: "Todas las cuentas", video: null },
  "solicitudes-registro": { titulo: "Solicitudes de registro", video: null },
  roles: { titulo: "Roles y permisos", video: null },
  configuracion: { titulo: "Configuración de la junta", video: null },
  sectores: { titulo: "Sectores", video: null },
  calles: { titulo: "Calles", video: null },
  "tipos-tarifa": { titulo: "Tipos de tarifa", video: null },
  tarifas: { titulo: "Tarifas", video: null },
  calendario: { titulo: "Calendario", video: null },
  bitacora: { titulo: "Bitácora", video: null },
  abonados: { titulo: "Abonados", video: null },
  conexiones: { titulo: "Conexiones", video: null },
  reclamos: { titulo: "Reclamos", video: null },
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
