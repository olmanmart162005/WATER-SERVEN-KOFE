import { isSameDay } from "date-fns"

import { hora12, hora12Compacta } from "@/lib/hora-honduras"

import { cn } from "@/lib/utils"

/** Turno de distribución tal como lo entrega `GET /juntas/:id/calendario` (fechas y horas civiles, sin zona). */
export type EstadoTurno = "programada" | "en_curso" | "completada" | "cancelada"
export type Turno = {
  distribucionId: number
  juntaId: number
  sectorId: number
  sectorNombre: string
  fecha: string
  horaInicio: string
  horaFin: string
  estado: EstadoTurno
  observaciones: string | null
}

/** Turno convertido a evento del calendario. `start`/`end` son instantes locales del reloj de pared (no UTC). */
export type EventoTurno = {
  id: string
  titulo: string
  start: Date
  end: Date
  estado: EstadoTurno
  turno: Turno
}

export type VistaCalendario = "mes" | "semana" | "dia"

export const ALTO_EVENTO = 29
export const SEPARACION_EVENTO = 4
export const ALTO_HORA = 64
export const HORA_INICIO = 0
export const HORA_FIN = 24
export const HORA_INICIAL_VISIBLE = 6

export const ESTADOS_TURNO: Record<EstadoTurno, string> = {
  programada: "Programada",
  en_curso: "En curso",
  completada: "Completada",
  cancelada: "Cancelada",
}

/** Colores por estado: celeste programada, ámbar en curso, verde completada, rosa cancelada. */
export function clasesColor(estado: EstadoTurno): string {
  switch (estado) {
    case "en_curso":
      return "bg-gradient-to-br from-amber-100 to-amber-200/70 text-amber-950 ring-amber-400/40 dark:from-amber-400/25 dark:to-amber-500/20 dark:text-amber-50 dark:ring-amber-300/30"
    case "completada":
      return "bg-gradient-to-br from-emerald-100 to-emerald-200/70 text-emerald-950 ring-emerald-400/40 dark:from-emerald-400/25 dark:to-emerald-500/20 dark:text-emerald-50 dark:ring-emerald-300/30"
    case "cancelada":
      return "bg-gradient-to-br from-rose-100 to-rose-200/60 text-rose-950 ring-rose-400/40 dark:from-rose-400/20 dark:to-rose-500/15 dark:text-rose-50 dark:ring-rose-300/30"
    case "programada":
    default:
      return "bg-gradient-to-br from-sky-100 to-sky-200/70 text-sky-950 ring-sky-400/40 dark:from-sky-400/25 dark:to-sky-500/20 dark:text-sky-50 dark:ring-sky-300/30"
  }
}

/** Punto de color del estado (leyenda y detalle). */
export function clasePunto(estado: EstadoTurno): string {
  return cn("size-2 rounded-full", estado === "en_curso" && "bg-amber-500", estado === "completada" && "bg-emerald-500", estado === "cancelada" && "bg-rose-500", estado === "programada" && "bg-sky-500")
}

/** «2026-11-13» + «06:00:00» → fecha local. No usa UTC: la fecha y la hora son civiles de la junta. */
export const aFechaLocal = (fecha: string, hora: string) => new Date(`${fecha}T${hora.slice(0, 5)}:00`)

export function turnoAEvento(turno: Turno): EventoTurno {
  return {
    id: String(turno.distribucionId),
    titulo: turno.sectorNombre,
    start: aFechaLocal(turno.fecha, turno.horaInicio),
    end: aFechaLocal(turno.fecha, turno.horaFin),
    estado: turno.estado,
    turno,
  }
}

export const eventosDelDia = (eventos: EventoTurno[], dia: Date) =>
  eventos.filter((e) => isSameDay(dia, e.start)).sort((a, b) => a.start.getTime() - b.start.getTime() || a.end.getTime() - b.end.getTime())

/** «6:00 a. m.» (12 h). */
export const horaCorta = (fecha: Date) => hora12(fecha.getHours(), fecha.getMinutes())

/** «6 a. m.» o «6:30 p. m.» para espacios reducidos. */
export const horaCompacta = (fecha: Date) => hora12Compacta(fecha.getHours(), fecha.getMinutes())
