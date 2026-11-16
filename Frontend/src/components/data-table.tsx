"use client"

import { useNavigate } from "react-router"
import { UsersIcon } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { EstadoVacio } from "@/components/estado-vacio"
import type { Dashboard } from "@/lib/modulos/contratos"
import { lempiras } from "@/lib/modulos/formato"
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

export function DataTable({ data, puedeSuspender }: { data: Dashboard["morosos"]; puedeSuspender: boolean }) {
  const navigate = useNavigate()
  const { juntaId } = useAuth()
  return (
    <div className="px-4 lg:px-6">
      <Card>
        <CardHeader>
          <CardTitle>Reporte de morosidad</CardTitle>
          <CardDescription>Las 10 conexiones con mayor deuda en mensualidades a la fecha de hoy</CardDescription>
        </CardHeader>
        <CardContent>
          {data.length === 0 ? <EstadoVacio icono={UsersIcon} titulo="Sin conexiones morosas" descripcion="No hay conexiones activas o suspendidas con mensualidades vencidas." /> : <Table>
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
                  <TableCell>{fila.calle ?? "—"}</TableCell>
                  <TableCell>
                    <Badge
                      variant={fila.estado === "activa" ? "secondary" : "destructive"}
                    >
                      {fila.estado === "activa" ? "Activa" : "Suspendida"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {fila.meses}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {lempiras(fila.deuda)}
                  </TableCell>
                  <TableCell>
                    {fila.marca === "debe_suspenderse" ? (
                      <div className="flex items-center gap-2">
                        <Badge variant="destructive">Debe suspenderse</Badge>
                        {puedeSuspender && <Button size="sm" variant="outline" onClick={() => navigate(`/cobros/morosos?junta=${juntaId}`)}>
                          Suspender
                        </Button>}
                      </div>
                    ) : fila.marca ? (
                      <Badge variant="outline">Ya suspendida</Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>}
        </CardContent>
      </Card>
    </div>
  )
}
