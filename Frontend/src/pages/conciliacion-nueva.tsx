import * as React from "react"
import { AlertTriangleIcon, ArrowLeftIcon, ArrowRightIcon, CheckCircle2Icon, CheckIcon, ExternalLinkIcon, RefreshCwIcon } from "lucide-react"
import { Link, useNavigate, useSearchParams } from "react-router"

import { useAuth } from "@/components/auth-provider"
import { EstadoModulo } from "@/components/modulo-estado"
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@/components/reui/stepper"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useGenerarConciliacion } from "@/hooks/use-conciliaciones"
import { useCuentas } from "@/hooks/use-finanzas"
import { useModuloJunta } from "@/hooks/use-modulo"
import { ApiError } from "@/lib/api"
import { avisarExito } from "@/lib/avisar"
import { fechaCorta } from "@/lib/catalogos"
import { cuentaTexto, diaAnterior, dineroConciliacion as dinero, diferenciaDinero, explicarMotivoPeriodo, hoyHonduras, textoSaldoReal } from "@/lib/conciliaciones"
import { movimientosRespuestaSchema } from "@/lib/modulos/contratos"
import { aCentavos, centavosATexto, lempiras, sumarDinero } from "@/lib/modulos/dinero"
import { bigIntTextoSchema, previaConciliacionRespuestaSchema, type PreviaCuenta } from "@/lib/modulos/contratos-conciliaciones"

const PASOS = [
  { titulo: "Qué conciliar", corto: "Qué conciliar" },
  { titulo: "Saldos iniciales", corto: "Con qué empezamos" },
  { titulo: "Pagos por verificar", corto: "Pagos pendientes" },
  { titulo: "Movimientos del periodo", corto: "Revisar el libro" },
  { titulo: "Saldo real", corto: "Contra el banco o la caja" },
  { titulo: "Revisar y conciliar", corto: "Confirmar" },
] as const

const PROBLEMAS = {
  pago_pendiente: "Pago pendiente de verificar",
  pago_rechazado: "Pago rechazado: queda fuera",
  movimiento_anulado: "Movimiento anulado: queda fuera",
  cuenta_inactiva_con_saldo: "Cuenta inactiva con saldo",
} as const

const primeroDelMes = (fecha: string) => `${fecha.slice(0, 8)}01`
const nombreCuenta = (c: { banco: string | null; alias: string | null; numeroCuenta: string | null; tipo: string }) =>
  c.tipo === "caja" ? `Caja${c.alias ? ` · ${c.alias}` : ""}` : `${c.banco ?? "Banco"} · ${c.alias ?? c.numeroCuenta ?? ""}`
const cuadra = (valor: string) => aCentavos(valor) === 0n

/**
 * Asistente «Nueva conciliación». Cada paso lee la previa del servidor (fn_conciliacion_previa y fn_conciliacion_problemas):
 * el origen es una cuenta (también la caja, con arqueo) o todas las cuentas de un banco; los pagos pendientes del origen y
 * periodo bloquean; la generación envía Idempotency-Key y, si existe una vigente, reemplazaId explícito.
 */
