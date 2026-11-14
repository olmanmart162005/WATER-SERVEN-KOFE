import { useEffect, useMemo, useRef } from "react"
import { addHours, areIntervalsOverlapping, eachDayOfInterval, endOfWeek, format, getHours, getMinutes, startOfDay, startOfWeek } from "date-fns"
import { es } from "date-fns/locale"

import { EventoItem } from "@/components/calendario/evento-item"
import { useIndicadorHora } from "@/hooks/use-indicador-hora"
import { esHoy, hora12Compacta } from "@/lib/hora-honduras"
import { ALTO_HORA, HORA_FIN, HORA_INICIAL_VISIBLE, HORA_INICIO, eventosDelDia, type EventoTurno } from "@/lib/calendario-eventos"
import { cn } from "@/lib/utils"

type Posicionado = { evento: EventoTurno; arriba: number; alto: number; izquierda: number; ancho: number; z: number }

/** Vista por horas: una semana (lunes a domingo) o un solo día. */
export function VistaHoras({ fecha, eventos, modo, onSeleccionar, onCrear }: {
  fecha: Date
  eventos: EventoTurno[]
  modo: "semana" | "dia"
  onSeleccionar: (evento: EventoTurno) => void
  onCrear?: (inicio: Date) => void
}) {
  const dias = useMemo(() => modo === "dia" ? [startOfDay(fecha)] : eachDayOfInterval({ start: startOfWeek(fecha, { weekStartsOn: 1 }), end: endOfWeek(fecha, { weekStartsOn: 1 }) }), [fecha, modo])
  const horas = useMemo(() => Array.from({ length: HORA_FIN - HORA_INICIO }, (_, i) => addHours(startOfDay(fecha), HORA_INICIO + i)), [fecha])
  const columnas = { gridTemplateColumns: `3.5rem repeat(${dias.length}, minmax(0, 1fr))` }

  const posicionados = useMemo<Posicionado[][]>(() => dias.map((dia) => {
    const delDia = eventosDelDia(eventos, dia)
    const columnasOcupadas: EventoTurno[][] = []
    return delDia.map((evento) => {
      const inicio = getHours(evento.start) + getMinutes(evento.start) / 60
      const fin = Math.max(getHours(evento.end) + getMinutes(evento.end) / 60, inicio + 0.25)
      let c = 0
      while (columnasOcupadas[c]?.some((o) => areIntervalsOverlapping({ start: evento.start, end: evento.end }, { start: o.start, end: o.end }))) c++
      ;(columnasOcupadas[c] ??= []).push(evento)
      return { evento, arriba: (inicio - HORA_INICIO) * ALTO_HORA, alto: (fin - inicio) * ALTO_HORA, izquierda: c * 0.12, ancho: 1 - c * 0.12, z: 10 + c }
    })
  }), [dias, eventos])

  const { posicion, visible } = useIndicadorHora(fecha, modo, HORA_INICIO, HORA_FIN)
  const desplazable = useRef<HTMLDivElement>(null)
  useEffect(() => { if (desplazable.current) desplazable.current.scrollTop = (HORA_INICIAL_VISIBLE - HORA_INICIO) * ALTO_HORA }, [modo])

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-vista={modo}>
      <div className="grid border-b bg-muted/30" style={columnas}>
        <div className="py-2" />
        {dias.map((dia) => (
          <div key={dia.toString()} data-hoy={esHoy(dia) || undefined} className="py-2 text-center text-xs text-muted-foreground data-hoy:font-semibold data-hoy:text-primary sm:text-sm">
            <span className="capitalize sm:hidden" aria-hidden="true">{format(dia, "EEEEE d", { locale: es })}</span>
            <span className="capitalize max-sm:hidden">{format(dia, modo === "dia" ? "EEEE d 'de' MMMM" : "EEE dd", { locale: es })}</span>
          </div>
        ))}
      </div>
      <div ref={desplazable} className="h-[calc(100dvh-26rem)] min-h-[24rem] overflow-y-auto">
        <div className="grid" style={{ ...columnas, height: (HORA_FIN - HORA_INICIO) * ALTO_HORA }}>
          <div className="border-r">
            {horas.map((hora, i) => (
              <div key={hora.toString()} className="relative border-b last:border-b-0" style={{ height: ALTO_HORA }}>
                {i > 0 && <span className="absolute -top-2.5 left-0 flex w-full justify-end bg-background pe-2 text-[10px] text-muted-foreground sm:text-xs">{hora12Compacta(getHours(hora), 0)}</span>}
              </div>
            ))}
          </div>
          {dias.map((dia, d) => (
            <div key={dia.toString()} data-hoy={esHoy(dia) || undefined} className="relative border-r last:border-r-0 data-hoy:bg-primary/5">
              {horas.map((hora) => (
                <div
                  key={hora.toString()}
                  className={cn("border-b last:border-b-0", onCrear && "cursor-pointer hover:bg-accent/40")}
                  style={{ height: ALTO_HORA }}
                  onClick={() => onCrear?.(new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), getHours(hora), 0))}
                />
              ))}
              {posicionados[d].map((p) => (
                <div key={p.evento.id} className="absolute px-0.5" style={{ top: p.arriba, height: p.alto, left: `${p.izquierda * 100}%`, width: `${p.ancho * 100}%`, zIndex: p.z }}>
                  <EventoItem evento={p.evento} vista="horas" onClick={(e) => { e.stopPropagation(); onSeleccionar(p.evento) }} />
                </div>
              ))}
              {visible && esHoy(dia) && (
                <div className="pointer-events-none absolute right-0 left-0 z-30" style={{ top: `${posicion}%` }}>
                  <div className="relative flex items-center"><div className="absolute -left-1 size-2 rounded-full bg-primary" /><div className="h-0.5 w-full bg-primary" /></div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
