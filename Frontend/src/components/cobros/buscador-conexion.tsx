import * as React from "react"

import { Buscador } from "@/components/cobros/bloques"
import { EstadoModulo } from "@/components/modulo-estado"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useDebounced } from "@/hooks/use-debounced"
import { useModuloJunta } from "@/hooks/use-modulo"
import { fuenteConexionesCobro } from "@/lib/demo/fuentes"
import { conexionesCobroSchema, type ConexionCobro } from "@/lib/modulos/contratos"
import { ETIQUETA_ESTADO_CONEXION, VARIANTE_ESTADO_CONEXION } from "@/lib/modulos/etiquetas"
import { lempiras } from "@/lib/modulos/formato"

/** Busca conexiones por código, nombre o DNI y permite elegir una. */
export function BuscadorConexion({ elegida, onElegir }: {
  elegida: ConexionCobro | null
  onElegir: (conexion: ConexionCobro) => void
}) {
  const [texto, setTexto] = React.useState("")
  const q = useDebounced(texto.trim(), 300)
  const resultados = useModuloJunta({
    permiso: "cobros.ver", sub: "/cobros/conexiones", consulta: { q: q || undefined, limit: 8 },
    schema: conexionesCobroSchema, fuente: fuenteConexionesCobro,
  })
  return (
    <div className="flex flex-col gap-3">
      <Buscador etiqueta="Buscar conexión o abonado" placeholder="Código, nombre o DNI del abonado…" valor={texto} onCambio={setTexto} />
      <EstadoModulo origen={resultados.origen} error={resultados.error} nombre="las conexiones" onReintentar={resultados.reload}>
        {resultados.data && resultados.data.length === 0 && <p className="text-sm text-muted-foreground">Ninguna conexión coincide con la búsqueda.</p>}
        <ul className="flex flex-col gap-1" aria-label="Resultados de la búsqueda">
          {resultados.data?.map((c) => (
            <li key={c.conexionId}>
              <Button
                type="button" variant={elegida?.conexionId === c.conexionId ? "secondary" : "ghost"} aria-pressed={elegida?.conexionId === c.conexionId}
                className="h-auto w-full justify-between gap-3 py-2 text-left" onClick={() => onElegir(c)}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">{c.abonadoNombre}</span>
                  <span className="truncate text-xs text-muted-foreground">{c.codigo} · {c.direccion}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <Badge variant={VARIANTE_ESTADO_CONEXION[c.estado]}>{ETIQUETA_ESTADO_CONEXION[c.estado]}</Badge>
                  {c.mesesAdeudados > 0 && <span className="text-xs text-destructive">Debe {lempiras(c.deudaTotal)}</span>}
                </span>
              </Button>
            </li>
          ))}
        </ul>
      </EstadoModulo>
    </div>
  )
}
