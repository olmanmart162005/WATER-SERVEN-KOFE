"use client"

import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"
import { ChartAreaIcon } from "lucide-react"
import { EstadoVacio } from "@/components/estado-vacio"
import type { Dashboard } from "@/lib/modulos/contratos"
import { lempiras, periodoCorto } from "@/lib/modulos/formato"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

const chartConfig = {
  total: {
    label: "Pagos recibidos (L)",
    color: "var(--primary)",
  },
} satisfies ChartConfig

const formatDate = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("es-HN", {
    day: "numeric",
    month: "short",
  })

export function ChartAreaInteractive({ mes, pagos }: { mes: string; pagos: Dashboard["pagosPorDia"] }) {
  // Recharts necesita coordenadas numéricas. El importe original se conserva para mostrarlo.
  const chartData = pagos.map(({ fecha, total }) => ({ date: fecha, total: Number(total), importe: total }))
  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Pagos recibidos</CardTitle>
        <CardDescription>Pagos registrados (incluye pendientes de verificar) de {periodoCorto(mes)}, en lempiras</CardDescription>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        {pagos.length === 0 ? <EstadoVacio icono={ChartAreaIcon} titulo="Sin pagos registrados" descripcion="No hay pagos recibidos en este mes." /> : <ChartContainer config={chartConfig} className="aspect-auto h-62.5 w-full">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="fillTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-total)" stopOpacity={0.8} />
                <stop offset="95%" stopColor="var(--color-total)" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={formatDate}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => formatDate(String(value))}
                  formatter={(_value, _name, item) => lempiras(item.payload.importe)}
                  indicator="dot"
                />
              }
            />
            <Area
              dataKey="total"
              type="natural"
              fill="url(#fillTotal)"
              stroke="var(--color-total)"
            />
          </AreaChart>
        </ChartContainer>}
      </CardContent>
    </Card>
  )
}
