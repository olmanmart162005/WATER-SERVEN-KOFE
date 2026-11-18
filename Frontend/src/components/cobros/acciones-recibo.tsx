import * as React from "react"
import { DownloadIcon, Share2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { avisarError, avisarExito } from "@/lib/avisar"
import { nombreArchivoRecibo, puedeCompartirArchivos, reciboAPng, type ModeloRecibo } from "@/lib/recibo"

/** Descargar o compartir el recibo como imagen PNG. «Compartir» solo aparece si el navegador puede compartir archivos. */
export function AccionesRecibo({ modelo }: { modelo: ModeloRecibo }) {
  const [trabajando, setTrabajando] = React.useState<"descargar" | "compartir" | null>(null)
  const [compartible] = React.useState(puedeCompartirArchivos)

  async function descargar() {
    setTrabajando("descargar")
    try {
      const png = await reciboAPng(modelo)
      const url = URL.createObjectURL(png)
      const enlace = document.createElement("a")
      enlace.href = url
      enlace.download = nombreArchivoRecibo(modelo)
      document.body.append(enlace)
      enlace.click()
      enlace.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 4000)
      avisarExito("Recibo descargado")
    } catch (razon) {
      avisarError("No se pudo descargar el recibo", razon)
    } finally {
      setTrabajando(null)
    }
  }

  async function compartir() {
    setTrabajando("compartir")
    try {
      const png = await reciboAPng(modelo)
      const archivo = new File([png], nombreArchivoRecibo(modelo), { type: "image/png" })
      await navigator.share({ files: [archivo], title: `Recibo ${modelo.numero}`, text: `Recibo ${modelo.numero} · ${modelo.junta.nombre}` })
    } catch (razon) {
      // Cerrar la hoja de compartir no es un error.
      if (!(razon instanceof DOMException && razon.name === "AbortError")) avisarError("No se pudo compartir el recibo", razon)
    } finally {
      setTrabajando(null)
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" disabled={trabajando !== null} onClick={() => void descargar()}>
        <DownloadIcon /> {trabajando === "descargar" ? "Generando…" : "Descargar PNG"}
      </Button>
      {compartible && (
        <Button type="button" variant="outline" disabled={trabajando !== null} onClick={() => void compartir()}>
          <Share2Icon /> {trabajando === "compartir" ? "Preparando…" : "Compartir"}
        </Button>
      )}
    </div>
  )
}
