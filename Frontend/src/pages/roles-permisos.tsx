import * as React from "react"
import { MinusIcon, PencilIcon, PlusIcon } from "lucide-react"

import { RolDrawer } from "@/components/rol-drawer"
import { useRoles } from "@/components/roles-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ACCIONES, MODULOS, type Rol } from "@/lib/roles"

export default function RolesPermisosPage() {
  const { roles, guardarRol } = useRoles()
  const [drawerAbierto, setDrawerAbierto] = React.useState(false)
  const [editando, setEditando] = React.useState<Rol | null>(null)

  const nuevo = () => {
    setEditando(null)
    setDrawerAbierto(true)
  }
  const editar = (r: Rol) => {
    setEditando(r)
    setDrawerAbierto(true)
  }
  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Permisos de cada rol por módulo. Usa el lápiz de cada columna para editar un rol.
        </p>
        <Button onClick={nuevo}>
          <PlusIcon /> Nuevo rol
        </Button>
      </div>

      <Card className="py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Módulo</TableHead>
                {roles.map((r) => (
                  <TableHead key={r.id} className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      {r.nombre}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        onClick={() => editar(r)}
                      >
                        <PencilIcon />
                        <span className="sr-only">Editar rol {r.nombre}</span>
                      </Button>
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {MODULOS.map((m) => (
                <TableRow key={m}>
                  <TableCell className="font-medium">{m}</TableCell>
                  {roles.map((r) => {
                    const acciones = r.permisos[m] ?? []
                    return (
                      <TableCell key={r.id} className="text-center">
                        {acciones.length === 0 ? (
                          <MinusIcon className="mx-auto size-4 text-muted-foreground" />
                        ) : (
                          <Badge
                            variant={
                              acciones.length === ACCIONES.length ? "default" : "outline"
                            }
                          >
                            {acciones.length === ACCIONES.length
                              ? "Completo"
                              : acciones.join(", ")}
                          </Badge>
                        )}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <RolDrawer
        open={drawerAbierto}
        onOpenChange={setDrawerAbierto}
        rol={editando}
        onGuardar={guardarRol}
      />
    </div>
  )
}
