import * as React from "react"
import { EllipsisVerticalIcon, PlusIcon, SearchIcon } from "lucide-react"

import { useRoles } from "@/components/roles-provider"
import { UsuarioDrawer } from "@/components/usuario-drawer"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { USUARIOS_INICIALES, type Usuario } from "@/lib/usuarios"

const iniciales = (nombre: string) =>
  nombre
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

export default function UsuariosPage() {
  const { roles, nombreDeRol } = useRoles()
  const [usuarios, setUsuarios] = React.useState<Usuario[]>(USUARIOS_INICIALES)
  const [drawerAbierto, setDrawerAbierto] = React.useState(false)
  const [editando, setEditando] = React.useState<Usuario | null>(null)
  const [busqueda, setBusqueda] = React.useState("")
  const [rol, setRol] = React.useState("todos")
  const [estado, setEstado] = React.useState("todos")

  const nuevo = () => {
    setEditando(null)
    setDrawerAbierto(true)
  }
  const editar = (u: Usuario) => {
    setEditando(u)
    setDrawerAbierto(true)
  }
  const guardar = (u: Usuario) =>
    setUsuarios((prev) =>
      prev.some((x) => x.id === u.id)
        ? prev.map((x) => (x.id === u.id ? u : x))
        : [...prev, u]
    )
  const alternarEstado = (u: Usuario) =>
    guardar({ ...u, activo: !u.activo })

  const texto = busqueda.toLowerCase()
  const filtrados = usuarios.filter(
    (u) =>
      (u.nombre.toLowerCase().includes(texto) ||
        u.correo.toLowerCase().includes(texto) ||
        u.usuario.toLowerCase().includes(texto)) &&
      (rol === "todos" || u.rolId === rol) &&
      (estado === "todos" || (estado === "activo") === u.activo)
  )

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <InputGroup className="min-w-48 flex-1 sm:max-w-xs">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Buscar por nombre, correo o usuario"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </InputGroup>

        <Select value={rol} onValueChange={setRol}>
          <SelectTrigger>
            <SelectValue placeholder="Rol" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Rol: todos</SelectItem>
            {roles.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={estado} onValueChange={setEstado}>
          <SelectTrigger>
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Estado: todos</SelectItem>
            <SelectItem value="activo">Activos</SelectItem>
            <SelectItem value="inactivo">Inactivos</SelectItem>
          </SelectContent>
        </Select>

        <span className="ml-auto text-sm text-muted-foreground">
          {filtrados.length} usuarios
        </span>
        <Button onClick={nuevo}>
          <PlusIcon /> Nuevo usuario
        </Button>
      </div>

      <Card className="py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuario</TableHead>
                <TableHead>Nombre de usuario</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtrados.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-12 text-center text-muted-foreground"
                  >
                    No se encontraron usuarios.
                  </TableCell>
                </TableRow>
              ) : (
                filtrados.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback>{iniciales(u.nombre)}</AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                          <span className="font-medium">{u.nombre}</span>
                          <span className="text-xs text-muted-foreground">
                            {u.correo}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{u.usuario}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{nombreDeRol(u.rolId)}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.activo ? "default" : "secondary"}>
                        {u.activo ? "Activo" : "Inactivo"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8">
                            <EllipsisVerticalIcon />
                            <span className="sr-only">Acciones</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => editar(u)}>
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => alternarEstado(u)}>
                            {u.activo ? "Desactivar" : "Activar"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <UsuarioDrawer
        open={drawerAbierto}
        onOpenChange={setDrawerAbierto}
        usuario={editando}
        onGuardar={guardar}
      />
    </div>
  )
}
