import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts"

import { FranjaResumen } from "@/components/cobros/bloques"
import { Progress } from "@/components/ui/progress"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { moneda } from "@/lib/catalogos"
import { CUENTAS, ULTIMO_MES_CERRADO, cierreDelMes, nombreMes, porCategoria, serieMensual } from "@/lib/conciliacion-mock"

const config = {
  ingresos: { label: "Ingresos", color: "var(--success)" },
  egresos: { label: "Egresos", color: "var(--destructive)" },
  saldoFinal: { label: "Dinero al cierre del mes (eje derecho)", color: "var(--foreground)" },
} satisfies ChartConfig

const pct = (n: number) => `${(n * 100).toFixed(0)} %`

function Seccion({ titulo, ayuda, children }: { titulo: string; ayuda: string; children: React.ReactNode }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-4 border-t pt-8">
      <div className="max-w-3xl">
        <h2 className="text-lg font-semibold">{titulo}</h2>
        <p className="text-sm text-muted-foreground">{ayuda}</p>
      </div>
      {children}
    </section>
  )
}

/** Barras de reparto: cada categoría con su monto y qué parte del total representa. */
function Reparto({ filas, total }: { filas: { categoria: string; monto: number }[]; total: number }) {
  return (
    <ul className="divide-y border-y">
      {filas.map((f) => (
        <li key={f.categoria} className="grid items-center gap-x-4 gap-y-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_7rem_4rem]">
          <span className="text-sm">{f.categoria}</span>
          <span className="text-sm font-medium tabular-nums sm:text-right">{moneda(f.monto)}</span>
          <span className="text-xs text-muted-foreground tabular-nums sm:text-right">{pct(f.monto / total)}</span>
          <Progress value={(f.monto / total) * 100} className="h-1.5 sm:col-span-3" aria-label={`${f.categoria}: ${pct(f.monto / total)} del total`} />
        </li>
      ))}
    </ul>
  )
}

/**
 * Reportes de las conciliaciones, pensados para quien no es contador: primero lo esencial (cuánto entró, cuánto salió,
 * cuánto queda), después de dónde viene y a dónde va el dinero, si se cobra lo que se emite y cuántos meses aguanta la
 * junta con lo que tiene. Todo sale de las conciliaciones ya generadas.
 */
