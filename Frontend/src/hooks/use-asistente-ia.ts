import * as React from "react"

import { useAuth } from "@/components/auth-provider"
import { useApiResource } from "@/hooks/use-api-resource"
import { api, ApiError, jsonBody } from "@/lib/api"
import { capacidadesIaSchema, consultaIaRespuestaSchema, type CapacidadesIa, type ConsultaIaRespuesta } from "@/lib/modulos/contratos-ia"

export type MensajeIa = {
  id: string
  rol: "usuario" | "asistente"
  texto: string
  fecha: string
  respuesta?: ConsultaIaRespuesta
  /** Error de la consulta: se muestra con botón para reintentar la misma pregunta. */
  error?: { mensaje: string; pregunta: string }
}

const id = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now() + Math.random()))

/**
 * Conversación temporal con el asistente: vive en memoria de la pestaña (no se guarda en la base) y se descarta al cambiar
 * de junta o de cuenta (V14). Cada pregunta viaja con los últimos turnos como texto; el servidor vuelve a validar sesión,
 * permisos y junta en cada consulta y nunca toma cifras del historial.
 */
export function useAsistenteIa() {
  const auth = useAuth()
  const juntaId = auth.juntaId
  const catalogo = useApiResource<CapacidadesIa>(juntaId ? `/juntas/${juntaId}/ia/capacidades` : null, auth.identityKey)
  const capacidades = React.useMemo(() => {
    const r = catalogo.data ? capacidadesIaSchema.safeParse(catalogo.data) : null
    return r?.success ? r.data : null
  }, [catalogo.data])
  const [mensajes, setMensajes] = React.useState<MensajeIa[]>([])
  const [enviando, setEnviando] = React.useState(false)
  const contexto = `${auth.identityKey}:${juntaId}`
  const contextoActual = React.useRef(contexto)
  React.useEffect(() => { contextoActual.current = contexto; setMensajes([]); setEnviando(false) }, [contexto])

  const enviar = React.useCallback(async (texto: string) => {
    const pregunta = texto.trim()
    if (!pregunta || enviando || !juntaId) return
    const origen = contextoActual.current
    const historial = mensajes.filter((m) => !m.error).slice(-12).map((m) => ({ rol: m.rol, texto: m.texto.slice(0, 2000) }))
    setMensajes((prev) => [...prev, { id: id(), rol: "usuario", texto: pregunta, fecha: new Date().toISOString() }])
    setEnviando(true)
    try {
      const crudo = await api<unknown>(`/juntas/${juntaId}/ia/consultas`, { method: "POST", body: jsonBody({ pregunta, historial }) })
      const respuesta = consultaIaRespuestaSchema.parse(crudo)
      if (contextoActual.current !== origen) return
      setMensajes((prev) => [...prev, { id: respuesta.consultaId, rol: "asistente", texto: respuesta.respuesta, fecha: respuesta.generadaEn, respuesta }])
    } catch (error) {
      if (contextoActual.current !== origen) return
      const mensaje = error instanceof ApiError ? error.message : "La respuesta del servidor no tiene el formato esperado."
      setMensajes((prev) => [...prev, { id: id(), rol: "asistente", texto: mensaje, fecha: new Date().toISOString(), error: { mensaje, pregunta } }])
    } finally {
      if (contextoActual.current === origen) setEnviando(false)
    }
  }, [enviando, juntaId, mensajes])

  /** Reintento: quita la pregunta fallida y su error y la vuelve a enviar. */
  const reintentar = React.useCallback((mensajeId: string) => {
    const i = mensajes.findIndex((m) => m.id === mensajeId)
    const fallo = mensajes[i]?.error
    if (!fallo) return
    setMensajes((prev) => prev.filter((_, j) => j !== i && j !== i - 1))
    void Promise.resolve().then(() => enviar(fallo.pregunta))
  }, [enviar, mensajes])

  return {
    capacidades, cargandoCatalogo: catalogo.loading, errorCatalogo: catalogo.error, recargarCatalogo: catalogo.reload,
    mensajes, enviando, enviar, reintentar, nueva: () => { if (!enviando) setMensajes([]) },
  }
}
