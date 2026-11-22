import * as React from "react"
import { ArrowLeftIcon, DownloadIcon, PrinterIcon, RefreshCwIcon } from "lucide-react"
import { Link, useParams } from "react-router"

import { useAuth } from "@/components/auth-provider"
import { FranjaResumen } from "@/components/cobros/bloques"
import { AvisoEjemplo, TablaAuxiliar } from "@/components/conciliacion/tabla-auxiliar"
import { EstadoVacio } from "@/components/estado-vacio"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { fechaCorta, moneda } from "@/lib/catalogos"
import { CUENTAS, ETIQUETA_ESTADO, VARIANTE_ESTADO, cierreDelMes, conciliacionPorId, filasDelMes } from "@/lib/conciliacion-mock"
import { SearchXIcon } from "lucide-react"

const fechaHora = (iso: string) => `${fechaCorta(iso.slice(0, 10))} ${iso.slice(11, 16)}`

/** Detalle de una conciliación: la fotografía del periodo con el reporte «auxiliar de bancos» y la comparación con el saldo real. */
export default function ConciliacionDetallePage() {
  const { id } = useParams()
  const auth = useAuth()
  const conciliacion = conciliacionPorId(Number(id))
  const [cuenta, setCuenta] = React.useState("todas")
  if (!conciliacion) {
    return <div className="flex flex-1 flex-col px-4 lg:px-6"><EstadoVacio icono={SearchXIcon} titulo="No encontramos esa conciliación" descripcion="Puede que el enlace sea antiguo. Vuelve al historial para elegir otra." accion={<Button asChild variant="outline"><Link to="/finanzas/conciliacion">Volver al historial</Link></Button>} /></div>
  }
  const cierre = cierreDelMes(conciliacion.mes)
  const filas = filasDelMes(conciliacion.mes, cuenta === "todas" ? undefined : Number(cuenta))
  const saldoInicial = cierre.reduce((a, c) => a + c.saldoInicial, 0)
  const ingresos = cierre.reduce((a, c) => a + c.ingresos, 0)
  const egresos = cierre.reduce((a, c) => a + c.egresos, 0)

  const exportar = () => {
    const encabezado = ["Banco", "Cuenta", "Fecha", "Concepto", "Debe", "Haber", "Saldo"]
    const texto = [encabezado, ...filas.map((f) => [f.banco, f.cuenta, fechaCorta(f.fecha), f.concepto, f.debe.toFixed(2), f.haber.toFixed(2), f.saldo.toFixed(2)])]
      .map((fila) => fila.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(",")).join("\n")
    const url = URL.createObjectURL(new Blob(["﻿" + texto], { type: "text/csv;charset=utf-8" }))
    const a = document.createElement("a")
    a.href = url; a.download = `conciliacion-${conciliacion.periodo.toLowerCase().replace(" ", "-")}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <Button asChild variant="ghost" size="sm" className="w-fit -ml-2"><Link to="/finanzas/conciliacion"><ArrowLeftIcon /> Historial de conciliaciones</Link></Button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Conciliación de {conciliacion.periodo}</h1>
            <Badge variant={VARIANTE_ESTADO[conciliacion.estado]}>{ETIQUETA_ESTADO[conciliacion.estado]}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Del {fechaCorta(conciliacion.desde)} al {fechaCorta(conciliacion.hasta)} · {conciliacion.cuentas} · Generada el {fechaHora(conciliacion.generadoEn)} por {conciliacion.generadoPor}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportar}><DownloadIcon /> Exportar a Excel</Button>
          <Button variant="outline" onClick={() => window.print()}><PrinterIcon /> Imprimir</Button>
          {auth.can("finanzas.editar") && conciliacion.estado !== "reemplazada" && <Button asChild variant="outline"><Link to={`/finanzas/conciliacion/nueva?mes=${conciliacion.mes}`}><RefreshCwIcon /> Volver a generar</Link></Button>}
        </div>
      </div>
      <AvisoEjemplo />
      {conciliacion.nota && <p role="note" className="rounded-lg border border-destructive/40 px-3 py-2 text-sm">{conciliacion.nota}</p>}

      <FranjaResumen
        etiqueta="Resumen de la conciliación"
        cifras={[
          { titulo: "Saldo inicial", valor: moneda(saldoInicial), detalle: conciliacion.mes === 1 ? "Saldos con los que empezó el año" : "Igual al cierre del mes anterior" },
          { titulo: "Ingresos del periodo", valor: moneda(ingresos), detalle: "Columna Debe, sin el saldo inicial" },
          { titulo: "Egresos del periodo", valor: moneda(egresos), detalle: "Columna Haber" },
          { titulo: "Saldo final", valor: moneda(saldoInicial + ingresos - egresos), detalle: "Saldo inicial + ingresos − egresos" },
          { titulo: "Diferencia con el saldo real", valor: conciliacion.diferencia === 0 ? "Cuadra" : moneda(conciliacion.diferencia), alerta: conciliacion.diferencia !== 0 },
        ]}
      />

      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">Saldo de cada cuenta contra el saldo real</div>
        <Table>
          <TableHeader><TableRow><TableHead>Cuenta</TableHead><TableHead className="text-right">Saldo final (libro)</TableHead><TableHead className="text-right">Saldo real</TableHead><TableHead className="text-right">Diferencia</TableHead></TableRow></TableHeader>
          <TableBody>
            {cierre.map((c) => {
              const info = CUENTAS.find((x) => x.id === c.cuentaId)!
              return (
                <TableRow key={c.cuentaId}>
                  <TableCell>{info.banco} · {info.cuenta}</TableCell>
                  <TableCell className="text-right tabular-nums">{moneda(c.saldoFinal)}</TableCell>
                  <TableCell className="text-right tabular-nums">{moneda(c.saldoReal)}</TableCell>
                  <TableCell className={`text-right font-medium tabular-nums ${c.diferencia !== 0 ? "text-destructive" : "text-success"}`}>{c.diferencia === 0 ? "Cuadra" : moneda(c.diferencia)}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">Reporte de movimientos</h2>
        <label htmlFor="cuenta-reporte" className="ml-auto text-xs text-muted-foreground">Cuenta</label>
        <Select value={cuenta} onValueChange={setCuenta}>
          <SelectTrigger id="cuenta-reporte" className="w-60 bg-background"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas las cuentas</SelectItem>
            {CUENTAS.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.banco} · {c.cuenta}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <TablaAuxiliar filas={filas} />
      <p className="text-xs text-muted-foreground">En el reporte, el saldo inicial de cada cuenta va en Debe, por eso el total de Debe lo incluye. Es una fotografía: no cambia si después se modifica una cuenta o se anula un movimiento. Solo cuentan los pagos verificados; los anulados, rechazados y pendientes de verificar quedan fuera.</p>
    </div>
  )
}
