import { useCallback, useSyncExternalStore } from "react"

import { useAuth } from "@/components/auth-provider"
import { guardarSelloPreparado, leerSello, quitarSello, suscribirSello } from "@/lib/sello-recibo"

/** Firma o sello de la junta actual (guardado en este navegador) y las acciones para cambiarlo. */
export function useSelloRecibo() {
  const { juntaId } = useAuth()
  const sello = useSyncExternalStore(suscribirSello, () => leerSello(juntaId), () => null)
  /** Guarda una imagen ya validada con `prepararSello`. */
  const guardar = useCallback((url: string) => { if (juntaId) guardarSelloPreparado(juntaId, url) }, [juntaId])
  const quitar = useCallback(() => { if (juntaId) quitarSello(juntaId) }, [juntaId])
  return { sello, guardar, quitar }
}
