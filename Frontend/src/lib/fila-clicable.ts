import type * as React from "react"

/**
 * Propiedades de una fila de tabla que abre su detalle al hacer clic o con Enter o espacio. Los controles interiores
 * (enlaces y el menú de opciones) detienen el clic para que no abran el detalle por accidente.
 */
export function filaClicable(abrir: () => void) {
  return {
    tabIndex: 0,
    onClick: abrir,
    onKeyDown: (evento: React.KeyboardEvent) => {
      if (evento.target === evento.currentTarget && (evento.key === "Enter" || evento.key === " ")) { evento.preventDefault(); abrir() }
    },
    className: "cursor-pointer focus-visible:bg-muted/50 focus-visible:outline-none",
  }
}

/** Lo mismo para una tarjeta de la vista de tarjetas: clic y teclado abren el detalle; el estilo lo pone la tarjeta. */
export function tarjetaClicable(abrir: () => void) {
  const { tabIndex, onClick, onKeyDown } = filaClicable(abrir)
  return { tabIndex, onClick, onKeyDown }
}
