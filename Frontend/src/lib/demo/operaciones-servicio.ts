import type { Interrupcion, Mantenimiento } from "../modulos/contratos.ts"
import { aCentavos, aTexto, CALLES, SECTORES, TIPOS_TARIFA, USUARIO_DEMO, type EstadoDemo } from "./base.ts"
import type { Resultado } from "./operaciones.ts"

/*
 * Escrituras de Tarifa por conexión y Servicio en la demostración (solo desarrollo). Reglas del diccionario:
 * fin de interrupción posterior al inicio, resolución no anterior al reporte, costo no negativo, tarifa de excepción existente.
 * Sin borrado físico. Nunca se envían al servidor.
 */

const recortar = (texto: string | null | undefined, max: number) => (texto ?? "").trim().slice(0, max)
const siguiente = (ids: number[]) => ids.reduce((a, b) => Math.max(a, b), 0) + 1

/* ---------- Tarifa por conexión ---------- */

/** `null` devuelve la conexión a la tarifa de su abonado. */
export function cambiarExcepcionTarifa(e: EstadoDemo, conexionId: number, tipoTarifaId: number | null): Resultado<null> {
  if (!e.conexiones.some((c) => c.conexionId === conexionId)) throw new Error("La conexión no existe en esta junta")
  if (tipoTarifaId !== null && !TIPOS_TARIFA.some((t) => t.tipoTarifaId === tipoTarifaId)) throw new Error("El tipo de tarifa no existe o está inactivo")
  return { estado: { ...e, conexiones: e.conexiones.map((c) => (c.conexionId === conexionId ? { ...c, excepcionTipoId: tipoTarifaId } : c)) }, resultado: null }
}

/* ---------- Interrupciones ---------- */

export type EntradaInterrupcion = {
  calleId: number
  motivo: string
  programada: boolean
  fechaInicio: string
  fechaFin: string | null
  notificada: boolean
  medioNotificacion: string
}

function validarInterrupcion(d: EntradaInterrupcion) {
  const calle = CALLES.find((c) => c.calleId === d.calleId)
  if (!calle) throw new Error("La calle no existe en esta junta")
  const motivo = recortar(d.motivo, 250)
  if (!motivo) throw new Error("Escribí el motivo de la interrupción")
  if (Number.isNaN(Date.parse(d.fechaInicio))) throw new Error("La fecha de inicio no es válida")
  if (d.fechaFin !== null && !(Date.parse(d.fechaFin) > Date.parse(d.fechaInicio))) throw new Error("La fecha de fin debe ser posterior a la de inicio")
  const sector = SECTORES.find((s) => s.sectorId === calle.sectorId)!
  return {
    calleId: calle.calleId, calleNombre: calle.nombre, sectorId: sector.sectorId, sectorNombre: sector.nombre, motivo, programada: d.programada,
    fechaInicio: d.fechaInicio, fechaFin: d.fechaFin, notificada: d.notificada, medioNotificacion: d.notificada ? recortar(d.medioNotificacion, 80) || null : null,
  }
}

export function crearInterrupcion(e: EstadoDemo, d: EntradaInterrupcion): Resultado<null> {
  const nueva: Interrupcion = { interrupcionId: siguiente(e.interrupciones.map((x) => x.interrupcionId)), ...validarInterrupcion(d), usuarioId: USUARIO_DEMO }
  return { estado: { ...e, interrupciones: [...e.interrupciones, nueva] }, resultado: null }
}

export function editarInterrupcion(e: EstadoDemo, interrupcionId: number, d: EntradaInterrupcion): Resultado<null> {
  if (!e.interrupciones.some((x) => x.interrupcionId === interrupcionId)) throw new Error("La interrupción no existe en esta junta")
  const datos = validarInterrupcion(d)
  return { estado: { ...e, interrupciones: e.interrupciones.map((x) => (x.interrupcionId === interrupcionId ? { ...x, ...datos } : x)) }, resultado: null }
}

/* ---------- Mantenimientos ---------- */

export type EntradaMantenimiento = {
  titulo: string
  descripcion: string
  tipo: Mantenimiento["tipo"]
  sectorId: number | null
  fechaReporte: string
  fechaResolucion: string | null
  estado: Mantenimiento["estado"]
  costo: string
  responsable: string
}

function validarMantenimiento(d: EntradaMantenimiento) {
  const titulo = recortar(d.titulo, 150)
  if (!titulo) throw new Error("Escribí el título del mantenimiento")
  const sector = d.sectorId === null ? null : SECTORES.find((s) => s.sectorId === d.sectorId)
  if (d.sectorId !== null && !sector) throw new Error("El sector no existe en esta junta")
  if (!d.fechaReporte) throw new Error("Indicá la fecha del reporte")
  if (d.fechaResolucion !== null && d.fechaResolucion < d.fechaReporte) throw new Error("La fecha de resolución no puede ser anterior a la del reporte")
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(d.costo.trim() || "0")) throw new Error("El costo no es válido: usá hasta dos decimales y sin signo")
  const [enteros, decimales = ""] = (d.costo.trim() || "0").split(".")
  const costo = aTexto(aCentavos(`${enteros}.${decimales.padEnd(2, "0")}`))
  return {
    sectorId: sector?.sectorId ?? null, sectorNombre: sector?.nombre ?? null, titulo, descripcion: recortar(d.descripcion, 500) || null, tipo: d.tipo,
    fechaReporte: d.fechaReporte, fechaResolucion: d.fechaResolucion, estado: d.estado, costo, responsable: recortar(d.responsable, 100) || null,
  }
}

export function crearMantenimiento(e: EstadoDemo, d: EntradaMantenimiento): Resultado<null> {
  const nuevo: Mantenimiento = {
    mantenimientoId: siguiente(e.mantenimientos.map((x) => x.mantenimientoId)), movimientoId: null, tieneFoto: false, usuarioId: USUARIO_DEMO, ...validarMantenimiento(d),
  }
  return { estado: { ...e, mantenimientos: [...e.mantenimientos, nuevo] }, resultado: null }
}

export function editarMantenimiento(e: EstadoDemo, mantenimientoId: number, d: EntradaMantenimiento): Resultado<null> {
  if (!e.mantenimientos.some((x) => x.mantenimientoId === mantenimientoId)) throw new Error("El mantenimiento no existe en esta junta")
  const datos = validarMantenimiento(d)
  return { estado: { ...e, mantenimientos: e.mantenimientos.map((x) => (x.mantenimientoId === mantenimientoId ? { ...x, ...datos } : x)) }, resultado: null }
}

