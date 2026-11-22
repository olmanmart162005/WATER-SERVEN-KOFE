import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { fechaCorta, moneda } from "@/lib/catalogos"
import type { FilaReporte } from "@/lib/conciliacion-mock"

const cifra = (n: number) => (n === 0 ? "—" : moneda(n))

/** Aviso de que la pantalla muestra datos de ejemplo (propuesta de diseño: nada se guarda). */
export function AvisoEjemplo() {
  return (
    <div role="note" className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
      <Badge variant="outline">Datos de ejemplo</Badge>
      Propuesta de diseño: las cifras son inventadas para mostrar cómo se vería y nada de lo que hagas aquí se guarda.
    </div>
  )
}

/**
 * Reporte «auxiliar de bancos»: Banco, Cuenta, Fecha, Concepto, Debe, Haber y Saldo, en ese orden. El saldo inicial va en
 * Debe. Una cuenta tras otra, cada una con su subtotal; al final, los totales del reporte.
 */
export function TablaAuxiliar({ filas }: { filas: FilaReporte[] }) {
  const cuentas = [...new Set(filas.map((f) => f.cuentaId))]
  const totalDebe = filas.reduce((a, f) => a + f.debe, 0)
  const totalHaber = filas.reduce((a, f) => a + f.haber, 0)
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Banco</TableHead><TableHead>Cuenta</TableHead><TableHead>Fecha</TableHead><TableHead>Concepto</TableHead>
            <TableHead className="text-right">Debe</TableHead><TableHead className="text-right">Haber</TableHead><TableHead className="text-right">Saldo</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {cuentas.map((id) => {
            const delaCuenta = filas.filter((f) => f.cuentaId === id)
            const debe = delaCuenta.reduce((a, f) => a + f.debe, 0)
            const haber = delaCuenta.reduce((a, f) => a + f.haber, 0)
            return (
              <React.Fragment key={id}>
                {delaCuenta.map((f, i) => (
                  <TableRow key={`${id}-${i}`} className={f.tipo === "saldo_inicial" ? "bg-muted/40" : undefined}>
                    <TableCell>{f.banco}</TableCell>
                    <TableCell className="tabular-nums">{f.cuenta}</TableCell>
                    <TableCell className="tabular-nums">{fechaCorta(f.fecha)}</TableCell>
                    <TableCell className={f.tipo === "saldo_inicial" ? "font-medium" : undefined}>{f.concepto}</TableCell>
                    <TableCell className="text-right tabular-nums">{cifra(f.debe)}</TableCell>
                    <TableCell className="text-right tabular-nums">{cifra(f.haber)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{moneda(f.saldo)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="border-b-2 bg-muted/20 font-medium hover:bg-muted/20">
                  <TableCell colSpan={4} className="text-right text-muted-foreground">Subtotal de {delaCuenta[0]!.banco} · {delaCuenta[0]!.cuenta}</TableCell>
                  <TableCell className="text-right tabular-nums">{moneda(debe)}</TableCell>
                  <TableCell className="text-right tabular-nums">{moneda(haber)}</TableCell>
                  <TableCell className="text-right tabular-nums">{moneda(debe - haber)}</TableCell>
                </TableRow>
              </React.Fragment>
            )
          })}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={4} className="text-right">Totales del reporte</TableCell>
            <TableCell className="text-right tabular-nums">{moneda(totalDebe)}</TableCell>
            <TableCell className="text-right tabular-nums">{moneda(totalHaber)}</TableCell>
            <TableCell className="text-right tabular-nums">{moneda(totalDebe - totalHaber)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  )
}
