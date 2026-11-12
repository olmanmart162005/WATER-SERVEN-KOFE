import * as React from "react"
import { CheckCircle2Icon, CircleAlertIcon, PlusIcon, ScaleIcon, WalletIcon } from "lucide-react"

import { useAuth } from "@/components/auth-provider"
import { Indicador } from "@/components/cobros/bloques"
import { DemoBadge } from "@/components/demo-badge"
import { SaldoDrawer } from "@/components/finanzas/saldo-categoria-drawers"
import { EstadoModulo } from "@/components/modulo-estado"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useModuloJunta } from "@/hooks/use-modulo"
import { fuenteConciliacion } from "@/lib/demo/fuentes"
import { conciliacionRespuestaSchema } from "@/lib/modulos/contratos"
import { aCentavos, centavosATexto, fechaCorta, finesDeMesCerrados, lempiras, sumarDinero } from "@/lib/modulos/formato"
import { hoyLocal } from "@/lib/operaciones-api"

export default function FinanzasSaldosPage() {
  const auth = useAuth()
  const [hoy] = React.useState(hoyLocal)
  const cortes = React.useMemo(() => finesDeMesCerrados(hoy, 12), [hoy])
  const [corte, setCorte] = React.useState(cortes[0] ?? hoy)
  const [drawer, setDrawer] = React.useState<{ clave: number; abierto: boolean; cuentaId?: number }>({ clave: 0, abierto: false })
  const conciliacion = useModuloJunta({
    permiso: "finanzas.ver", sub: "/saldos-bancarios/conciliacion", consulta: { fechaCorte: corte },
    schema: conciliacionRespuestaSchema, fuente: fuenteConciliacion,
  })
  const filas = conciliacion.data ?? []
  const registradas = filas.filter((f) => f.saldoRegistrado !== null)
  const diferenciaTotal = sumarDinero(filas.flatMap((f) => (f.diferencia ? [f.diferencia] : [])))
  const puedeEditar = auth.can("finanzas.editar")
  const abrir = (cuentaId?: number) => setDrawer((d) => ({ clave: d.clave + 1, abierto: true, cuentaId }))

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-muted-foreground">
          Compara el saldo real de cada cuenta (extracto del banco o arqueo de caja) con el que calcula el libro de movimientos a una fecha de corte.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {conciliacion.esDemo && <DemoBadge />}
          {puedeEditar && <Button onClick={() => abrir()}><PlusIcon /> Registrar saldo</Button>}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="fecha-corte" className="text-sm font-medium">Fecha de corte</label>
        <Select value={corte} onValueChange={setCorte}>
          <SelectTrigger id="fecha-corte" className="w-52"><SelectValue /></SelectTrigger>
          <SelectContent>{cortes.map((c) => <SelectItem key={c} value={c}>{fechaCorta(c)}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <EstadoModulo origen={conciliacion.origen} error={conciliacion.error} nombre="la conciliación de saldos" onReintentar={conciliacion.reload}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Indicador titulo="Saldo en libros" valor={lempiras(centavosATexto(sumarDinero(filas.map((f) => f.saldoCalculado))))} detalle={`Calculado al ${fechaCorta(corte)}`} icono={WalletIcon} />
          <Indicador titulo="Saldo real registrado" valor={lempiras(centavosATexto(sumarDinero(registradas.flatMap((f) => (f.saldoRegistrado ? [f.saldoRegistrado] : [])))))} detalle="Suma de los saldos registrados" icono={ScaleIcon} />
          <Indicador titulo="Diferencia acumulada" valor={lempiras(centavosATexto(diferenciaTotal))} alerta={diferenciaTotal !== 0} detalle="Registrado menos calculado" icono={CircleAlertIcon} />
          <Indicador titulo="Cuentas verificadas" valor={`${registradas.length} de ${filas.length}`} detalle="Con saldo registrado en esta fecha" icono={CheckCircle2Icon} />
        </div>

        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cuenta</TableHead><TableHead>Fecha de corte</TableHead><TableHead className="text-right">Saldo registrado</TableHead>
                <TableHead className="text-right">Saldo en libros</TableHead><TableHead>Diferencia</TableHead>
                <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.length === 0 && <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No hay cuentas activas para conciliar.</TableCell></TableRow>}
              {filas.map((f) => (
                <TableRow key={f.cuentaId}>
                  <TableCell className="font-medium">{f.alias ?? `Cuenta ${f.cuentaId}`}</TableCell>
                  <TableCell className="tabular-nums">{fechaCorta(corte)}</TableCell>
                  <TableCell className="text-right tabular-nums">{f.saldoRegistrado ? lempiras(f.saldoRegistrado) : "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{lempiras(f.saldoCalculado)}</TableCell>
                  <TableCell>
                    {f.diferencia === null ? <Badge variant="secondary">Sin registrar</Badge>
                      : aCentavos(f.diferencia) === 0 ? <Badge variant="default"><CheckCircle2Icon /> Conciliado</Badge>
                      : <Badge variant="destructive">{aCentavos(f.diferencia) > 0 ? "+" : ""}{lempiras(f.diferencia)}</Badge>}
                  </TableCell>
                  <TableCell className="text-right">
                    {puedeEditar && f.saldoRegistrado === null && <Button variant="outline" size="sm" onClick={() => abrir(f.cuentaId)}>Registrar<span className="sr-only"> el saldo de {f.alias}</span></Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {filas.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/40 px-4 py-3 text-sm font-medium">
              <span>Totales del corte · {registradas.length} de {filas.length} cuentas auditadas</span>
              <span className="tabular-nums">Diferencia: {lempiras(centavosATexto(diferenciaTotal))}</span>
            </div>
          )}
        </Card>
      </EstadoModulo>

      <SaldoDrawer key={drawer.clave} open={drawer.abierto} onOpenChange={(o) => setDrawer((d) => ({ ...d, abierto: o }))} esDemo={conciliacion.esDemo} cuentaInicial={drawer.cuentaId} fechaInicial={corte} />
    </div>
  )
}
