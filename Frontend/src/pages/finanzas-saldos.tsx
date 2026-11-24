import * as React from "react"
import { CheckCircle2Icon, CircleAlertIcon, LandmarkIcon, PlusIcon, ScaleIcon, WalletIcon } from "lucide-react"

import { useNavigate } from "react-router"
import { useAuth } from "@/components/auth-provider"
import { AccionesFila } from "@/components/acciones-fila"
import { filaClicable } from "@/lib/fila-clicable"
import { Indicador } from "@/components/cobros/bloques"
import { SaldoDrawer } from "@/components/finanzas/saldo-categoria-drawers"
import { EstadoModulo } from "@/components/modulo-estado"
import { EstadoVacio } from "@/components/estado-vacio"
import { BandaFiltros } from "@/components/tabla/banda-filtros"
import { TextoConPopover } from "@/components/texto-con-popover"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useCuentas } from "@/hooks/use-finanzas"
import { useModuloJunta } from "@/hooks/use-modulo"
import { detalleDeCuenta, nombreDeCuenta } from "@/lib/finanzas-cuentas"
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
    schema: conciliacionRespuestaSchema,
  })
  const filas = conciliacion.data ?? []
  // La fila del corte solo trae el nombre corto: el tipo y los últimos 4 dígitos salen de la lista de cuentas, para distinguir dos cuentas con el mismo nombre.
  const cuentas = useCuentas()
  const cuentaDe = (cuentaId: number) => cuentas.data?.find((c) => c.cuentaId === cuentaId)
  const registradas = filas.filter((f) => f.saldoRegistrado !== null)
  const diferenciaTotal = sumarDinero(filas.flatMap((f) => (f.diferencia ? [f.diferencia] : [])))
  const puedeEditar = auth.can("finanzas.editar")
  const navigate = useNavigate()
  const sinRegistrar = (f: { saldoRegistrado: string | null }) => puedeEditar && f.saldoRegistrado === null
  const abrir = (cuentaId?: number) => setDrawer((d) => ({ clave: d.clave + 1, abierto: true, cuentaId }))

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Cierre de cuentas</h1>
          <p className="text-sm text-muted-foreground">
            Compara el saldo real de cada cuenta (extracto del banco o arqueo de caja) con el que calcula el libro de movimientos a una fecha de corte.
          </p>
        </div>
        {puedeEditar && <Button onClick={() => abrir()}><PlusIcon /> Registrar saldo</Button>}
      </div>

      {/* Banda de filtrado con rayado, igual que en Administración. La fecha queda visible aunque la consulta falle. */}
      <BandaFiltros etiqueta="Fecha de la conciliación">
        <label htmlFor="fecha-corte" className="text-xs text-muted-foreground">Fecha de corte</label>
        <Select value={corte} onValueChange={setCorte}>
          <SelectTrigger id="fecha-corte" className="w-52 bg-background"><SelectValue /></SelectTrigger>
          <SelectContent>{cortes.map((c) => <SelectItem key={c} value={c}>{fechaCorta(c)}</SelectItem>)}</SelectContent>
        </Select>
      </BandaFiltros>

      <EstadoModulo origen={conciliacion.origen} error={conciliacion.error} nombre="la conciliación de saldos" onReintentar={conciliacion.reload}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Indicador titulo="Saldo en libros" valor={lempiras(centavosATexto(sumarDinero(filas.map((f) => f.saldoCalculado))))} detalle={`Calculado al ${fechaCorta(corte)}`} icono={WalletIcon} />
          <Indicador titulo="Saldo real registrado" valor={lempiras(centavosATexto(sumarDinero(registradas.flatMap((f) => (f.saldoRegistrado ? [f.saldoRegistrado] : [])))))} detalle="Suma de los saldos registrados" icono={ScaleIcon} />
          <Indicador titulo="Diferencia acumulada" valor={lempiras(centavosATexto(diferenciaTotal))} alerta={diferenciaTotal !== 0n} detalle="Registrado menos calculado" icono={CircleAlertIcon} />
          <Indicador titulo="Cuentas verificadas" valor={`${registradas.length} de ${filas.length}`} detalle="Con saldo registrado en esta fecha" icono={CheckCircle2Icon} />
        </div>

        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">
            Cuentas al {fechaCorta(corte)} <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{filas.length}</span>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cuenta</TableHead><TableHead className="hidden @4xl/main:table-cell">Fecha de corte</TableHead><TableHead className="hidden text-right @2xl/main:table-cell">Saldo registrado</TableHead>
                <TableHead className="hidden text-right @2xl/main:table-cell">Saldo en libros</TableHead><TableHead>Diferencia</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* El vacío va dentro de la tabla: la pantalla siempre muestra la tabla, también sin cuentas. */}
              {filas.length === 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={6} className="p-0 whitespace-normal">
                    <EstadoVacio icono={LandmarkIcon} titulo="No hay cuentas activas para conciliar." descripcion="Las cajas y cuentas bancarias activas de Finanzas › Cuentas aparecerán aquí." />
                  </TableCell>
                </TableRow>
              )}
              {filas.map((f) => (
                <TableRow key={f.cuentaId} {...(sinRegistrar(f) ? filaClicable(() => abrir(f.cuentaId)) : {})} className={sinRegistrar(f) ? filaClicable(() => undefined).className : ""}>
                  <TableCell className="w-full max-w-0 font-medium">
                    <TextoConPopover texto={cuentaDe(f.cuentaId) ? nombreDeCuenta(cuentaDe(f.cuentaId)!) : (f.alias ?? `Cuenta ${f.cuentaId}`)} />
                    {cuentaDe(f.cuentaId) && <span className="block text-xs font-normal text-muted-foreground">{detalleDeCuenta(cuentaDe(f.cuentaId)!)}</span>}
                    <span className="block text-xs font-normal text-muted-foreground tabular-nums @2xl/main:hidden">Libros {lempiras(f.saldoCalculado)} · Registrado {f.saldoRegistrado ? lempiras(f.saldoRegistrado) : "—"}</span>
                  </TableCell>
                  <TableCell className="hidden tabular-nums @4xl/main:table-cell">{fechaCorta(corte)}</TableCell>
                  <TableCell className="hidden text-right tabular-nums @2xl/main:table-cell">{f.saldoRegistrado ? lempiras(f.saldoRegistrado) : "—"}</TableCell>
                  <TableCell className="hidden text-right tabular-nums @2xl/main:table-cell">{lempiras(f.saldoCalculado)}</TableCell>
                  <TableCell>
                    {f.diferencia === null ? <Badge variant="secondary">Sin registrar</Badge>
                      : aCentavos(f.diferencia) === 0n ? <Badge variant="default"><CheckCircle2Icon /> Conciliado</Badge>
                      : <Badge variant="destructive">{aCentavos(f.diferencia) > 0 ? "+" : ""}{lempiras(f.diferencia)}</Badge>}
                  </TableCell>
                  <TableCell className="text-right">
                    <AccionesFila nombre={`la cuenta ${f.alias ?? f.cuentaId}`} acciones={[
                      sinRegistrar(f) && { etiqueta: "Registrar saldo", icono: PlusIcon, onSelect: () => abrir(f.cuentaId) },
                      { etiqueta: "Ver movimientos", icono: WalletIcon, onSelect: () => navigate(`/finanzas/cuentas/${f.cuentaId}`) },
                    ]} />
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
        </div>
      </EstadoModulo>

      <SaldoDrawer key={drawer.clave} open={drawer.abierto} onOpenChange={(o) => setDrawer((d) => ({ ...d, abierto: o }))}  cuentaInicial={drawer.cuentaId} fechaInicial={corte} />
    </div>
  )
}
