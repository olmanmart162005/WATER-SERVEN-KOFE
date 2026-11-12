import type * as React from "react"
import { SearchIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

/** Tarjeta de indicador: título, valor grande y una línea de detalle. */
export function Indicador({ titulo, valor, detalle, icono: Icono, alerta = false }: {
  titulo: string
  valor: string
  detalle: string
  icono: React.ComponentType<{ className?: string }>
  alerta?: boolean
}) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{titulo}</CardDescription>
        <CardTitle className={`text-2xl tabular-nums ${alerta ? "text-destructive" : ""}`}>{valor}</CardTitle>
        <CardAction><Icono className="size-5 text-muted-foreground" aria-hidden="true" /></CardAction>
      </CardHeader>
      <p className="px-6 pb-6 text-sm text-muted-foreground">{detalle}</p>
    </Card>
  )
}

export function Buscador({ etiqueta, placeholder, valor, onCambio }: {
  etiqueta: string
  placeholder: string
  valor: string
  onCambio: (valor: string) => void
}) {
  return (
    <InputGroup className="min-w-56 flex-1 sm:max-w-sm">
      <InputGroupAddon><SearchIcon aria-hidden="true" /></InputGroupAddon>
      <InputGroupInput aria-label={etiqueta} placeholder={placeholder} value={valor} onChange={(e) => onCambio(e.target.value)} />
    </InputGroup>
  )
}

const POR_PAGINA = ["8", "20", "50"]

/** Pie de tabla: «Mostrando 1–8 de N», filas por página y navegación. */
export function PiePaginacion({ total, pagina, porPagina, nombre, onPagina, onPorPagina }: {
  total: number
  pagina: number
  porPagina: number
  nombre: string
  onPagina: (pagina: number) => void
  onPorPagina: (porPagina: number) => void
}) {
  const desde = total > 0 ? pagina * porPagina + 1 : 0
  const hasta = Math.min(total, (pagina + 1) * porPagina)
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm">
      <p role="status" className="text-muted-foreground">
        {total === 0 ? "Sin resultados" : `Mostrando ${desde}–${hasta} de ${total} ${nombre}`}
      </p>
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">Por página</span>
        <Select value={String(porPagina)} onValueChange={(v) => { onPorPagina(Number(v)); onPagina(0) }}>
          <SelectTrigger size="sm" aria-label={`${nombre} por página`}><SelectValue /></SelectTrigger>
          <SelectContent>{POR_PAGINA.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
        </Select>
        <Button variant="outline" size="sm" disabled={pagina === 0} onClick={() => onPagina(pagina - 1)}>Anterior</Button>
        <Button variant="outline" size="sm" disabled={hasta >= total} onClick={() => onPagina(pagina + 1)}>Siguiente</Button>
      </div>
    </div>
  )
}
