"use client"

import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"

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

// Pagos válidos de ejemplo tomados del diseño (Cobros y pagos > Pagos); se excluye el pago anulado
const chartData = [
  { date: "2026-10-02", total: 110 },
  { date: "2026-10-05", total: 60 },
  { date: "2026-10-07", total: 3400 },
  { date: "2026-10-08", total: 85 },
]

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

export function ChartAreaInteractive() {
  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Pagos recibidos</CardTitle>
        <CardDescription>Pagos válidos de octubre 2026, en lempiras</CardDescription>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <ChartContainer config={chartConfig} className="aspect-auto h-62.5 w-full">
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
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
