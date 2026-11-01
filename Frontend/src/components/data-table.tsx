"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export type Morosidad = {
  conexion: string
  abonado: string
  calle: string
  estado: "Activa" | "Suspendida"
  meses: number
  deuda: number
  marca: "Debe suspenderse" | "Ya suspendida" | null
}

const moneda = new Intl.NumberFormat("es-HN", {
  style: "currency",
  currency: "HNL",
})

export function DataTable({ data }: { data: Morosidad[] }) {
  return (
    <div className="px-4 lg:px-6">
      <Card>
        <CardHeader>
          <CardTitle>Reporte de morosidad</CardTitle>
          <CardDescription>Conexiones con mensualidades pendientes</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Conexión</TableHead>
                <TableHead>Abonado</TableHead>
                <TableHead>Calle</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Meses</TableHead>
                <TableHead className="text-right">Deuda</TableHead>
                <TableHead>Marca</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((fila) => (
                <TableRow key={fila.conexion}>
                  <TableCell className="font-medium text-primary">
                    {fila.conexion}
                  </TableCell>
                  <TableCell>{fila.abonado}</TableCell>
                  <TableCell>{fila.calle}</TableCell>
                  <TableCell>
                    <Badge
                      variant={fila.estado === "Activa" ? "secondary" : "destructive"}
                    >
                      {fila.estado}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {fila.meses}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {moneda.format(fila.deuda)}
                  </TableCell>
                  <TableCell>
                    {fila.marca === "Debe suspenderse" ? (
                      <div className="flex items-center gap-2">
                        <Badge variant="destructive">{fila.marca}</Badge>
                        <Button size="sm" variant="outline">
                          Suspender
                        </Button>
                      </div>
                    ) : fila.marca ? (
                      <Badge variant="outline">{fila.marca}</Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
