import { useMemo, useState } from "react"
import { addDays, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from "date-fns"
import { es } from "date-fns/locale"

import { EventoItem } from "@/components/calendario/evento-item"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useVisibilidadEventos } from "@/hooks/use-visibilidad-eventos"
import { esHoy } from "@/lib/hora-honduras"
import { ALTO_EVENTO, SEPARACION_EVENTO, eventosDelDia, type EventoTurno } from "@/lib/calendario-eventos"
import { cn } from "@/lib/utils"

// 1 de enero de 2024 fue lunes: sirve de referencia para los nombres de los días.
const NOMBRES_DIAS = Array.from({ length: 7 }, (_, i) => format(addDays(new Date(2024, 0, 1), i), "EEE", { locale: es }))

/** Cuadrícula del mes, de lunes a domingo. */
export function VistaMes({ fecha, eventos, onSeleccionar, onCrear }: {
  fecha: Date
  eventos: EventoTurno[]
  onSeleccionar: (evento: EventoTurno) => void
  onCrear?: (inicio: Date) => void
}) {
  const semanas = useMemo(() => {
    const dias = eachDayOfInterval({ start: startOfWeek(startOfMonth(fecha), { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(fecha), { weekStartsOn: 1 }) })
    return Array.from({ length: dias.length / 7 }, (_, i) => dias.slice(i * 7, i * 7 + 7))
  }, [fecha])
  const [diaAbierto, setDiaAbierto] = useState<string | null>(null)
  const { contenidoRef, visibles } = useVisibilidadEventos({ altoEvento: ALTO_EVENTO, separacion: SEPARACION_EVENTO })

  return (
    <div className="contents" data-vista="mes">
      <div className="grid grid-cols-7 border-b bg-muted/30">
        {NOMBRES_DIAS.map((nombre) => <div key={nombre} className="py-2 text-center text-xs font-medium text-muted-foreground capitalize sm:text-sm">{nombre}</div>)}
      </div>
      <div className="grid flex-1 auto-rows-fr">
        {semanas.map((semana, s) => (
          <div key={`semana-${s}`} className="grid grid-cols-7 [&:last-child>*]:border-b-0">
            {semana.map((dia, d) => {
              const delDia = eventosDelDia(eventos, dia)
              const cuantos = visibles(delDia.length)
              const ocultos = delDia.length - cuantos
              const clave = format(dia, "yyyy-MM-dd")
              return (
                <div
                  key={clave}
                  data-hoy={esHoy(dia) || undefined}
                  data-fuera={!isSameMonth(dia, fecha) || undefined}
                  className={cn("group relative min-w-0 border-r border-b p-0.5 last:border-r-0 data-fuera:bg-muted/30 data-fuera:text-muted-foreground/70 data-hoy:bg-primary/5 sm:p-1", onCrear && "cursor-pointer hover:bg-accent/40")}
                  onClick={(e) => { if (onCrear && !(e.target as HTMLElement).closest("[data-evento-calendario],[data-slot^=popover-]")) onCrear(new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), 9, 0)) }}
                >
                  <div className="mt-0.5 inline-flex size-6 items-center justify-center rounded-full text-xs group-data-hoy:bg-primary group-data-hoy:font-semibold group-data-hoy:text-primary-foreground sm:text-sm">{format(dia, "d")}</div>
                  <div ref={s === 0 && d === 0 ? contenidoRef : null} className="min-h-[calc((var(--alto-evento)+var(--separacion-evento))*2)] sm:min-h-[calc((var(--alto-evento)+var(--separacion-evento))*3)]">
                    {delDia.slice(0, cuantos).map((evento) => (
                      <div key={evento.id} className="mt-(--separacion-evento)"><EventoItem evento={evento} vista="mes" onClick={(e) => { e.stopPropagation(); onSeleccionar(evento) }} /></div>
                    ))}
                    {ocultos > 0 && (
                      <Popover open={diaAbierto === clave} onOpenChange={(abierto) => setDiaAbierto(abierto ? clave : null)}>
                        <PopoverTrigger asChild>
                          <button type="button" className="mt-(--separacion-evento) flex h-(--alto-evento) w-full items-center rounded-sm px-1 text-[10px] text-muted-foreground outline-none hover:bg-muted/60 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:px-2 sm:text-xs" onClick={(e) => e.stopPropagation()}>
                            + {ocultos} <span className="max-sm:sr-only">&nbsp;más</span>
                          </button>
                        </PopoverTrigger>
                        <PopoverContent align="center" className="w-64 space-y-2 p-3">
                          <p className="text-sm font-medium capitalize">{format(dia, "EEEE d 'de' MMMM", { locale: es })}</p>
                          <div className="space-y-1">{delDia.map((evento) => <EventoItem key={evento.id} evento={evento} vista="mes" onClick={(e) => { e.stopPropagation(); setDiaAbierto(null); onSeleccionar(evento) }} />)}</div>
                        </PopoverContent>
                      </Popover>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
