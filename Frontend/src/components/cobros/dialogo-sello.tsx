import * as React from "react"
import { CircleCheckIcon, EraserIcon, FileImageIcon, ImageUpIcon, ScaleIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useSelloRecibo } from "@/hooks/use-sello-recibo"
import { avisarError, avisarExito } from "@/lib/avisar"
import { ErrorSello, MAX_BYTES_SELLO, prepararSello } from "@/lib/sello-recibo"

/** Peso en base decimal, igual que el límite de 1 MB: «120 KB», «1 MB». */
const peso = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1).replace(/\.0$/, "")} MB`)

/** Requisito de la imagen: ícono, regla en negrita y su explicación. */
function Requisito({ icono: Icono, titulo, children, destacado = false }: {
  icono: React.ComponentType<{ className?: string }>
  titulo: string
  children: React.ReactNode
  destacado?: boolean
}) {
  return (
    <li className="flex items-start gap-3 py-2.5">
      <Icono className={`mt-0.5 size-4 shrink-0 ${destacado ? "text-warning" : "text-muted-foreground"}`} aria-hidden="true" />
      <p>
        <strong className="font-medium">{titulo}</strong>
        <span className="block text-xs text-muted-foreground">{children}</span>
      </p>
    </li>
  )
}

/**
 * Modal para cargar la firma o sello. Avisa de los requisitos (PNG, sin fondo, hasta 1 MB), valida el archivo apenas
 * se elige —con el motivo exacto si no sirve—, muestra cómo quedará sobre un damero y solo permite guardar una imagen válida.
 */
export function DialogoSello({ open, onOpenChange }: { open: boolean; onOpenChange: (abierto: boolean) => void }) {
  const { guardar } = useSelloRecibo()
  const entrada = React.useRef<HTMLInputElement>(null)
  const [archivo, setArchivo] = React.useState<{ nombre: string; bytes: number } | null>(null)
  const [imagen, setImagen] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [validando, setValidando] = React.useState(false)
  const [arrastrando, setArrastrando] = React.useState(false)

  async function elegir(elegido: File | undefined) {
    if (!elegido) return
    setArchivo({ nombre: elegido.name, bytes: elegido.size })
    setImagen(null)
    setError(null)
    setValidando(true)
    try {
      setImagen(await prepararSello(elegido))
    } catch (razon) {
      setError(razon instanceof ErrorSello ? razon.message : "No se pudo leer la imagen. Prueba con otro PNG.")
    } finally {
      setValidando(false)
    }
  }

  function aceptar() {
    if (!imagen) return
    try {
      guardar(imagen)
      avisarExito("Firma o sello guardado en este equipo")
      onOpenChange(false)
    } catch (razon) {
      avisarError("No se pudo guardar la firma o sello", razon)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Una sola columna que puede encogerse (minmax(0,1fr)): un nombre de archivo largo no debe ensanchar el modal. */}
      <DialogContent className="grid-cols-[minmax(0,1fr)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cargar firma o sello</DialogTitle>
          <DialogDescription>Se imprime en los recibos de esta junta, al final del documento, sin línea ni etiqueta.</DialogDescription>
        </DialogHeader>

        <ul className="divide-y border-y text-sm" aria-label="Requisitos de la imagen">
          <Requisito icono={FileImageIcon} titulo="Formato PNG">No se aceptan JPG, PDF ni otros formatos.</Requisito>
          <Requisito icono={EraserIcon} titulo="Debe tener fondo transparente" destacado>
            Es obligatorio: un PNG sin fondo. Si tiene un fondo blanco o de color, se rechaza.
          </Requisito>
          <Requisito icono={ScaleIcon} titulo={`Peso máximo: ${peso(MAX_BYTES_SELLO)}`}>Una imagen más pesada se rechaza.</Requisito>
        </ul>

        <input
          ref={entrada} type="file" accept="image/png" className="sr-only" tabIndex={-1} aria-label="Archivo PNG de la firma o sello"
          onChange={(e) => { const elegido = e.target.files?.[0]; e.target.value = ""; void elegir(elegido) }}
        />
        <button
          type="button" onClick={() => entrada.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setArrastrando(true) }} onDragLeave={() => setArrastrando(false)}
          onDrop={(e) => { e.preventDefault(); setArrastrando(false); void elegir(e.dataTransfer.files?.[0]) }}
          className={`flex w-full flex-col items-center gap-1.5 rounded-lg border border-dashed px-4 py-6 text-center transition-colors outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 ${arrastrando ? "border-primary bg-primary/5" : ""}`}
        >
          <ImageUpIcon className="size-6 text-muted-foreground" aria-hidden="true" />
          <span className="text-sm font-medium">{archivo ? "Elegir otra imagen" : "Elige un archivo PNG o arrástralo aquí"}</span>
          <span className="text-xs text-muted-foreground">PNG sin fondo · hasta {peso(MAX_BYTES_SELLO)}</span>
        </button>

        {validando && <p role="status" className="text-sm text-muted-foreground">Revisando la imagen…</p>}
        {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
        {imagen && archivo && (
          <div className="flex min-w-0 items-center gap-4 border-t pt-4">
            <img
              src={imagen} alt="Vista previa de la firma o sello"
              className="h-24 w-36 shrink-0 rounded-md border bg-[conic-gradient(#e5e5e5_25%,#fff_0_50%,#e5e5e5_0_75%,#fff_0)] bg-[length:12px_12px] object-contain"
            />
            <div className="min-w-0 flex-1 space-y-0.5 overflow-hidden text-sm">
              <p className="flex items-center gap-1.5 font-medium text-success"><CircleCheckIcon className="size-4" aria-hidden="true" /> Imagen válida</p>
              <p className="truncate text-xs text-muted-foreground" title={archivo.nombre}>{archivo.nombre} · {peso(archivo.bytes)}</p>
              <p className="text-xs text-muted-foreground">El damero muestra la transparencia.</p>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type="button" disabled={!imagen || validando} onClick={aceptar}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
