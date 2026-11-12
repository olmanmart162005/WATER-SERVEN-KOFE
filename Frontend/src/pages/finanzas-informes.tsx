import * as React from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ArrowDownLeftIcon, ArrowUpRightIcon, LandmarkIcon, PiggyBankIcon } from "lucide-react"

import { Indicador } from "@/components/cobros/bloques"
import { DemoBadge } from "@/components/demo-badge"
import { EstadoModulo } from "@/components/modulo-estado"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useCuentas } from "@/hooks/use-finanzas"
import { useModuloJunta } from "@/hooks/use-modulo"
import { fuenteGastosCategoria, fuenteRecaudacion, fuenteResumenMensual, fuenteResumenTrimestral } from "@/lib/demo/fuentes"
import {
  gastosCategoriaRespuestaSchema, recaudacionRespuestaSchema, resumenesMensualesSchema, resumenesTrimestralesSchema, type TipoCargo,
} from "@/lib/modulos/contratos"
import { ETIQUETA_TIPO_CARGO } from "@/lib/modulos/etiquetas"
import { aCentavos, centavosATexto, fechaCorta, lempiras, periodoCorto, sumarDinero } from "@/lib/modulos/formato"
import { hoyLocal } from "@/lib/operaciones-api"

const configuracion = {
  ingresos: { label: "Ingresos", color: "var(--chart-1)" },
  egresos: { label: "Egresos", color: "var(--chart-2)" },
} satisfies ChartConfig

const dinero = (centavos: number) => lempiras(centavosATexto(centavos))

