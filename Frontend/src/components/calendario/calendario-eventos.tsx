import { Skeleton } from "@/components/ui/skeleton"
import { useEffect } from "react"
import { addDays, addMonths, addWeeks, endOfWeek, format, isSameMonth, startOfWeek, subMonths, subWeeks } from "date-fns"
import { es } from "date-fns/locale"
import { CalendarClockIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { VistaHoras } from "@/components/calendario/vista-horas"
import { VistaMes } from "@/components/calendario/vista-mes"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ahoraHonduras } from "@/lib/hora-honduras"
import { ALTO_EVENTO, ALTO_HORA, ESTADOS_TURNO, SEPARACION_EVENTO, clasePunto, type EstadoTurno, type EventoTurno, type VistaCalendario } from "@/lib/calendario-eventos"

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

/** Título de la vista: «Noviembre 2026», «9 – 15 nov 2026» o «Viernes 13 de noviembre de 2026». */
function tituloDe(fecha: Date, vista: VistaCalendario) {
  if (vista === "mes") return mayuscula(format(fecha, "MMMM yyyy", { locale: es }))
  if (vista === "semana") {
    const inicio = startOfWeek(fecha, { weekStartsOn: 1 }), fin = endOfWeek(fecha, { weekStartsOn: 1 })
    return isSameMonth(inicio, fin) ? `${format(inicio, "d")} – ${format(fin, "d 'de' MMMM yyyy", { locale: es })}` : `${format(inicio, "d MMM", { locale: es })} – ${format(fin, "d MMM yyyy", { locale: es })}`
  }
  return mayuscula(format(fecha, "EEEE d 'de' MMMM 'de' yyyy", { locale: es }))
}

/** Calendario controlado (mes, semana y día) basado en el bloque «event-calendar-01». No hace peticiones: recibe los eventos ya cargados. */
export function CalendarioEventos({ fecha, onFecha, vista, onVista, eventos, cargando, onSeleccionar, onCrear }: {
  fecha: Date
  onFecha: (fecha: Date) => void
  vista: VistaCalendario
  onVista: (vista: VistaCalendario) => void
  eventos: EventoTurno[]
  cargando?: boolean
  onSeleccionar: (evento: EventoTurno) => void
  onCrear?: (inicio: Date) => void
}) {
  const anterior = () => onFecha(vista === "mes" ? subMonths(fecha, 1) : vista === "semana" ? subWeeks(fecha, 1) : addDays(fecha, -1))
  const siguiente = () => onFecha(vista === "mes" ? addMonths(fecha, 1) : vista === "semana" ? addWeeks(fecha, 1) : addDays(fecha, 1))

  // Atajos M / S / D (mes, semana, día) cuando no se está escribiendo ni hay un panel abierto.
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (e.metaKey || e.ctrlKey || e.altKey || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t?.isContentEditable || document.querySelector("[role=dialog]")) return
      const k = e.key.toLowerCase()
      if (k === "m") onVista("mes"); else if (k === "s") onVista("semana"); else if (k === "d") onVista("dia")
    }
    window.addEventListener("keydown", alPulsar)
    return () => window.removeEventListener("keydown", alPulsar)
  }, [onVista])

  return (
    <div className="flex min-h-0 flex-1 flex-col" style={{ "--alto-evento": `${ALTO_EVENTO}px`, "--separacion-evento": `${SEPARACION_EVENTO}px`, "--alto-hora": `${ALTO_HORA}px` } as React.CSSProperties}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b p-2 sm:p-3">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={() => onFecha(ahoraHonduras())}><CalendarClockIcon />Hoy</Button>
          <Button variant="ghost" size="icon-sm" onClick={anterior} aria-label="Anterior"><ChevronLeftIcon /></Button>
          <Button variant="ghost" size="icon-sm" onClick={siguiente} aria-label="Siguiente"><ChevronRightIcon /></Button>
        </div>
        <h2 className="order-last w-full text-center text-base font-semibold sm:order-none sm:w-auto sm:text-lg">{tituloDe(fecha, vista)}{cargando && <span role="status" aria-busy="true" className="ml-2 inline-block align-middle"><span className="sr-only">Cargando calendario…</span><Skeleton className="inline-block h-3 w-20" /></span>}</h2>
        <ToggleGroup type="single" variant="outline" size="sm" value={vista} onValueChange={(v) => { if (v) onVista(v as VistaCalendario) }} aria-label="Vista del calendario">
          <ToggleGroupItem value="mes" aria-label="Vista de mes">Mes</ToggleGroupItem>
          <ToggleGroupItem value="semana" aria-label="Vista de semana">Semana</ToggleGroupItem>
          <ToggleGroupItem value="dia" aria-label="Vista de día">Día</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        {vista === "mes" ? <VistaMes fecha={fecha} eventos={eventos} onSeleccionar={onSeleccionar} onCrear={onCrear} /> : <VistaHoras fecha={fecha} eventos={eventos} modo={vista} onSeleccionar={onSeleccionar} onCrear={onCrear} />}
      </div>
      <ul aria-label="Colores por estado" className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-3 py-2 text-xs text-muted-foreground">
        {(Object.keys(ESTADOS_TURNO) as EstadoTurno[]).map((e) => <li key={e} className="flex items-center gap-1.5"><span className={clasePunto(e)} aria-hidden="true" />{ESTADOS_TURNO[e]}</li>)}
      </ul>
    </div>
  )
}
