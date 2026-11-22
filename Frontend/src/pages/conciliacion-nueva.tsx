import * as React from "react"
import { AlertTriangleIcon, ArrowLeftIcon, ArrowRightIcon, CheckCircle2Icon, CheckIcon, ExternalLinkIcon } from "lucide-react"
import { Link, useNavigate, useSearchParams } from "react-router"

import { AvisoEjemplo } from "@/components/conciliacion/tabla-auxiliar"
import { PasoVerificarBanco } from "@/components/conciliacion/verificar-banco"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@/components/reui/stepper"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { avisarExito } from "@/lib/avisar"
import { fechaCorta, moneda } from "@/lib/catalogos"
import {
  ALERTAS_MOVIMIENTOS, CUENTAS, HOY_EJEMPLO, MES_NUEVO, PAGOS_POR_VERIFICAR, ULTIMO_MES_CERRADO, cierreDelMes, movimientosDe, nombreMes, periodoDe,
} from "@/lib/conciliacion-mock"

const PASOS = [
  { titulo: "Periodo y cuentas", corto: "Qué conciliar", descripcion: "Elige el mes y las cuentas." },
  { titulo: "Saldos iniciales", corto: "Con qué empezamos", descripcion: "Comprueba que el punto de partida es el correcto." },
  { titulo: "Pagos por verificar", corto: "Pagos pendientes", descripcion: "Los pagos sin verificar no cuentan." },
  { titulo: "Movimientos del periodo", corto: "Revisar el libro", descripcion: "Corrige lo que no se puede conciliar." },
  { titulo: "Extracto del banco", corto: "Verificar banco (opcional)", descripcion: "Opcional: compara tus cobros con el banco." },
  { titulo: "Saldo real", corto: "Contra el banco", descripcion: "Compara con el extracto o el arqueo." },
  { titulo: "Revisar y conciliar", corto: "Confirmar", descripcion: "Último vistazo antes de guardar." },
] as const

const dia2 = (mes: number, dia: number) => fechaCorta(`2026-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`)

/**
 * Asistente «Nueva conciliación» (propuesta con datos de ejemplo). Seis pasos con un único objetivo cada uno: elegir qué se
 * concilia, confirmar de dónde se parte, resolver los pagos pendientes, limpiar los movimientos, comparar con el dinero real
 * y revisar el resultado. Solo se puede avanzar cuando el paso actual está en orden; se puede volver atrás sin perder lo hecho.
 */
