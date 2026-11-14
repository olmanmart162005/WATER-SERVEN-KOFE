import { useSyncExternalStore } from "react"
import { avisar } from "@/lib/avisar"

import { ApiError } from "@/lib/api"

/** Parámetros de consulta de una lista; los mismos filtros se aplican en el servidor y en la demostración. */
export type Consulta = Record<string, string | number | boolean | undefined>

export const conQuery = (path: string, consulta: Consulta) => {
  const params = new URLSearchParams()
  for (const [clave, valor] of Object.entries(consulta)) if (valor !== undefined && valor !== "") params.set(clave, String(valor))
  const texto = params.toString()
  return texto ? `${path}?${texto}` : path
}

/** Revisión global: toda escritura la incrementa y las listas abiertas se vuelven a leer. */
let revision = 0
const oyentesRevision = new Set<() => void>()
export const invalidarModulos = () => {
  revision += 1
  oyentesRevision.forEach((aviso) => aviso())
}
export const useRevisionModulos = () =>
  useSyncExternalStore((aviso) => { oyentesRevision.add(aviso); return () => { oyentesRevision.delete(aviso) } }, () => revision)

/**
 * Los datos de demostración existen SOLO en desarrollo (excepción temporal a SPEC V29, ver docs/BITACORA.md 2026-11-12, T32).
 * En una compilación de producción esta constante es `false` y nada de lo demo se muestra.
 */
export const DEMO_PERMITIDA = import.meta.env.DEV

/**
 * «Módulo aún no disponible»: el backend responde 404 NOT_FOUND con «Ruta no encontrada: …»
 * (Backend/src/errors/error-handler.ts). Cualquier otro error (401, 403, 5xx, red, 404 de un recurso) es un error real.
 */
export const moduloAusente = (error: unknown) =>
  error instanceof ApiError && error.status === 404 && error.code === "NOT_FOUND" && error.message.startsWith("Ruta no encontrada:")

export type AlmacenDemo<T> = {
  leer: (clave: string) => T
  actualizar: (clave: string, cambio: (actual: T) => T) => void
  suscribir: (aviso: () => void) => () => void
}

/**
 * Estado en memoria de la demostración. Solo conserva la clave vigente (identidad + junta):
 * al cambiar de junta se descartan los datos previos (V14) y al recargar vuelve a la semilla.
 */
export function crearAlmacenDemo<T>(semilla: () => T): AlmacenDemo<T> {
  let clave = ""
  let datos: T | undefined
  const oyentes = new Set<() => void>()
  const leer = (nueva: string): T => {
    if (datos === undefined || nueva !== clave) {
      clave = nueva
      datos = semilla()
    }
    return datos
  }
  return {
    leer,
    actualizar: (nueva, cambio) => {
      datos = cambio(leer(nueva))
      oyentes.forEach((aviso) => aviso())
    },
    suscribir: (aviso) => {
      oyentes.add(aviso)
      return () => { oyentes.delete(aviso) }
    },
  }
}

/** Una escritura en demostración nunca se presenta como guardada en el servidor (V15). */
export const avisarDemo = () => avisar.info("Modo demostración", "No se guardó en el servidor")
