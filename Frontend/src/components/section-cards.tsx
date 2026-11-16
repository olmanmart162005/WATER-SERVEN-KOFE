"use client"

import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  BanknoteIcon,
  PauseCircleIcon,
  TriangleAlertIcon,
  UsersIcon,
} from "lucide-react"
import type { Dashboard } from "@/lib/modulos/contratos"
import { lempiras } from "@/lib/modulos/formato"

export function SectionCards({ indicadores: datos }: { indicadores: Dashboard["indicadores"] }) {
const indicadores = [
  {
    titulo: "Abonados",
    valor: String(datos.abonados),
    detalle: "Abonados activos en la junta",
    icono: UsersIcon,
    valorClass: "",
  },
  {
    titulo: "Conexiones morosas",
    valor: String(datos.conexionesMorosas),
    detalle: "Con mensualidades pendientes",
    icono: TriangleAlertIcon,
    valorClass: "",
  },
  {
    titulo: "Deben suspenderse",
    valor: String(datos.debenSuspenderse),
    detalle: "Alcanzan el límite de meses adeudados",
    icono: PauseCircleIcon,
    valorClass: "text-destructive",
  },
  {
    titulo: "Deuda en mensualidades",
    valor: lempiras(datos.deudaMensualidades),
    detalle: "Total adeudado por las conexiones morosas",
    icono: BanknoteIcon,
    valorClass: "",
  },
]

  return (
    <div className="grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card">
      {indicadores.map(({ titulo, valor, detalle, icono: Icono, valorClass }, i) => (
        <Card
          key={titulo}
          className="motion-stagger @container/card"
          style={{ "--i": i } as React.CSSProperties}
        >
          <CardHeader>
            <CardDescription>{titulo}</CardDescription>
            <CardTitle
              className={`text-2xl font-semibold tabular-nums @[250px]/card:text-3xl ${valorClass}`}
            >
              {valor}
            </CardTitle>
            <CardAction>
              <Icono className="size-5 text-muted-foreground" />
            </CardAction>
          </CardHeader>
          <CardFooter className="text-sm text-muted-foreground">
            {detalle}
          </CardFooter>
        </Card>
      ))}
    </div>
  )
}
