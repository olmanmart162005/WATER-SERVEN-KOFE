import { useCallback, useEffect, useState } from "react"

import { api } from "@/lib/api"
import type { Turno } from "@/lib/calendario-eventos"

const POR_PAGINA = 100 // máximo que acepta GET /juntas/:id/calendario
const MAX_PAGINAS = 20

/**
 * Carga todos los turnos de un rango visible (hasta 366 días) recorriendo las páginas de la API.
 * Descarta resultados de otra junta, cuenta o filtro (V14) y cancela la petición al cambiar de rango.
 */
export function useTurnosCalendario(base: string | null, identityKey: string, desde: string, hasta: string, sectorId: string, estado: string) {
  const [version, setVersion] = useState(0)
  const key = `${identityKey}:${base}:${desde}:${hasta}:${sectorId}:${estado}:${version}`
  const [resultado, setResultado] = useState<{ key: string; data: Turno[] | null; error: string | null; truncado: boolean }>({ key: "", data: null, error: null, truncado: false })

  useEffect(() => {
    if (!base) return
    const controlador = new AbortController()
    ;(async () => {
      const todos: Turno[] = []
      let truncado = false
      for (let pagina = 0; pagina < MAX_PAGINAS; pagina++) {
        const consulta = new URLSearchParams({ desde, hasta, limit: String(POR_PAGINA), offset: String(pagina * POR_PAGINA) })
        if (sectorId !== "todos") consulta.set("sectorId", sectorId)
        if (estado !== "todos") consulta.set("estado", estado)
        const lote = await api<Turno[]>(`${base}?${consulta}`, { signal: controlador.signal })
        todos.push(...lote)
        if (lote.length < POR_PAGINA) break
        if (pagina === MAX_PAGINAS - 1) truncado = true
      }
      if (!controlador.signal.aborted) setResultado({ key, data: todos, error: null, truncado })
    })().catch((error: Error) => {
      if (!controlador.signal.aborted) setResultado({ key, data: null, error: error.message, truncado: false })
    })
    return () => controlador.abort()
  }, [base, key, desde, hasta, sectorId, estado])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  if (!base) return { data: null, error: null, loading: false, truncado: false, reload }
  const actual = resultado.key === key
  return { data: actual ? resultado.data : null, error: actual ? resultado.error : null, loading: !actual, truncado: actual && resultado.truncado, reload }
}