export function ReportesConciliacion() {
  const serie = serieMensual()
  const categorias = porCategoria()
  const ingresos = serie.reduce((a, m) => a + m.ingresos, 0)
  const egresos = serie.reduce((a, m) => a + m.egresos, 0)
  const resultado = ingresos - egresos
  const ultimo = serie[serie.length - 1]!
  const emitido = serie.reduce((a, m) => a + m.emitido, 0)
  const cobrado = serie.reduce((a, m) => a + m.cobrado, 0)
  const egresoPromedio = egresos / serie.length
  const mesesDeFondos = ultimo.saldoFinal / egresoPromedio
  const catIngresos = categorias.filter((c) => c.tipo === "ingreso")
  const catEgresos = categorias.filter((c) => c.tipo === "egreso")
  const mayorGasto = catEgresos[0]
  const cierre = cierreDelMes(ULTIMO_MES_CERRADO)
  const mesesConDiferencia = Array.from({ length: ULTIMO_MES_CERRADO }, (_, i) => cierreDelMes(i + 1).some((c) => c.diferencia !== 0)).filter(Boolean).length

  return (
    <div className="flex flex-col gap-8">
      <FranjaResumen
        etiqueta="Resumen del año"
        cifras={[
          { titulo: "Ingresos de enero a octubre", valor: moneda(ingresos) },
          { titulo: "Egresos", valor: moneda(egresos) },
          { titulo: resultado >= 0 ? "Quedó a favor" : "Faltó", valor: moneda(Math.abs(resultado)), detalle: resultado >= 0 ? "Ingresos menos egresos" : "Se gastó más de lo que entró", alerta: resultado < 0 },
          { titulo: "Dinero disponible hoy", valor: moneda(ultimo.saldoFinal), detalle: "Al cierre de octubre" },
        ]}
      >
        Cada cifra sale de las conciliaciones vigentes de enero a octubre de 2026.
      </FranjaResumen>

      <Seccion titulo="Cuánto entra y cuánto sale cada mes" ayuda="Si la barra de ingresos es más alta que la de egresos, ese mes la junta ahorró. La línea (eje de la derecha) muestra cuánto dinero quedó al cerrar el mes.">
        <ChartContainer config={config} className="h-72 w-full">
          <ComposedChart data={serie} margin={{ left: 4, right: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="nombre" tickLine={false} axisLine={false} />
            <YAxis yAxisId="mes" tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)} mil`} />
            <YAxis yAxisId="saldo" orientation="right" tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)} mil`} />
            <ChartTooltip content={<ChartTooltipContent formatter={(valor) => moneda(Number(valor))} />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar yAxisId="mes" dataKey="ingresos" fill="var(--color-ingresos)" radius={[4, 4, 0, 0]} />
            <Bar yAxisId="mes" dataKey="egresos" fill="var(--color-egresos)" radius={[4, 4, 0, 0]} />
            <Line yAxisId="saldo" dataKey="saldoFinal" stroke="var(--color-saldoFinal)" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ChartContainer>
      </Seccion>

      <Seccion titulo="¿Se cobra lo que se emite?" ayuda="Compara las mensualidades generadas con lo que realmente entró verificado a caja y bancos. «Por cobrar» es lo emitido que todavía no se recupera. Los pagos pendientes de verificar no cuentan hasta que se verifiquen.">
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mes</TableHead><TableHead className="text-right">Emitido</TableHead><TableHead className="text-right">Cobrado</TableHead>
                <TableHead className="min-w-40">Se cobró</TableHead><TableHead className="text-right">Por verificar</TableHead><TableHead className="text-right">Por cobrar acumulado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {serie.map((m) => (
                <TableRow key={m.mes}>
                  <TableCell>{nombreMes(m.mes)}</TableCell>
                  <TableCell className="text-right tabular-nums">{moneda(m.emitido)}</TableCell>
                  <TableCell className="text-right tabular-nums">{moneda(m.cobrado)}</TableCell>
                  <TableCell><div className="flex items-center gap-2"><Progress value={m.recaudacion * 100} className="h-1.5 w-20" aria-label={`Se cobró ${pct(m.recaudacion)} en ${nombreMes(m.mes)}`} /><span className="text-xs tabular-nums">{pct(m.recaudacion)}</span></div></TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{m.pendienteVerificar ? moneda(m.pendienteVerificar) : "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{moneda(m.porCobrar)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Seccion>

      <Seccion titulo="De dónde viene y a dónde va el dinero" ayuda="Cada ingreso y cada egreso por su destino contable, de enero a octubre. Sirve para ver en qué se va el dinero y de qué depende la junta.">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="flex flex-col gap-2"><h3 className="text-sm font-semibold">Ingresos · {moneda(ingresos)}</h3><Reparto filas={catIngresos} total={ingresos} /></div>
          <div className="flex flex-col gap-2"><h3 className="text-sm font-semibold">Egresos · {moneda(egresos)}</h3><Reparto filas={catEgresos} total={egresos} /></div>
        </div>
      </Seccion>

      <Seccion titulo="Indicadores clave" ayuda="Cuatro números que resumen la salud financiera de la junta, explicados en palabras sencillas.">
        <dl className="grid divide-y border-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
          {[
            { t: "Margen del año", v: pct(resultado / ingresos), d: "De cada L 100 que entran, esto es lo que sobra después de pagar los gastos." },
            { t: "Meses de gasto cubiertos", v: `${mesesDeFondos.toFixed(1)} meses`, d: `Con el dinero disponible, la junta paga ${mesesDeFondos.toFixed(1)} meses de gastos al ritmo actual (${moneda(egresoPromedio)} al mes).` },
            { t: "Recaudación del año", v: pct(cobrado / emitido), d: `Se cobró ${moneda(cobrado)} de ${moneda(emitido)} emitidos. Lo que falta es la mora acumulada.` },
            { t: "Mayor gasto", v: mayorGasto ? mayorGasto.categoria : "—", d: mayorGasto ? `Representa ${pct(mayorGasto.monto / egresos)} de todos los egresos.` : "" },
          ].map((i) => (
            <div key={i.t} className="flex flex-col gap-1 py-4 sm:px-5 sm:first:pl-0 sm:last:pr-0">
              <dt className="text-xs text-muted-foreground">{i.t}</dt>
              <dd className="text-2xl font-semibold tracking-tight">{i.v}</dd>
              <dd className="text-sm text-muted-foreground">{i.d}</dd>
            </div>
          ))}
        </dl>
      </Seccion>

      <Seccion titulo="Cuentas al cierre de octubre" ayuda={`Lo que dice el libro frente a lo que dicen el extracto o el arqueo. Hubo diferencias en ${mesesConDiferencia} de ${ULTIMO_MES_CERRADO} meses; una diferencia distinta de cero se investiga antes de cerrar el mes.`}>
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Cuenta</TableHead><TableHead className="text-right">Saldo según el libro</TableHead><TableHead className="text-right">Saldo real</TableHead><TableHead className="text-right">Diferencia</TableHead></TableRow></TableHeader>
            <TableBody>
              {cierre.map((c) => {
                const cuenta = CUENTAS.find((x) => x.id === c.cuentaId)!
                return (
                  <TableRow key={c.cuentaId}>
                    <TableCell>{cuenta.banco} · {cuenta.cuenta}</TableCell>
                    <TableCell className="text-right tabular-nums">{moneda(c.saldoFinal)}</TableCell>
                    <TableCell className="text-right tabular-nums">{moneda(c.saldoReal)}</TableCell>
                    <TableCell className={`text-right font-medium tabular-nums ${c.diferencia !== 0 ? "text-destructive" : "text-success"}`}>{c.diferencia === 0 ? "Cuadra" : moneda(c.diferencia)}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </Seccion>
    </div>
  )
}
