import { useState } from "react"
import { PrinterIcon, ReceiptTextIcon } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { EstadoModulo } from "@/components/modulo-estado"
import { EstadoVacio } from "@/components/estado-vacio"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useOperacion } from "@/hooks/use-abonados-api"
import { talonarioSchema } from "@/lib/modulos/contratos-talonario"
import { fechaCorta, lempiras } from "@/lib/modulos/formato"
import "@/components/talonario-impresion.css"

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]
const ESTADOS = { pagado: "Pagado", parcial: "Parcial", pendiente: "Pendiente", anulado: "Anulado", sin_emitir: "Sin emitir", estimado: "Estimado" }

export function TalonarioConexion({ conexionId }: { conexionId: number }) {
  const auth = useAuth()
  const [anio, setAnio] = useState("")
  const recurso = useOperacion("cobros.ver", `/conexiones/${conexionId}/talonario`, talonarioSchema, { anio: anio || undefined })
  const t = recurso.data
  const junta = auth.juntas.find(j => j.id === auth.juntaId)?.name ?? "Junta de agua"
  return <EstadoModulo origen={recurso.origen} error={recurso.error} nombre="el talonario" onReintentar={recurso.reload}>
    {t && <section data-talonario aria-label="Talonario virtual" className="flex min-w-0 flex-col gap-6" aria-busy={recurso.actualizando}>
      <Card className="bg-primary/5">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2"><Badge variant="outline"><ReceiptTextIcon aria-hidden="true" /> Estado anual</Badge><CardTitle className="text-2xl">Talonario {t.anio}</CardTitle><CardDescription>{junta} · Conexión {t.conexion.codigo}</CardDescription></div>
            <div data-no-imprimir className="flex flex-wrap items-center gap-3"><Label htmlFor="talonario-anio">Año</Label><Select value={anio || String(t.anio)} onValueChange={setAnio}><SelectTrigger id="talonario-anio" className="w-28"><SelectValue /></SelectTrigger><SelectContent>{Array.from({ length: 101 }, (_, i) => String(2100 - i)).map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent></Select><Button variant="outline" onClick={() => window.print()}><PrinterIcon /> Imprimir / Guardar PDF</Button></div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div><dt className="text-muted-foreground">Abonado</dt><dd className="font-medium">{t.conexion.abonadoNombre}</dd></div>
            <div><dt className="text-muted-foreground">Dirección</dt><dd>{[t.conexion.direccion, t.conexion.sector, t.conexion.calle].filter(Boolean).join(" · ")}</dd></div>
            <div><dt className="text-muted-foreground">Tarifa vigente hoy</dt><dd>{t.tarifa.nombre ?? "Sin tarifa"} · {t.tarifa.montoMensual === null ? "Sin cuota vigente" : `${lempiras(t.tarifa.montoMensual)} / mes`}</dd></div>
          </dl>
          <p className="text-xs text-muted-foreground">Estimado: mes futuro sin cargo, calculado con la tarifa vigente hoy. No es deuda emitida ni una tarifa futura garantizada. Los totales excluyen estimados y cargos anulados.</p>
        </CardContent>
      </Card>
      {recurso.actualizando && <p role="status" data-no-imprimir>Cargando el año seleccionado…</p>}
      <div className="talonario-cupones grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {t.meses.map((m, i) => <Card key={m.periodo} data-cupon={m.periodo} className="gap-4 border-dashed motion-safe:motion-card-in">
          <CardHeader><div className="flex items-center justify-between gap-2"><CardTitle>{MESES[i]}</CardTitle><Badge variant={m.estado === "pagado" ? "default" : m.estado === "pendiente" || m.estado === "parcial" ? "secondary" : "outline"}>{ESTADOS[m.estado]}</Badge></div><CardDescription>{m.periodo} · {t.conexion.codigo}</CardDescription></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-2xl font-semibold tabular-nums">{m.estado === "estimado" ? m.montoEstimado === null ? "Sin estimación" : lempiras(m.montoEstimado) : m.monto === null ? "—" : lempiras(m.monto)}</p>
            <dl className="space-y-1"><div className="flex justify-between gap-2"><dt className="text-muted-foreground">Pagado</dt><dd className="tabular-nums">{lempiras(m.montoPagado)}</dd></div><div className="flex justify-between gap-2"><dt className="text-muted-foreground">Saldo emitido</dt><dd className="tabular-nums">{m.saldo === null ? "—" : lempiras(m.saldo)}</dd></div><div className="flex justify-between gap-2"><dt className="text-muted-foreground">Vencimiento</dt><dd>{m.fechaVencimiento ? fechaCorta(m.fechaVencimiento) : "—"}</dd></div></dl>
            {m.pagos.length ? <ul className="space-y-2 border-t pt-3" aria-label={`Recibos de ${MESES[i]}`}>{m.pagos.map(p => <li key={p.pagoId} className="text-xs"><span className="font-medium">Recibo {p.numeroRecibo}</span><br />{fechaCorta(p.fechaPago)} · Aplicado {lempiras(p.montoAplicado)}</li>)}</ul> : <p className="border-t pt-3 text-xs text-muted-foreground">Sin recibos aplicados</p>}
          </CardContent>
        </Card>)}
      </div>
      <Card><CardHeader><CardTitle>Otros cargos del año</CardTitle><CardDescription>Pegue, reconexión y otros cargos emitidos.</CardDescription></CardHeader><CardContent>
        {t.otrosCargos.length === 0 ? <EstadoVacio icono={ReceiptTextIcon} titulo="Sin otros cargos" descripcion="No hay otros cargos emitidos en este año." className="min-h-0 py-8" /> : <Table><TableHeader><TableRow><TableHead>Concepto</TableHead><TableHead>Estado</TableHead><TableHead>Monto</TableHead><TableHead>Pagado</TableHead><TableHead>Vencimiento</TableHead></TableRow></TableHeader><TableBody>{t.otrosCargos.map(c => <TableRow key={c.cargoId}><TableCell>{c.descripcion ?? c.tipo}</TableCell><TableCell>{ESTADOS[c.estado]}</TableCell><TableCell>{lempiras(c.monto)}</TableCell><TableCell>{lempiras(c.montoPagado)}</TableCell><TableCell>{c.fechaVencimiento ? fechaCorta(c.fechaVencimiento) : "—"}</TableCell></TableRow>)}</TableBody></Table>}
      </CardContent></Card>
      <Card><CardContent><dl className="grid gap-4 sm:grid-cols-3">{([["Total emitido", t.totales.cargado], ["Total pagado", t.totales.pagado], ["Saldo pendiente", t.totales.saldo]] as const).map(([label, valor]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-2xl font-semibold tabular-nums">{lempiras(valor)}</dd></div>)}</dl></CardContent></Card>
    </section>}
  </EstadoModulo>
}
