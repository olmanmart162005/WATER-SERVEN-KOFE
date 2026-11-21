import * as React from "react"
import { CircleCheckIcon, Trash2Icon, UploadIcon } from "lucide-react"

import { DialogoSello } from "@/components/cobros/dialogo-sello"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { useSelloRecibo } from "@/hooks/use-sello-recibo"
import { avisarExito } from "@/lib/avisar"

/**
 * Firma o sello de los recibos, en las opciones de «Recibos emitidos». Sin sello: botón «Cargar firma o sello», que
 * abre un modal con los requisitos (PNG sin fondo, hasta 1 MB). Con sello: solo el estado en verde («Sello cargado»)
 * y el botón para quitarlo, que pide confirmación en un modal. La imagen no se muestra aquí.
 */
export function ControlSello() {
  const { sello, quitar } = useSelloRecibo()
  const [cargando, setCargando] = React.useState({ abierto: false, clave: 0 })
  const [quitando, setQuitando] = React.useState(false)

  return (
    <div className="ml-auto flex flex-col items-end gap-1">
      {sello ? (
        <div className="inline-flex h-9 items-stretch divide-x overflow-hidden rounded-md border bg-background">
          <span role="status" className="flex items-center gap-1.5 bg-success/10 px-3 text-sm font-medium text-success">
            <CircleCheckIcon className="size-4" aria-hidden="true" /> Sello cargado
          </span>
          <Button type="button" variant="ghost" size="icon" className="h-full rounded-none text-muted-foreground hover:text-destructive" onClick={() => setQuitando(true)}>
            <Trash2Icon /><span className="sr-only">Quitar la firma o sello</span>
          </Button>
        </div>
      ) : (
        <Button type="button" variant="outline" className="bg-background" onClick={() => setCargando((c) => ({ abierto: true, clave: c.clave + 1 }))}>
          <UploadIcon /> Cargar firma o sello
        </Button>
      )}
      <p className="text-right text-xs text-muted-foreground">
        {sello ? "Se imprime en los recibos. Guardado solo en este equipo." : "PNG sin fondo (transparente), hasta 1 MB. Se guarda solo en este equipo."}
      </p>

      <DialogoSello key={cargando.clave} open={cargando.abierto} onOpenChange={(abierto) => setCargando((c) => ({ ...c, abierto }))} />

      <AlertDialog open={quitando} onOpenChange={setQuitando}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Quitar la firma o sello?</AlertDialogTitle>
            <AlertDialogDescription>
              Los recibos que se vean o se descarguen a partir de ahora saldrán sin él. Puedes cargar otra imagen cuando quieras. Esto solo afecta a este equipo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => { quitar(); avisarExito("Firma o sello quitado") }}>Quitar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
