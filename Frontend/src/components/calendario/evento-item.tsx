import { differenceInMinutes } from "date-fns"

import { ESTADOS_TURNO, clasePunto, clasesColor, horaCompacta, horaCorta, type EventoTurno } from "@/lib/calendario-eventos"
import { cn } from "@/lib/utils"

/** Evento del calendario: píldora en el mes, tarjeta en las vistas por horas. Es un botón (teclado y lector de pantalla). */
export function EventoItem({ evento, vista, onClick, className }: {
  evento: EventoTurno
  vista: "mes" | "horas"
  onClick?: (e: React.MouseEvent) => void
  className?: string
}) {
  const minutos = differenceInMinutes(evento.end, evento.start)
  const cancelada = evento.estado === "cancelada"
  const etiqueta = `${evento.titulo}, ${horaCorta(evento.start)} a ${horaCorta(evento.end)}, ${ESTADOS_TURNO[evento.estado]}`
  return (
    <button
      type="button"
      data-evento-calendario
      aria-label={etiqueta}
      onClick={onClick}
      className={cn(
        "flex w-full min-w-0 rounded-md text-left font-medium shadow-sm ring-1 ring-inset transition outline-none select-none hover:-translate-y-px hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring dark:hover:brightness-110",
        clasesColor(evento.estado),
        (cancelada || evento.estado === "completada") && "opacity-80",
        cancelada && "line-through decoration-rose-500/50",
        vista === "mes"
          ? "h-(--alto-evento) items-center gap-1.5 px-2 text-[10px] sm:text-xs"
          : cn("h-full gap-0.5 px-2 py-1.5 text-[10px] sm:text-xs", minutos < 45 ? "items-center" : "flex-col"),
        className,
      )}
    >
      {vista === "mes" ? (
        <>
          <span className={clasePunto(evento.estado)} aria-hidden="true" />
          <span className="block min-w-0 flex-1 truncate"><span className="font-normal opacity-70 sm:text-[11px]">{horaCompacta(evento.start)} </span>{evento.titulo}</span>
        </>
      ) : minutos < 45 ? (
        <span className="flex min-w-0 items-center gap-1.5">
          <span className={clasePunto(evento.estado)} aria-hidden="true" />
          <span className="truncate">{evento.titulo} <span className="opacity-70">{horaCompacta(evento.start)}</span></span>
        </span>
      ) : (
        <>
          <span className="flex min-w-0 items-center gap-1.5">
            <span className={clasePunto(evento.estado)} aria-hidden="true" />
            <span className="truncate font-semibold">{evento.titulo}</span>
          </span>
          <span className="truncate font-normal opacity-75 sm:text-[11px]">{horaCorta(evento.start)} – {horaCorta(evento.end)}</span>
          {minutos >= 75 && <span className="truncate font-normal opacity-75 sm:text-[11px]">{ESTADOS_TURNO[evento.estado]}</span>}
        </>
      )}
    </button>
  )
}