export default function ConciliacionNuevaPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const hoy = hoyHonduras()
  const reemplazaPedido = bigIntTextoSchema.safeParse(params.get("reemplaza") ?? "").data ?? null
  const [tipo, setTipo] = React.useState<"cuenta" | "banco">(params.get("banco") ? "banco" : "cuenta")
  const [cuentaId, setCuentaId] = React.useState(params.get("cuentaId") ?? "")
  const [banco, setBanco] = React.useState(params.get("banco") ?? "")
  const [desde, setDesde] = React.useState(params.get("desde") ?? primeroDelMes(hoy))
  const [hasta, setHasta] = React.useState(params.get("hasta") ?? hoy)
  const [paso, setPaso] = React.useState(1)
  const [maxPaso, setMaxPaso] = React.useState(1)
  const [saldoReal, setSaldoReal] = React.useState<Record<number, string>>({})
  const [notas, setNotas] = React.useState<Record<number, string>>({})
  const [reemplazar, setReemplazar] = React.useState<string | null>(reemplazaPedido)
  const [guardando, setGuardando] = React.useState(false)
  const [errorGenerar, setErrorGenerar] = React.useState<string | null>(null)
  const { generar } = useGenerarConciliacion()

  const cuentas = useCuentas("activo")
  const lista = cuentas.data ?? []
  const bancos = [...new Set(lista.filter((c) => c.tipo !== "caja" && c.banco).map((c) => c.banco!))].sort()
  const origenListo = tipo === "cuenta" ? cuentaId !== "" : banco !== ""
  const fechasValidas = /^\d{4}-\d{2}-\d{2}$/.test(desde) && /^\d{4}-\d{2}-\d{2}$/.test(hasta) && desde <= hasta && hasta <= hoy
  // Sin origen o con fechas inválidas no se consulta: un permiso inexistente deja la ruta en null.
  const previa = useModuloJunta({
    permiso: origenListo && fechasValidas ? "finanzas.ver" : "conciliaciones.sin_origen",
    sub: "/conciliaciones/previa",
    consulta: { tipoOrigen: tipo, cuentaId: tipo === "cuenta" ? cuentaId : undefined, banco: tipo === "banco" ? banco : undefined, desde, hasta },
    schema: previaConciliacionRespuestaSchema,
  })
  const p = origenListo && fechasValidas ? previa.data : null
  const activas = p?.cuentas.filter((c) => c.activa) ?? []
  const esCaja = (c: PreviaCuenta) => lista.find((x) => x.cuentaId === c.cuentaId)?.tipo === "caja"
  const reemplazable = activas.map((c) => c.reemplazableId).find((id) => id !== null) ?? null
  const bloqueantes = p?.problemas.filter((x) => x.bloquea) ?? []
  const informativos = p?.problemas.filter((x) => !x.bloquea) ?? []
  // Primer cierre de una cuenta con movimientos anteriores a «desde»: se busca su primer movimiento para indicar desde cuándo empezar.
  const cuentaConPrevios = activas.find((c) => c.motivo === "movimientos_previos")
  const consultaPrevios = { cuentaId: cuentaConPrevios?.cuentaId, estado: "registrado", hasta: diaAnterior(desde), limit: 1 }
  const totalPrevios = useModuloJunta({ permiso: cuentaConPrevios ? "finanzas.ver" : "conciliaciones.sin_previos", sub: "/movimientos", consulta: consultaPrevios, schema: movimientosRespuestaSchema })
  const primerMov = useModuloJunta({
    permiso: cuentaConPrevios && totalPrevios.data && totalPrevios.data.total > 0 ? "finanzas.ver" : "conciliaciones.sin_previos",
    sub: "/movimientos", consulta: { ...consultaPrevios, offset: Math.max(0, (totalPrevios.data?.total ?? 1) - 1) }, schema: movimientosRespuestaSchema,
  })
  const primerMovimiento = cuentaConPrevios ? primerMov.data?.items[0]?.fecha ?? null : null
  const motivoPeriodo = p && !p.periodo.valido ? p.periodo.motivo ?? activas.find((c) => c.motivo)?.motivo ?? null : null
  const textoPeriodo = explicarMotivoPeriodo(motivoPeriodo, { desde, hasta, primerMovimiento, siguienteDesde: activas[0]?.siguienteDesde }, fechaCorta)
  // Fecha sugerida para empezar: el primer movimiento (primer cierre) o el día siguiente a la última conciliación.
  const inicioSugerido = primerMovimiento ?? activas[0]?.siguienteDesde ?? null
  const realDe = (c: PreviaCuenta) => textoSaldoReal(saldoReal[c.cuentaId] ?? "")

  const cambiarOrigen = () => { setPaso(1); setMaxPaso(1); setSaldoReal({}); setNotas({}); setErrorGenerar(null); if (!reemplazaPedido) setReemplazar(null) }

  /** Qué falta para avanzar desde cada paso (texto vacío = se puede avanzar). */
  const bloqueo = [
    !origenListo ? "Elige la cuenta, la caja o el banco." : !fechasValidas ? "Revisa las fechas: «desde» no puede ser posterior a «hasta» ni a hoy." : !p ? "Cargando la revisión del periodo…" : !p.periodo.valido ? "Ajusta las fechas como se indica arriba para continuar." : activas.length === 0 ? "El origen no tiene cuentas activas." : "",
    activas.some((c) => c.arrastreOk === false) ? "El saldo inicial no coincide con el cierre anterior. Revisa la conciliación anterior antes de seguir." : "",
    (p?.pagosPorVerificar.length ?? 0) > 0 ? "Verifica los pagos pendientes y vuelve a revisar." : "",
    bloqueantes.length > 0 ? "Hay movimientos que bloquean la conciliación." : "",
    activas.some((c) => realDe(c) === null) ? "Escribe el saldo real de cada cuenta (o el efectivo contado de la caja)." : "",
    reemplazable && reemplazar !== reemplazable ? "Confirma que esta conciliación reemplaza a la vigente." : "",
  ][paso - 1]!

  const ir = (siguiente: number) => { setPaso(siguiente); setMaxPaso((m) => Math.max(m, siguiente)) }
  const suma = (f: (c: PreviaCuenta) => string | null) => centavosATexto(sumarDinero(activas.map(f).filter((v): v is string => v !== null)))
  const diferenciaTotal = activas.every((c) => realDe(c) !== null) ? centavosATexto(sumarDinero(activas.map((c) => diferenciaDinero(realDe(c)!, c.saldoFinal)))) : null

  async function conciliar() {
    if (!p) return
    setGuardando(true); setErrorGenerar(null)
    try {
      const resultado = await generar({
        desde, hasta,
        origen: tipo === "cuenta" ? { tipo: "cuenta", cuentaId: Number(cuentaId) } : { tipo: "banco", banco },
        saldosReales: activas.map((c) => ({ cuentaId: c.cuentaId, saldoReal: realDe(c)!, nota: notas[c.cuentaId]?.trim() || null })),
        reemplazaId: reemplazar,
      })
      avisarExito("Conciliación generada")
      navigate(`/finanzas/conciliacion/${resultado.conciliacionId}`)
    } catch (error) {
      const e = error instanceof ApiError ? error : null
      const detalles = (e?.details ?? {}) as { vigenteId?: string }
      if (e?.code === "CONCILIACION_REQUIERE_REEMPLAZO") {
        setErrorGenerar(`Mientras revisabas, se generó una conciliación vigente${detalles.vigenteId ? ` (n.º ${detalles.vigenteId})` : ""} para este origen y fecha. Revísala y confirma si quieres reemplazarla.`)
        setReemplazar(null); previa.reload()
      } else if (e?.code === "CONCILIACION_REEMPLAZO_INVALIDO") {
        setErrorGenerar("La conciliación que ibas a reemplazar ya no es la vigente (otra persona la reemplazó). Revisa el historial antes de volver a generar.")
        setReemplazar(null); previa.reload()
      } else if (e?.code === "CONCILIACION_PAGOS_PENDIENTES") {
        setErrorGenerar("Aparecieron pagos pendientes de verificar en el periodo. Verifícalos y vuelve a revisar.")
        previa.reload(); setPaso(3)
      } else if (!e || e.status === 0 || e.status >= 500) {
        setErrorGenerar("No sabemos si la conciliación se guardó. Pulsa «Conciliar» otra vez: se reintenta la misma solicitud sin duplicarla.")
      } else {
        setErrorGenerar(e.message)
      }
    } finally {
      setGuardando(false)
    }
  }

  if (!auth.can("finanzas.editar") || auth.session?.user.superadmin) {
    return <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6"><p role="alert" className="text-sm">{auth.session?.user.superadmin ? "El superadministrador no genera conciliaciones: las genera la junta." : "No tienes permiso para generar conciliaciones."} <Link className="underline" to="/finanzas/conciliacion">Volver al historial</Link></p></div>
  }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <Button asChild variant="ghost" size="sm" className="w-fit -ml-2"><Link to="/finanzas/conciliacion"><ArrowLeftIcon /> Historial de conciliaciones</Link></Button>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Nueva conciliación</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Un paso a la vez. Al final queda una fotografía del periodo que no se puede borrar; si algo cambia después, se vuelve a generar.</p>
      </div>

      <Stepper value={paso} onValueChange={(n) => { if (n <= maxPaso) setPaso(n) }} indicators={{ completed: <CheckIcon className="size-4" aria-hidden="true" /> }} className="flex flex-col gap-6">
        <StepperNav className="-mx-4 border-y px-4 py-3 lg:-mx-6 lg:px-6">
          {PASOS.map((s, i) => (
            <StepperItem key={s.titulo} step={i + 1} disabled={i + 1 > maxPaso} className="relative flex flex-1 items-center">
              <StepperTrigger className="flex items-center gap-2.5 text-left" aria-label={`Paso ${i + 1}: ${s.titulo}`}>
                <StepperIndicator className="size-7 text-xs font-medium tabular-nums">{i + 1}</StepperIndicator>
                <StepperTitle className="hidden text-sm font-medium whitespace-nowrap xl:block">{s.corto}</StepperTitle>
              </StepperTrigger>
              {i < PASOS.length - 1 && <StepperSeparator className="mx-3 h-px flex-1 bg-border" />}
            </StepperItem>
          ))}
        </StepperNav>

        <p className="text-sm text-muted-foreground xl:hidden" aria-live="polite">Paso {paso} de {PASOS.length} · <strong className="font-medium text-foreground">{PASOS[paso - 1]!.titulo}</strong></p>

        <StepperPanel className="max-w-4xl">
          <StepperContent value={1} className="flex flex-col gap-6">
            <header><h2 className="text-lg font-semibold">¿Qué vas a conciliar?</h2><p className="text-sm text-muted-foreground">Una cuenta (también la caja, con el conteo del efectivo) o todas las cuentas de un banco. Si el mes sigue en curso, se concilia hasta hoy.</p></header>
            <EstadoModulo origen={cuentas.origen} error={cuentas.error} nombre="las cuentas" onReintentar={cuentas.reload}>
              <RadioGroup value={tipo} onValueChange={(v) => { setTipo(v as "cuenta" | "banco"); cambiarOrigen() }} className="flex flex-wrap gap-4" aria-label="Tipo de origen">
                <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="cuenta" />Una cuenta o la caja</label>
                <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="banco" disabled={bancos.length === 0} />Todas las cuentas de un banco</label>
              </RadioGroup>
              {tipo === "cuenta"
                ? <Field className="max-w-sm"><FieldLabel htmlFor="cuenta-origen">Cuenta</FieldLabel><Select value={cuentaId} onValueChange={(v) => { setCuentaId(v); cambiarOrigen() }}><SelectTrigger id="cuenta-origen"><SelectValue placeholder="Elige una cuenta" /></SelectTrigger><SelectContent>{lista.map((c) => <SelectItem key={c.cuentaId} value={String(c.cuentaId)}>{nombreCuenta(c)}</SelectItem>)}</SelectContent></Select></Field>
                : <Field className="max-w-sm"><FieldLabel htmlFor="banco-origen">Banco</FieldLabel><Select value={banco} onValueChange={(v) => { setBanco(v); cambiarOrigen() }}><SelectTrigger id="banco-origen"><SelectValue placeholder="Elige un banco" /></SelectTrigger><SelectContent>{bancos.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent></Select><FieldDescription>Incluye todas las cuentas activas de ese banco; la caja nunca entra aquí.</FieldDescription></Field>}
            </EstadoModulo>
            <div className="flex flex-wrap gap-3">
              <Field className="w-44"><FieldLabel htmlFor="conc-n-desde">Desde</FieldLabel><Input id="conc-n-desde" type="date" max={hoy} value={desde} onChange={(e) => { setDesde(e.target.value); cambiarOrigen() }} /></Field>
              <Field className="w-44"><FieldLabel htmlFor="conc-n-hasta">Hasta</FieldLabel><Input id="conc-n-hasta" type="date" max={hoy} value={hasta} onChange={(e) => { setHasta(e.target.value); cambiarOrigen() }} /></Field>
            </div>
            {origenListo && fechasValidas && <EstadoModulo origen={previa.origen} error={previa.error} nombre="la revisión del periodo" onReintentar={previa.reload}>
              {p && (p.periodo.valido
                ? <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2Icon className="size-4" aria-hidden="true" />El periodo del {fechaCorta(desde)} al {fechaCorta(hasta)} continúa la última conciliación sin huecos.</p>
                : <div role="note" className="flex flex-col gap-2 rounded-lg border px-3 py-2 text-sm">
                  <p className="flex items-start gap-2"><AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />{textoPeriodo}</p>
                  {inicioSugerido && inicioSugerido !== desde && <Button size="sm" variant="outline" className="w-fit" onClick={() => { setDesde(inicioSugerido); cambiarOrigen() }}>Empezar el {fechaCorta(inicioSugerido)}</Button>}
                </div>)}
              {reemplazable && <p role="note" className="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm"><AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />Ya existe una conciliación vigente (n.º {reemplazable}) que empieza el {fechaCorta(desde)}. Si continúas, al final tendrás que confirmar que la reemplazas; la anterior no se borra.</p>}
              {hasta === hoy && <p role="note" className="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm"><AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />Concilias hasta hoy: si el mes no ha terminado, será una conciliación parcial. El cierre del mes se hace cuando termine.</p>}
            </EstadoModulo>}
          </StepperContent>

          <StepperContent value={2} className="flex flex-col gap-4">
            <header><h2 className="text-lg font-semibold">¿Con cuánto empezamos?</h2><p className="text-sm text-muted-foreground">El saldo inicial de cada cuenta es el saldo final de su conciliación anterior. Si no coincide, hay que revisar la anterior antes de seguir.</p></header>
            <div className="overflow-hidden rounded-xl border bg-card"><Table>
              <TableHeader><TableRow><TableHead>Cuenta</TableHead><TableHead>Conciliación anterior</TableHead><TableHead className="text-right">Saldo inicial</TableHead><TableHead>Revisión</TableHead></TableRow></TableHeader>
              <TableBody>{activas.map((c) => (
                <TableRow key={c.cuentaId}>
                  <TableCell>{cuentaTexto(c)}</TableCell>
                  <TableCell>{c.ultimaConciliacion ? `Hasta el ${fechaCorta(c.ultimaConciliacion.hasta)}` : "Primera conciliación"}</TableCell>
                  <TableCell className="text-right tabular-nums">{dinero(c.saldoInicial)}</TableCell>
                  <TableCell>{c.arrastreOk === false ? <Badge variant="destructive">No coincide</Badge> : <Badge variant="outline" className="gap-1 text-success"><CheckIcon aria-hidden="true" />{c.primera ? "Saldo de apertura" : "Coincide"}</Badge>}</TableCell>
                </TableRow>
              ))}</TableBody>
            </Table></div>
            {p?.cuentas.some((c) => !c.activa) && <p role="note" className="text-sm text-muted-foreground">Hay cuentas inactivas de este banco con saldo: no entran en la conciliación, pero conviene revisarlas.</p>}
          </StepperContent>

          <StepperContent value={3} className="flex flex-col gap-4">
            <header><h2 className="text-lg font-semibold">Pagos pendientes de verificar</h2><p className="text-sm text-muted-foreground">No se puede conciliar mientras haya pagos sin verificar en estas cuentas y fechas: primero se verifican o se rechazan.</p></header>
            {(p?.pagosPorVerificar.length ?? 0) === 0
              ? <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2Icon className="size-4" aria-hidden="true" />No hay pagos pendientes de verificar en el periodo.</p>
              : <>
                <div className="overflow-hidden rounded-xl border bg-card"><Table>
                  <TableHeader><TableRow><TableHead>Recibo</TableHead><TableHead>Fecha</TableHead><TableHead>Abonado</TableHead><TableHead>Método</TableHead><TableHead className="text-right">Monto</TableHead></TableRow></TableHeader>
                  <TableBody>{p!.pagosPorVerificar.map((x) => <TableRow key={x.pagoId}><TableCell className="tabular-nums">{x.numeroRecibo}</TableCell><TableCell className="tabular-nums">{fechaCorta(x.fecha)}</TableCell><TableCell>{x.abonado}</TableCell><TableCell>{x.metodo}</TableCell><TableCell className="text-right tabular-nums">{lempiras(x.monto)}</TableCell></TableRow>)}</TableBody>
                </Table></div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild variant="outline"><Link to="/cobros/verificar" target="_blank">Ir a verificar pagos <ExternalLinkIcon /></Link></Button>
                  <Button variant="outline" disabled={previa.actualizando} onClick={previa.reload}><RefreshCwIcon /> {previa.actualizando ? "Revisando…" : "Ya los verifiqué, revisar de nuevo"}</Button>
                </div>
              </>}
          </StepperContent>

          <StepperContent value={4} className="flex flex-col gap-4">
            <header><h2 className="text-lg font-semibold">Movimientos del periodo</h2><p className="text-sm text-muted-foreground">El sistema revisa el libro. Lo anulado y rechazado queda fuera solo; lo que bloquea hay que resolverlo antes de conciliar.</p></header>
            <div className="overflow-hidden rounded-xl border bg-card"><Table>
              <TableHeader><TableRow><TableHead>Cuenta</TableHead><TableHead className="text-right">Movimientos</TableHead><TableHead className="text-right">Ingresos</TableHead><TableHead className="text-right">Egresos</TableHead></TableRow></TableHeader>
              <TableBody>{activas.map((c) => <TableRow key={c.cuentaId}><TableCell>{cuentaTexto(c)}</TableCell><TableCell className="text-right tabular-nums">{c.movimientos ?? "—"}</TableCell><TableCell className="text-right tabular-nums">{dinero(c.ingresos)}</TableCell><TableCell className="text-right tabular-nums">{dinero(c.egresos)}</TableCell></TableRow>)}</TableBody>
            </Table></div>
            {bloqueantes.length + informativos.length === 0
              ? <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2Icon className="size-4" aria-hidden="true" />No hay movimientos por revisar.</p>
              : <ul className="divide-y border-y">{[...bloqueantes, ...informativos].map((x, i) => (
                <li key={`${x.problema}-${x.movimientoId ?? x.pagoId ?? x.cuentaId}-${i}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  {x.bloquea ? <AlertTriangleIcon className="size-4 shrink-0 text-destructive" aria-hidden="true" /> : <CheckCircle2Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                  <div className="min-w-0 flex-1 text-sm"><p className="font-medium">{x.concepto} · {lempiras(x.monto)}</p><p className="text-muted-foreground">{x.fecha ? `${fechaCorta(x.fecha)} · ` : ""}{x.cuenta} · {PROBLEMAS[x.problema]}</p></div>
                  <Badge variant={x.bloquea ? "destructive" : "outline"}>{x.bloquea ? "Bloquea" : "Aviso"}</Badge>
                </li>
              ))}</ul>}
            {bloqueantes.length > 0 && <Button variant="outline" className="w-fit" disabled={previa.actualizando} onClick={previa.reload}><RefreshCwIcon /> Revisar de nuevo</Button>}
          </StepperContent>

          <StepperContent value={5} className="flex flex-col gap-4">
            <header><h2 className="text-lg font-semibold">¿Cuánto hay de verdad?</h2><p className="text-sm text-muted-foreground">Escribe el saldo del extracto del banco o, en la caja, el efectivo contado (arqueo) al {fechaCorta(hasta)}. El sistema calcula la diferencia con el libro.</p></header>
            <div className="overflow-hidden rounded-xl border bg-card"><Table>
              <TableHeader><TableRow><TableHead>Cuenta</TableHead><TableHead className="text-right">Saldo según el libro</TableHead><TableHead className="w-48 text-right">Saldo real</TableHead><TableHead className="text-right">Diferencia</TableHead><TableHead className="w-56">Nota (opcional)</TableHead></TableRow></TableHeader>
              <TableBody>{activas.map((c) => {
                const real = realDe(c)
                const dif = real === null ? null : diferenciaDinero(real, c.saldoFinal)
                const etiqueta = esCaja(c) ? `Efectivo contado (arqueo) de ${c.cuenta}` : `Saldo real de ${cuentaTexto(c)}`
                return (
                  <TableRow key={c.cuentaId}>
                    <TableCell>{cuentaTexto(c)}{esCaja(c) && <span className="block text-xs text-muted-foreground">Arqueo de efectivo</span>}</TableCell>
                    <TableCell className="text-right tabular-nums">{lempiras(c.saldoFinal)}</TableCell>
                    <TableCell><Input aria-label={etiqueta} inputMode="decimal" className="text-right tabular-nums" placeholder="0.00" value={saldoReal[c.cuentaId] ?? ""} onChange={(e) => setSaldoReal((s) => ({ ...s, [c.cuentaId]: e.target.value }))} aria-invalid={(saldoReal[c.cuentaId] ?? "") !== "" && real === null} /></TableCell>
                    <TableCell className={`text-right font-medium tabular-nums ${dif && !cuadra(dif) ? "text-destructive" : "text-success"}`}>{dif === null ? "—" : cuadra(dif) ? "Cuadra" : lempiras(dif)}</TableCell>
                    <TableCell><Input aria-label={`Nota de ${c.cuenta}`} maxLength={200} value={notas[c.cuentaId] ?? ""} onChange={(e) => setNotas((n) => ({ ...n, [c.cuentaId]: e.target.value }))} /></TableCell>
                  </TableRow>
                )
              })}</TableBody>
            </Table></div>
            {diferenciaTotal && !cuadra(diferenciaTotal) && <p role="note" className="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm"><AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />Hay una diferencia de {lempiras(diferenciaTotal)}. Puedes continuar, pero conviene anotar el motivo: un cobro sin registrar, una comisión, un error de digitación.</p>}
          </StepperContent>

          <StepperContent value={6} className="flex flex-col gap-6">
            <header><h2 className="text-lg font-semibold">Revisa antes de conciliar</h2><p className="text-sm text-muted-foreground">Esto quedará guardado como la conciliación del {fechaCorta(desde)} al {fechaCorta(hasta)}.</p></header>
            <dl className="grid divide-y border-y sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              {[{ t: "Saldo inicial", v: lempiras(suma((c) => c.saldoInicial)) }, { t: "Ingresos", v: lempiras(suma((c) => c.ingresos)) }, { t: "Egresos", v: lempiras(suma((c) => c.egresos)) }, { t: "Diferencia con el saldo real", v: diferenciaTotal === null ? "—" : cuadra(diferenciaTotal) ? "Cuadra" : lempiras(diferenciaTotal) }].map((x) => (
                <div key={x.t} className="flex flex-col gap-1 py-3 sm:px-4 sm:first:pl-0"><dt className="text-xs text-muted-foreground">{x.t}</dt><dd className="text-xl font-semibold tabular-nums">{x.v}</dd></div>
              ))}
            </dl>
            {reemplazable && <label className="flex items-start gap-3 rounded-lg border px-3 py-2 text-sm"><Checkbox checked={reemplazar === reemplazable} onCheckedChange={(v) => setReemplazar(v === true ? reemplazable : null)} className="mt-0.5" />Reemplazar la conciliación vigente n.º {reemplazable}. La anterior queda como «reemplazada» en el historial; no se borra.</label>}
            <ul className="divide-y border-y text-sm">
              {[
                ["Cuentas", "El saldo final de cada cuenta pasa a ser el saldo inicial de su siguiente conciliación."],
                ["Cobros", "Solo cuentan los pagos verificados o que no requieren verificación. Los cargos y la mora no cambian."],
                ["Libro", "Los movimientos y pagos no se modifican. Si después se anula uno, esta conciliación quedará «desactualizada» hasta volver a generarla."],
              ].map(([t, d]) => <li key={t} className="grid gap-1 py-2.5 sm:grid-cols-[8rem_minmax(0,1fr)]"><strong className="font-medium">{t}</strong><span className="text-muted-foreground">{d}</span></li>)}
            </ul>
            {errorGenerar && <p role="alert" className="rounded-lg border border-destructive/40 px-3 py-2 text-sm">{errorGenerar}</p>}
          </StepperContent>
        </StepperPanel>

        <div className="flex max-w-4xl flex-col gap-2 border-t pt-4">
          {bloqueo && <p role="status" className="text-sm text-destructive">{bloqueo}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <Button variant="outline" disabled={paso === 1 || guardando} onClick={() => setPaso((n) => n - 1)}><ArrowLeftIcon /> Atrás</Button>
              <Button variant="ghost" asChild><Link to="/finanzas/conciliacion">Cancelar</Link></Button>
            </div>
            {paso < PASOS.length
              ? <Button disabled={Boolean(bloqueo) || previa.actualizando} onClick={() => ir(paso + 1)}>Siguiente <ArrowRightIcon /></Button>
              : <Button disabled={Boolean(bloqueo) || guardando} onClick={() => void conciliar()}><CheckIcon /> {guardando ? "Conciliando…" : "Conciliar"}</Button>}
          </div>
        </div>
      </Stepper>
    </div>
  )
}