export default function ConciliacionNuevaPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const mesPedido = Number(params.get("mes"))
  const [mes, setMes] = React.useState(mesPedido >= 1 && mesPedido <= ULTIMO_MES_CERRADO ? mesPedido : MES_NUEVO)
  const [paso, setPaso] = React.useState(1)
  const [maxPaso, setMaxPaso] = React.useState(1)
  const [seleccion, setSeleccion] = React.useState<number[]>(CUENTAS.map((c) => c.id))
  const [pagosListos, setPagosListos] = React.useState(false)
  const [dejarFuera, setDejarFuera] = React.useState(false)
  const [corregidas, setCorregidas] = React.useState<number[]>([])
  const [saldoReal, setSaldoReal] = React.useState<Record<number, string>>({})
  const [guardando, setGuardando] = React.useState(false)

  const parcial = mes === MES_NUEVO
  const hastaDia = parcial ? HOY_EJEMPLO.dia : new Date(2026, mes, 0).getDate()
  const regenera = mes <= ULTIMO_MES_CERRADO
  const cuentas = CUENTAS.filter((c) => seleccion.includes(c.id))

  const libro = cuentas.map((c) => {
    const inicial = mes === 1 ? cierreDelMes(1).find((x) => x.cuentaId === c.id)!.saldoInicial : cierreDelMes(mes - 1).find((x) => x.cuentaId === c.id)!.saldoFinal
    const movs = movimientosDe(c.id, mes).filter((m) => m.dia <= hastaDia)
    const ingresos = movs.filter((m) => m.tipo === "ingreso").reduce((a, m) => a + m.monto, 0)
    const egresos = movs.filter((m) => m.tipo === "egreso").reduce((a, m) => a + m.monto, 0)
    return { cuenta: c, inicial, movimientos: movs.length, ingresos, egresos, final: inicial + ingresos - egresos }
  })
  const real = (id: number, porDefecto: number) => (saldoReal[id] !== undefined ? Number(saldoReal[id]) : porDefecto)
  const alertasPendientes = parcial ? ALERTAS_MOVIMIENTOS.filter((a) => a.bloquea && !corregidas.includes(a.id)) : []
  const hayPagosPorVerificar = parcial && !pagosListos && !dejarFuera

  /** Qué falta para avanzar desde cada paso (texto vacío = se puede avanzar). */
  const bloqueo = [
    seleccion.length === 0 ? "Elige al menos una cuenta." : "",
    "",
    hayPagosPorVerificar ? "Verifica los pagos pendientes o confirma que los dejas fuera." : "",
    alertasPendientes.length > 0 ? `Corrige ${alertasPendientes.length === 1 ? "el movimiento marcado" : `los ${alertasPendientes.length} movimientos marcados`} para poder conciliar.` : "",
    "",
    libro.some((l) => !Number.isFinite(real(l.cuenta.id, l.final))) ? "Escribe el saldo real de cada cuenta." : "",
    "",
  ][paso - 1]!

  const ir = (siguiente: number) => { setPaso(siguiente); setMaxPaso((m) => Math.max(m, siguiente)) }
  const totalDebe = libro.reduce((a, l) => a + l.inicial + l.ingresos, 0)
  const totalHaber = libro.reduce((a, l) => a + l.egresos, 0)
  const diferencia = libro.reduce((a, l) => a + (real(l.cuenta.id, l.final) - l.final), 0)

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <Button asChild variant="ghost" size="sm" className="w-fit -ml-2"><Link to="/finanzas/conciliacion"><ArrowLeftIcon /> Historial de conciliaciones</Link></Button>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Nueva conciliación</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Un paso a la vez. Al final queda una fotografía del periodo que no se puede borrar; si algo cambia después, se vuelve a generar.</p>
      </div>
      <AvisoEjemplo />

      <Stepper value={paso} onValueChange={(p) => { if (p <= maxPaso) setPaso(p) }} indicators={{ completed: <CheckIcon className="size-4" aria-hidden="true" /> }} className="flex flex-col gap-6">
        <StepperNav className="-mx-4 border-y px-4 py-3 lg:-mx-6 lg:px-6">
          {PASOS.map((p, i) => (
            <StepperItem key={p.titulo} step={i + 1} disabled={i + 1 > maxPaso} className="relative flex flex-1 items-center">
              <StepperTrigger className="flex items-center gap-2.5 text-left" aria-label={`Paso ${i + 1}: ${p.titulo}`}>
                <StepperIndicator className="size-7 text-xs font-medium tabular-nums">{i + 1}</StepperIndicator>
                <StepperTitle className="hidden text-sm font-medium whitespace-nowrap xl:block">{p.corto}</StepperTitle>
              </StepperTrigger>
              {i < PASOS.length - 1 && <StepperSeparator className="mx-3 h-px flex-1 bg-border" />}
            </StepperItem>
          ))}
        </StepperNav>

        <p className="text-sm text-muted-foreground xl:hidden" aria-live="polite">Paso {paso} de {PASOS.length} · <strong className="font-medium text-foreground">{PASOS[paso - 1]!.titulo}</strong></p>

        <StepperPanel className="max-w-4xl">
          <StepperContent value={1} className="flex flex-col gap-6">
            <header><h2 className="text-lg font-semibold">¿Qué mes vas a conciliar?</h2><p className="text-sm text-muted-foreground">Normalmente es el mes que acaba de terminar. Si el mes sigue en curso, se concilia hasta hoy.</p></header>
            <Field className="max-w-xs">
              <FieldLabel htmlFor="mes-conciliacion">Mes</FieldLabel>
              <Select value={String(mes)} onValueChange={(v) => { setMes(Number(v)); setPagosListos(false); setDejarFuera(false); setCorregidas([]) }}>
                <SelectTrigger id="mes-conciliacion"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={String(MES_NUEVO)}>Noviembre 2026 (hasta hoy, {dia2(MES_NUEVO, HOY_EJEMPLO.dia)})</SelectItem>
                  {Array.from({ length: ULTIMO_MES_CERRADO }, (_, i) => ULTIMO_MES_CERRADO - i).map((m) => <SelectItem key={m} value={String(m)}>{periodoDe(m)} (ya conciliado)</SelectItem>)}
                </SelectContent>
              </Select>
              <FieldDescription>Del {dia2(mes, 1)} al {dia2(mes, hastaDia)}.</FieldDescription>
            </Field>
            {regenera && <p role="note" className="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm"><AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />Ya existe una conciliación de {periodoDe(mes)}. Al generar esta, la anterior queda como «reemplazada»; no se borra.</p>}
            {parcial && <p role="note" className="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm"><AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />El mes no ha terminado: esta sería una conciliación parcial. Conviene hacer el cierre del mes después del 30/11.</p>}
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1 text-sm font-medium">Cuentas a conciliar</legend>
              {CUENTAS.map((c) => (
                <label key={c.id} className="flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm">
                  <Checkbox checked={seleccion.includes(c.id)} onCheckedChange={(v) => setSeleccion((s) => v === true ? [...s, c.id] : s.filter((x) => x !== c.id))} />
                  <span className="font-medium">{c.banco}</span><span className="tabular-nums text-muted-foreground">{c.cuenta}</span>
                </label>
              ))}
            </fieldset>
            <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2Icon className="size-4" aria-hidden="true" />{mes === 1 ? "Es el primer mes del año: parte de los saldos con que empezó." : `Empieza el ${dia2(mes, 1)}, justo después de la conciliación de ${periodoDe(mes - 1)}. No hay huecos.`}</p>
          </StepperContent>

          <StepperContent value={2} className="flex flex-col gap-4">
            <header><h2 className="text-lg font-semibold">¿Con cuánto empezamos?</h2><p className="text-sm text-muted-foreground">El saldo inicial de cada cuenta es el saldo final de la conciliación anterior. Si no coincide, hay que revisar el mes anterior antes de seguir.</p></header>
            <div className="overflow-hidden rounded-xl border bg-card"><Table>
              <TableHeader><TableRow><TableHead>Cuenta</TableHead><TableHead className="text-right">Saldo final de {mes === 1 ? "diciembre 2025" : periodoDe(mes - 1)}</TableHead><TableHead className="text-right">Saldo inicial de esta conciliación</TableHead><TableHead>Revisión</TableHead></TableRow></TableHeader>
              <TableBody>{libro.map((l) => (
                <TableRow key={l.cuenta.id}><TableCell>{l.cuenta.banco} · {l.cuenta.cuenta}</TableCell><TableCell className="text-right tabular-nums">{moneda(l.inicial)}</TableCell><TableCell className="text-right tabular-nums">{moneda(l.inicial)}</TableCell><TableCell><Badge variant="outline" className="gap-1 text-success"><CheckIcon aria-hidden="true" />Coincide</Badge></TableCell></TableRow>
              ))}</TableBody>
            </Table></div>
          </StepperContent>

          <StepperContent value={3} className="flex flex-col gap-4">
            <header><h2 className="text-lg font-semibold">Pagos pendientes de verificar</h2><p className="text-sm text-muted-foreground">Solo cuentan los pagos verificados. Un pago sin verificar no aparece como ingreso hasta que alguien lo verifique.</p></header>
            {!parcial ? <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2Icon className="size-4" aria-hidden="true" />No hay pagos pendientes de verificar en {periodoDe(mes)}.</p> : pagosListos ? <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2Icon className="size-4" aria-hidden="true" />Los {PAGOS_POR_VERIFICAR.length} pagos quedaron verificados y se contarán como ingreso.</p> : (
              <>
                <div className="overflow-hidden rounded-xl border bg-card"><Table>
                  <TableHeader><TableRow><TableHead>Recibo</TableHead><TableHead>Fecha</TableHead><TableHead>Abonado</TableHead><TableHead>Método</TableHead><TableHead className="text-right">Monto</TableHead></TableRow></TableHeader>
                  <TableBody>{PAGOS_POR_VERIFICAR.map((p) => <TableRow key={p.recibo}><TableCell className="tabular-nums">{p.recibo}</TableCell><TableCell className="tabular-nums">{p.fecha}</TableCell><TableCell>{p.abonado}</TableCell><TableCell>{p.metodo}</TableCell><TableCell className="text-right tabular-nums">{moneda(p.monto)}</TableCell></TableRow>)}</TableBody>
                </Table></div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild variant="outline"><Link to="/cobros/verificar" target="_blank">Ir a verificar pagos <ExternalLinkIcon /></Link></Button>
                  <Button variant="outline" onClick={() => setPagosListos(true)}>Ya los verifiqué (ejemplo)</Button>
                </div>
                <label className="flex items-start gap-3 text-sm"><Checkbox checked={dejarFuera} onCheckedChange={(v) => setDejarFuera(v === true)} className="mt-0.5" />Prefiero dejarlos fuera. Entiendo que no suman en esta conciliación y que entrarán en la que corresponda cuando se verifiquen.</label>
              </>
            )}
          </StepperContent>

          <StepperContent value={4} className="flex flex-col gap-4">
            <header><h2 className="text-lg font-semibold">Movimientos del periodo</h2><p className="text-sm text-muted-foreground">El sistema revisa el libro y te muestra lo que no se puede conciliar. Lo anulado y rechazado queda fuera solo.</p></header>
            <div className="overflow-hidden rounded-xl border bg-card"><Table>
              <TableHeader><TableRow><TableHead>Cuenta</TableHead><TableHead className="text-right">Movimientos</TableHead><TableHead className="text-right">Ingresos</TableHead><TableHead className="text-right">Egresos</TableHead></TableRow></TableHeader>
              <TableBody>{libro.map((l) => <TableRow key={l.cuenta.id}><TableCell>{l.cuenta.banco} · {l.cuenta.cuenta}</TableCell><TableCell className="text-right tabular-nums">{l.movimientos}</TableCell><TableCell className="text-right tabular-nums">{moneda(l.ingresos)}</TableCell><TableCell className="text-right tabular-nums">{moneda(l.egresos)}</TableCell></TableRow>)}</TableBody>
            </Table></div>
            {parcial ? (
              <ul className="divide-y border-y">
                {ALERTAS_MOVIMIENTOS.map((a) => {
                  const ok = !a.bloquea || corregidas.includes(a.id)
                  return (
                    <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                      {ok ? <CheckCircle2Icon className="size-4 shrink-0 text-success" aria-hidden="true" /> : <AlertTriangleIcon className="size-4 shrink-0 text-destructive" aria-hidden="true" />}
                      <div className="min-w-0 flex-1 text-sm"><p className="font-medium">{a.concepto} · {moneda(a.monto)}</p><p className="text-muted-foreground">{a.fecha} · {a.cuenta} · {a.problema}</p></div>
                      {a.bloquea && !ok && <div className="flex gap-2"><Button asChild size="sm" variant="outline"><Link to="/finanzas/movimientos" target="_blank">Corregir <ExternalLinkIcon /></Link></Button><Button size="sm" variant="outline" onClick={() => setCorregidas((c) => [...c, a.id])}>Ya lo corregí (ejemplo)</Button></div>}
                      {ok && <Badge variant="outline">{a.bloquea ? "Corregido" : "Se excluye"}</Badge>}
                    </li>
                  )
                })}
              </ul>
            ) : <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2Icon className="size-4" aria-hidden="true" />No hay movimientos por corregir.</p>}
          </StepperContent>

          <StepperContent value={5} className="flex flex-col gap-4">
            <PasoVerificarBanco periodo={parcial ? "Noviembre 2026" : periodoDe(mes)} cuentas={cuentas.filter((c) => c.banco !== "Efectivo").map((c) => `${c.banco} (•••• ${c.cuenta.slice(-4)})`)} />
          </StepperContent>

          <StepperContent value={6} className="flex flex-col gap-4">
            <header><h2 className="text-lg font-semibold">¿Cuánto hay de verdad?</h2><p className="text-sm text-muted-foreground">Escribe el saldo que dice el extracto del banco o el conteo de la caja a la fecha del cierre. El sistema calcula la diferencia con el libro.</p></header>
            <div className="overflow-hidden rounded-xl border bg-card"><Table>
              <TableHeader><TableRow><TableHead>Cuenta</TableHead><TableHead className="text-right">Saldo según el libro</TableHead><TableHead className="w-48 text-right">Saldo real</TableHead><TableHead className="text-right">Diferencia</TableHead></TableRow></TableHeader>
              <TableBody>{libro.map((l) => {
                const dif = real(l.cuenta.id, l.final) - l.final
                return (
                  <TableRow key={l.cuenta.id}>
                    <TableCell>{l.cuenta.banco} · {l.cuenta.cuenta}</TableCell>
                    <TableCell className="text-right tabular-nums">{moneda(l.final)}</TableCell>
                    <TableCell><Input aria-label={`Saldo real de ${l.cuenta.banco} ${l.cuenta.cuenta}`} inputMode="decimal" className="text-right tabular-nums" value={saldoReal[l.cuenta.id] ?? l.final.toFixed(2)} onChange={(e) => setSaldoReal((s) => ({ ...s, [l.cuenta.id]: e.target.value }))} /></TableCell>
                    <TableCell className={`text-right font-medium tabular-nums ${Math.abs(dif) > 0.004 ? "text-destructive" : "text-success"}`}>{Math.abs(dif) > 0.004 ? moneda(dif) : "Cuadra"}</TableCell>
                  </TableRow>
                )
              })}</TableBody>
            </Table></div>
            {Math.abs(diferencia) > 0.004 && <p role="note" className="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm"><AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />Hay una diferencia de {moneda(diferencia)}. Puedes continuar, pero conviene buscar el motivo: un cobro sin registrar, una comisión, un error de digitación.</p>}
          </StepperContent>

          <StepperContent value={7} className="flex flex-col gap-6">
            <header><h2 className="text-lg font-semibold">Revisa antes de conciliar</h2><p className="text-sm text-muted-foreground">Esto es lo que quedará guardado como la conciliación de {parcial ? "noviembre (parcial)" : periodoDe(mes)}.</p></header>
            <dl className="grid divide-y border-y sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              {[{ t: "Debe (con saldos iniciales)", v: moneda(totalDebe) }, { t: "Haber", v: moneda(totalHaber) }, { t: "Saldo final", v: moneda(totalDebe - totalHaber) }, { t: "Diferencia con el saldo real", v: Math.abs(diferencia) > 0.004 ? moneda(diferencia) : "Cuadra" }].map((x) => (
                <div key={x.t} className="flex flex-col gap-1 py-3 sm:px-4 sm:first:pl-0"><dt className="text-xs text-muted-foreground">{x.t}</dt><dd className="text-xl font-semibold tabular-nums">{x.v}</dd></div>
              ))}
            </dl>
            <section aria-labelledby="efectos" className="flex flex-col gap-2">
              <h3 id="efectos" className="text-sm font-semibold">Qué pasará al conciliar</h3>
              <ul className="divide-y border-y text-sm">
                {[
                  ["Cuentas", `El saldo final de cada cuenta pasa a ser el saldo inicial de ${parcial ? "la siguiente conciliación (desde el 23/11)" : periodoDe(Math.min(mes + 1, 12))}.`],
                  ["Cobros", dejarFuera ? `Los ${PAGOS_POR_VERIFICAR.length} pagos sin verificar no suman ahora; entrarán cuando se verifiquen. Los cargos y la mora no cambian.` : "Solo cuentan los pagos verificados. Los cargos emitidos y la mora de los abonados no cambian."],
                  ["Conciliaciones", regenera ? `La conciliación anterior de ${periodoDe(mes)} queda «reemplazada» y esta pasa a ser la vigente.` : "Queda como la conciliación vigente del periodo. No se borra ni se anula: si algo cambia, se vuelve a generar."],
                  ["Libro", "Los movimientos y pagos del periodo no se modifican. Si después se anula uno, esta conciliación se marcará «desactualizada» hasta volver a generarla."],
                ].map(([t, d]) => <li key={t} className="grid gap-1 py-2.5 sm:grid-cols-[8rem_minmax(0,1fr)]"><strong className="font-medium">{t}</strong><span className="text-muted-foreground">{d}</span></li>)}
              </ul>
            </section>
          </StepperContent>
        </StepperPanel>

        <div className="flex max-w-4xl flex-col gap-2 border-t pt-4">
          {bloqueo && <p role="status" className="text-sm text-destructive">{bloqueo}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <Button variant="outline" disabled={paso === 1} onClick={() => setPaso((p) => p - 1)}><ArrowLeftIcon /> Atrás</Button>
              <Button variant="ghost" asChild><Link to="/finanzas/conciliacion">Cancelar</Link></Button>
            </div>
            {paso < PASOS.length
              ? <Button disabled={Boolean(bloqueo)} onClick={() => ir(paso + 1)}>Siguiente <ArrowRightIcon /></Button>
              : <Button disabled={guardando} onClick={() => { setGuardando(true); avisarExito(`Conciliación de ${parcial ? "noviembre" : nombreMes(mes).toLowerCase()} generada (ejemplo)`); navigate("/finanzas/conciliacion") }}><CheckIcon /> {guardando ? "Conciliando…" : `Conciliar ${parcial ? "noviembre" : nombreMes(mes).toLowerCase()}`}</Button>}
          </div>
        </div>
      </Stepper>
    </div>
  )
}