export default function FinanzasInformesPage() {
  const [hoy] = React.useState(hoyLocal)
  const anioActual = Number(hoy.slice(0, 4))
  const [anio, setAnio] = React.useState(String(anioActual))
  const rango = { desde: `${anio}-01-01`, hasta: `${anio}-12-31` }
  const mensual = useModuloJunta({ permiso: "finanzas.ver", sub: "/informes/resumen-mensual", consulta: rango, schema: resumenesMensualesSchema, fuente: fuenteResumenMensual })
  const trimestral = useModuloJunta({ permiso: "finanzas.ver", sub: "/informes/resumen-trimestral", consulta: { anio }, schema: resumenesTrimestralesSchema, fuente: fuenteResumenTrimestral })
  const gastos = useModuloJunta({ permiso: "finanzas.ver", sub: "/informes/gastos-por-categoria", consulta: rango, schema: gastosCategoriaRespuestaSchema, fuente: fuenteGastosCategoria })
  const recaudacion = useModuloJunta({ permiso: "finanzas.ver", sub: "/informes/recaudacion-por-concepto", consulta: rango, schema: recaudacionRespuestaSchema, fuente: fuenteRecaudacion })
  const cuentas = useCuentas("activo")
  const esDemo = mensual.esDemo || trimestral.esDemo || gastos.esDemo || recaudacion.esDemo || cuentas.esDemo

  const meses = mensual.data ?? []
  const ingresos = sumarDinero(meses.map((m) => m.ingresos))
  const egresos = sumarDinero(meses.map((m) => m.egresos))
  const datosGrafico = meses.map((m) => ({ mes: periodoCorto(m.mes), ingresos: Number(m.ingresos), egresos: Number(m.egresos) }))

  const porCategoria = React.useMemo(() => {
    const grupos = new Map<number, { categoria: string; movimientos: number; total: number }>()
    for (const g of gastos.data ?? []) {
      const fila = grupos.get(g.categoriaId) ?? { categoria: g.categoria, movimientos: 0, total: 0 }
      fila.movimientos += g.cantidadMovimientos
      fila.total += aCentavos(g.totalEgresos)
      grupos.set(g.categoriaId, fila)
    }
    return [...grupos.values()].sort((a, b) => b.total - a.total)
  }, [gastos.data])
  const totalGastos = porCategoria.reduce((a, g) => a + g.total, 0)

  const porConcepto = React.useMemo(() => {
    const grupos = new Map<TipoCargo, { aplicaciones: number; total: number }>()
    for (const r of recaudacion.data ?? []) {
      const fila = grupos.get(r.concepto) ?? { aplicaciones: 0, total: 0 }
      fila.aplicaciones += r.aplicaciones
      fila.total += aCentavos(r.montoRecaudado)
      grupos.set(r.concepto, fila)
    }
    return [...grupos.entries()].sort((a, b) => b[1].total - a[1].total)
  }, [recaudacion.data])

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-muted-foreground">Consolidado de ingresos, gastos y saldos de la junta por mes, trimestre, categoría y concepto de cobro.</p>
        <div className="flex flex-wrap items-center gap-2">
          {esDemo && <DemoBadge />}
          <label htmlFor="ejercicio" className="text-sm font-medium">Ejercicio</label>
          <Select value={anio} onValueChange={setAnio}>
            <SelectTrigger id="ejercicio" className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>{[anioActual, anioActual - 1, anioActual - 2].map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador titulo={`Ingresos ${anio}`} valor={dinero(ingresos)} detalle="Movimientos registrados" icono={ArrowDownLeftIcon} />
        <Indicador titulo={`Egresos ${anio}`} valor={dinero(egresos)} detalle="Movimientos registrados" icono={ArrowUpRightIcon} />
        <Indicador titulo="Resultado neto" valor={dinero(ingresos - egresos)} alerta={ingresos - egresos < 0} detalle="Ingresos menos egresos" icono={PiggyBankIcon} />
        <Indicador titulo="Saldo disponible" valor={dinero(sumarDinero((cuentas.data ?? []).map((c) => c.saldoCalculado)))} detalle="Suma de las cuentas activas hoy" icono={LandmarkIcon} />
      </div>

      <Tabs defaultValue="mensual" className="gap-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="mensual">Resumen mensual</TabsTrigger>
          <TabsTrigger value="trimestral">Resumen trimestral</TabsTrigger>
          <TabsTrigger value="gastos">Gastos por categoría</TabsTrigger>
          <TabsTrigger value="recaudacion">Recaudación por concepto</TabsTrigger>
        </TabsList>

        <TabsContent value="mensual" className="flex flex-col gap-4">
          <EstadoModulo origen={mensual.origen} error={mensual.error} nombre="el resumen mensual" onReintentar={mensual.reload}>
            <Card>
              <CardHeader><CardTitle>Ingresos y egresos por mes</CardTitle><CardDescription>Comparativa mensual de flujo de caja del ejercicio {anio}.</CardDescription></CardHeader>
              <CardContent>
                {datosGrafico.length === 0 ? <p className="py-8 text-center text-muted-foreground">No hay movimientos en {anio}.</p> : (
                  <ChartContainer config={configuracion} className="h-64 w-full" role="img" aria-label={`Gráfico de ingresos y egresos por mes de ${anio}. Los mismos datos están en la tabla siguiente.`}>
                    <BarChart data={datosGrafico}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="mes" tickLine={false} axisLine={false} />
                      <YAxis tickLine={false} axisLine={false} width={56} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <ChartLegend content={<ChartLegendContent />} />
                      <Bar dataKey="ingresos" fill="var(--color-ingresos)" radius={4} />
                      <Bar dataKey="egresos" fill="var(--color-egresos)" radius={4} />
                    </BarChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>
            <Card className="py-0">
              <Table>
                <TableHeader><TableRow><TableHead>Mes</TableHead><TableHead className="text-right">Ingresos</TableHead><TableHead className="text-right">Egresos</TableHead><TableHead className="text-right">Resultado neto</TableHead></TableRow></TableHeader>
                <TableBody>
                  {meses.length === 0 && <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">Sin movimientos en el ejercicio.</TableCell></TableRow>}
                  {[...meses].reverse().map((m) => (
                    <TableRow key={m.mes}>
                      <TableCell className="font-medium">{periodoCorto(m.mes)}</TableCell>
                      <TableCell className="text-right tabular-nums">{lempiras(m.ingresos)}</TableCell>
                      <TableCell className="text-right tabular-nums">{lempiras(m.egresos)}</TableCell>
                      <TableCell className={`text-right tabular-nums ${m.resultadoNeto.startsWith("-") ? "text-destructive" : "text-success"}`}>{lempiras(m.resultadoNeto)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                {meses.length > 0 && <TableFooter><TableRow><TableCell>Total {anio}</TableCell><TableCell className="text-right tabular-nums">{dinero(ingresos)}</TableCell><TableCell className="text-right tabular-nums">{dinero(egresos)}</TableCell><TableCell className="text-right tabular-nums">{dinero(ingresos - egresos)}</TableCell></TableRow></TableFooter>}
              </Table>
            </Card>
          </EstadoModulo>
        </TabsContent>

        <TabsContent value="trimestral">
          <EstadoModulo origen={trimestral.origen} error={trimestral.error} nombre="el resumen trimestral" onReintentar={trimestral.reload}>
            <Card className="py-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Trimestre</TableHead><TableHead className="text-right">Saldo inicial</TableHead><TableHead className="text-right">Mensualidades</TableHead>
                    <TableHead className="text-right">Otros ingresos</TableHead><TableHead className="text-right">Gastos</TableHead><TableHead className="text-right">Saldo calculado</TableHead>
                    <TableHead className="text-right">Saldo registrado</TableHead><TableHead>Diferencia</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(trimestral.data ?? []).length === 0 && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">Sin movimientos en el ejercicio.</TableCell></TableRow>}
                  {(trimestral.data ?? []).map((t) => (
                    <TableRow key={`${t.anio}-${t.trimestre}`}>
                      <TableCell className="font-medium">T{t.trimestre} {t.anio}<br /><span className="text-xs text-muted-foreground">{fechaCorta(t.inicio)} – {fechaCorta(t.fin)}</span></TableCell>
                      <TableCell className="text-right tabular-nums">{lempiras(t.saldoInicial)}</TableCell>
                      <TableCell className="text-right tabular-nums">{lempiras(t.ingresosMensualidades)}</TableCell>
                      <TableCell className="text-right tabular-nums">{lempiras(t.otrosIngresos)}</TableCell>
                      <TableCell className="text-right tabular-nums">{lempiras(t.gastos)}</TableCell>
                      <TableCell className="text-right tabular-nums">{lempiras(t.saldoCalculado)}</TableCell>
                      <TableCell className="text-right tabular-nums">{t.saldoRegistrado ? lempiras(t.saldoRegistrado) : "—"}</TableCell>
                      <TableCell>{t.diferencia === null ? <Badge variant="secondary">Sin cierre</Badge> : aCentavos(t.diferencia) === 0 ? <Badge>Conciliado</Badge> : <Badge variant="destructive">{lempiras(t.diferencia)}</Badge>}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </EstadoModulo>
        </TabsContent>

        <TabsContent value="gastos">
          <EstadoModulo origen={gastos.origen} error={gastos.error} nombre="los gastos por categoría" onReintentar={gastos.reload}>
            <Card className="py-0">
              <Table>
                <TableHeader><TableRow><TableHead>Categoría</TableHead><TableHead className="text-right">Movimientos</TableHead><TableHead className="text-right">Total</TableHead><TableHead className="text-right">Parte del gasto</TableHead></TableRow></TableHeader>
                <TableBody>
                  {porCategoria.length === 0 && <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">Sin gastos en el ejercicio.</TableCell></TableRow>}
                  {porCategoria.map((g) => (
                    <TableRow key={g.categoria}>
                      <TableCell className="font-medium">{g.categoria}</TableCell>
                      <TableCell className="text-right tabular-nums">{g.movimientos}</TableCell>
                      <TableCell className="text-right tabular-nums">{dinero(g.total)}</TableCell>
                      <TableCell className="text-right tabular-nums">{totalGastos > 0 ? `${Math.round((g.total * 1000) / totalGastos) / 10}%` : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                {porCategoria.length > 0 && <TableFooter><TableRow><TableCell>Total</TableCell><TableCell className="text-right tabular-nums">{porCategoria.reduce((a, g) => a + g.movimientos, 0)}</TableCell><TableCell className="text-right tabular-nums">{dinero(totalGastos)}</TableCell><TableCell /></TableRow></TableFooter>}
              </Table>
            </Card>
          </EstadoModulo>
        </TabsContent>

        <TabsContent value="recaudacion">
          <EstadoModulo origen={recaudacion.origen} error={recaudacion.error} nombre="la recaudación por concepto" onReintentar={recaudacion.reload}>
            <Card className="py-0">
              <Table>
                <TableHeader><TableRow><TableHead>Concepto</TableHead><TableHead className="text-right">Aplicaciones</TableHead><TableHead className="text-right">Recaudado</TableHead></TableRow></TableHeader>
                <TableBody>
                  {porConcepto.length === 0 && <TableRow><TableCell colSpan={3} className="py-8 text-center text-muted-foreground">Sin cobros en el ejercicio.</TableCell></TableRow>}
                  {porConcepto.map(([concepto, f]) => (
                    <TableRow key={concepto}><TableCell className="font-medium">{ETIQUETA_TIPO_CARGO[concepto]}</TableCell><TableCell className="text-right tabular-nums">{f.aplicaciones}</TableCell><TableCell className="text-right tabular-nums">{dinero(f.total)}</TableCell></TableRow>
                  ))}
                </TableBody>
                {porConcepto.length > 0 && <TableFooter><TableRow><TableCell>Total</TableCell><TableCell className="text-right tabular-nums">{porConcepto.reduce((a, [, f]) => a + f.aplicaciones, 0)}</TableCell><TableCell className="text-right tabular-nums">{dinero(porConcepto.reduce((a, [, f]) => a + f.total, 0))}</TableCell></TableRow></TableFooter>}
              </Table>
            </Card>
          </EstadoModulo>
        </TabsContent>
      </Tabs>
    </div>
  )
}
