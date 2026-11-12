import * as React from "react"
import { BanIcon, CheckIcon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/components/auth-provider"
import { DemoBadge } from "@/components/demo-badge"
import { EstadoModulo } from "@/components/modulo-estado"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { useAccionJunta, useModuloJunta } from "@/hooks/use-modulo"
import { api, jsonBody } from "@/lib/api"
import { almacenDemo, demoOps, fuentePagoDetalle } from "@/lib/demo/fuentes"
import { pagoDetalleSchema } from "@/lib/modulos/contratos"
import { ETIQUETA_METODO, ETIQUETA_VERIFICACION, VARIANTE_VERIFICACION } from "@/lib/modulos/etiquetas"
import { avisarDemo } from "@/lib/modulos/fuente"
import { fechaCorta, lempiras, periodoCorto } from "@/lib/modulos/formato"

const esquemaPago = pagoDetalleSchema.nullable()

type Modo = "ver" | "anular" | "rechazar"

/**
 * Recibo de un pago con sus rubros. Según el estado y los permisos de la cuenta permite
 * aprobar o rechazar la verificación (`cobros.verificar`) y anular el pago con motivo (`cobros.anular`).
 */
export function ReciboDrawer({ pagoId, open, onOpenChange }: {
  pagoId: number
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const auth = useAuth()
  const fuente = React.useMemo(() => fuentePagoDetalle(pagoId), [pagoId])
  const detalle = useModuloJunta({ permiso: "cobros.ver", sub: `/pagos/${pagoId}`, schema: esquemaPago, fuente })
  const ejecutar = useAccionJunta(almacenDemo)
  const [modo, setModo] = React.useState<Modo>("ver")
  const [motivo, setMotivo] = React.useState("")
  const [ocupado, setOcupado] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const enviando = React.useRef(false)
  const pago = detalle.data
  const registrado = pago?.estado === "registrado"
  const puedeVerificar = registrado && pago.estadoVerificacion === "pendiente" && auth.can("cobros.verificar")
  const puedeAnular = registrado && auth.can("cobros.anular")
  const junta = auth.juntas.find((j) => j.id === auth.juntaId)?.name ?? "Junta de agua"

  async function correr(trabajo: () => Promise<unknown>, mensaje: string) {
    if (enviando.current) return
    enviando.current = true
    setOcupado(true)
    setError(null)
    try {
      await trabajo()
      if (detalle.esDemo) avisarDemo()
      else toast.success(mensaje)
      setModo("ver")
      setMotivo("")
    } catch (razon) {
      setError((razon as Error).message)
    } finally {
      enviando.current = false
      setOcupado(false)
    }
  }
  const verificar = (aprobado: boolean) => correr(() => ejecutar({
    esDemo: detalle.esDemo,
    real: (base) => api(`${base}/pagos/${pagoId}/verificacion`, { method: "POST", body: jsonBody({ aprobado }) }),
    demo: (estado) => demoOps!.verificarPago(estado, pagoId, aprobado),
  }), aprobado ? "Pago verificado" : "Pago rechazado")
  const anular = (evento: React.FormEvent) => {
    evento.preventDefault()
    if (!motivo.trim()) return
    void correr(() => ejecutar({
      esDemo: detalle.esDemo,
      real: (base) => api(`${base}/pagos/${pagoId}/anulacion`, { method: "POST", body: jsonBody({ motivo: motivo.trim() }) }),
      demo: (estado) => demoOps!.anularPago(estado, pagoId, motivo),
    }), "Pago anulado")
  }

  return (
    <Drawer open={open} onOpenChange={(valor) => { if (!enviando.current) onOpenChange(valor) }} direction="right">
      <DrawerContent className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-xl">
        <DrawerHeader>
          <DrawerTitle>{pago ? `Recibo ${pago.numeroRecibo}` : "Recibo de pago"}</DrawerTitle>
          <DrawerDescription>{pago ? `${pago.conexionCodigo} · ${pago.abonadoNombre}` : "Consulta del pago y sus rubros."}</DrawerDescription>
          {detalle.esDemo && <div><DemoBadge /></div>}
        </DrawerHeader>
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <EstadoModulo origen={detalle.origen} error={detalle.error} nombre="el pago" onReintentar={detalle.reload}>
            {pago === null ? <p role="alert">No se encontró el pago en esta junta.</p> : (
              <div className="flex flex-col gap-4">
                <article aria-label="Recibo" className="flex flex-col gap-4 rounded-lg border p-4">
                  <header className="text-center">
                    <p className="text-sm text-muted-foreground">{junta}</p>
                    <h3 className="font-semibold tracking-wide">RECIBO DE COBRO · SERIE {pago.serie}</h3>
                    <p className="font-mono text-sm">{pago.numeroRecibo}</p>
                  </header>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-muted-foreground">Abonado</dt><dd className="font-medium">{pago.abonadoNombre}</dd></div>
                    <div><dt className="text-muted-foreground">Conexión</dt><dd className="font-medium">{pago.conexionCodigo}</dd></div>
                    <div><dt className="text-muted-foreground">Fecha de pago</dt><dd className="font-medium">{fechaCorta(pago.fechaPago)}</dd></div>
                    <div>
                      <dt className="text-muted-foreground">Método</dt>
                      <dd className="font-medium">{ETIQUETA_METODO[pago.metodo]}{pago.referenciaComprobante && ` · ${pago.referenciaComprobante}`}</dd>
                    </div>
                  </dl>
                  <Table>
                    <TableHeader><TableRow><TableHead>Rubro</TableHead><TableHead>Período</TableHead><TableHead className="text-right">Monto</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {pago.detalle.map((l) => (
                        <TableRow key={l.cargoId}>
                          <TableCell>{l.descripcion}</TableCell>
                          <TableCell>{l.periodo ? periodoCorto(l.periodo) : "—"}</TableCell>
                          <TableCell className="text-right tabular-nums">{lempiras(l.montoAplicado)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <p className="flex items-baseline justify-between border-t pt-3">
                    <span className="font-medium">Total cobrado</span>
                    <span className="text-xl font-semibold tabular-nums">{lempiras(pago.total)}</span>
                  </p>
                  {pago.descripcion && <p className="text-sm text-muted-foreground">{pago.descripcion}</p>}
                </article>
                <div className="flex flex-wrap gap-2">
                  <Badge variant={pago.estado === "anulado" ? "destructive" : "default"}>{pago.estado === "anulado" ? "Anulado" : "Registrado"}</Badge>
                  <Badge variant={VARIANTE_VERIFICACION[pago.estadoVerificacion]}>{ETIQUETA_VERIFICACION[pago.estadoVerificacion]}</Badge>
                </div>
                {pago.anulado && (
                  <p className="rounded-md border border-destructive/40 p-3 text-sm">
                    Anulado el {fechaCorta(pago.anulado.en.slice(0, 10))}. Motivo: {pago.anulado.motivo}
                  </p>
                )}
                {modo === "anular" && (
                  <form id="anular-pago" onSubmit={anular} className="flex flex-col gap-3" aria-busy={ocupado}>
                    <Field>
                      <FieldLabel htmlFor="motivo-anulacion-pago">Motivo de la anulación</FieldLabel>
                      <Textarea id="motivo-anulacion-pago" value={motivo} maxLength={200} required disabled={ocupado} onChange={(e) => setMotivo(e.target.value)} />
                      <FieldDescription>Los cargos que cubría vuelven a mostrar su saldo y los ingresos del pago se anulan.</FieldDescription>
                    </Field>
                  </form>
                )}
                {modo === "rechazar" && (
                  <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm">
                    ¿Rechazar este comprobante? El pago queda marcado como rechazado y no se puede volver a verificar.
                  </p>
                )}
                {error && <p role="alert" className="text-destructive">{error}</p>}
              </div>
            )}
          </EstadoModulo>
        </div>
        <DrawerFooter className="flex-row flex-wrap justify-between border-t">
          {modo !== "ver" ? (
            <>
              <Button type="button" variant="outline" disabled={ocupado} onClick={() => { setModo("ver"); setError(null) }}>Volver</Button>
              {modo === "anular"
                ? <Button type="submit" form="anular-pago" variant="destructive" disabled={ocupado || !motivo.trim()}><BanIcon /> {ocupado ? "Anulando…" : "Confirmar anulación"}</Button>
                : <Button type="button" variant="destructive" disabled={ocupado} onClick={() => void verificar(false)}><XIcon /> {ocupado ? "Rechazando…" : "Confirmar rechazo"}</Button>}
            </>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cerrar</Button>
              <div className="flex flex-wrap gap-2">
                {puedeAnular && <Button type="button" variant="outline" onClick={() => setModo("anular")}><BanIcon /> Anular pago</Button>}
                {puedeVerificar && <Button type="button" variant="outline" onClick={() => setModo("rechazar")}><XIcon /> Rechazar</Button>}
                {puedeVerificar && <Button type="button" disabled={ocupado} onClick={() => void verificar(true)}><CheckIcon /> {ocupado ? "Verificando…" : "Aprobar pago"}</Button>}
              </div>
            </>
          )}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
