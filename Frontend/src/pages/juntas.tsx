import * as React from "react"
import {
  ArrowDownAZIcon,
  EllipsisVerticalIcon,
  LayoutGridIcon,
  ListIcon,
  PlusIcon,
  SearchIcon,
} from "lucide-react"
import { Link, useNavigate } from "react-router"

import { JuntaDrawer } from "@/components/junta-drawer"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Progress } from "@/components/ui/progress"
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { JUNTAS_INICIALES, type Junta } from "@/lib/juntas"

type Orden = "nombre" | "sectores"

export default function JuntasPage() {
  const navigate = useNavigate()
  const [todas, setTodas] = React.useState<Junta[]>(JUNTAS_INICIALES)
  const [drawerAbierto, setDrawerAbierto] = React.useState(false)
  const [editando, setEditando] = React.useState<Junta | null>(null)
  const [busqueda, setBusqueda] = React.useState("")
  const [estado, setEstado] = React.useState("todas")
  const [orden, setOrden] = React.useState<Orden>("nombre")
  const [vista, setVista] = React.useState("grid")

  const nueva = () => {
    setEditando(null)
    setDrawerAbierto(true)
  }
  const editar = (j: Junta) => {
    setEditando(j)
    setDrawerAbierto(true)
  }
  const guardar = (j: Junta) =>
    setTodas((prev) =>
      prev.some((x) => x.id === j.id)
        ? prev.map((x) => (x.id === j.id ? j : x))
        : [...prev, j]
    )

  const juntas = todas.filter(
    (j) =>
      j.nombre.toLowerCase().includes(busqueda.toLowerCase()) &&
      (estado === "todas" || j.estado === estado)
  ).sort((a, b) =>
    orden === "nombre"
      ? a.nombre.localeCompare(b.nombre)
      : b.sectores.length - a.sectores.length
  )

  const activas = todas.filter((j) => j.estado === "activa").length
  const abrir = (j: Junta) => navigate(`/dashboard?junta=${j.id}`)

  const acciones = (j: Junta) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={(e) => e.stopPropagation()}
        >
          <EllipsisVerticalIcon />
          <span className="sr-only">Acciones</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onSelect={() => editar(j)}>Editar</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => setTodas((prev) => prev.filter((x) => x.id !== j.id))}
        >
          Eliminar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <div className="min-h-svh bg-background">
      <header className="flex h-14 items-center justify-between border-b px-6">
        <Link to="/dashboard" className="font-medium">
          Proyecto Vinculación
        </Link>
        <Avatar>
          <AvatarFallback>US</AvatarFallback>
        </Avatar>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-10">
        <h1 className="text-3xl font-semibold">Juntas</h1>

        <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
          <section className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <InputGroup className="min-w-48 flex-1 sm:max-w-xs">
                <InputGroupAddon>
                  <SearchIcon />
                </InputGroupAddon>
                <InputGroupInput
                  placeholder="Buscar una junta"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </InputGroup>

              <Select value={estado} onValueChange={setEstado}>
                <SelectTrigger>
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas</SelectItem>
                  <SelectItem value="activa">Activas</SelectItem>
                  <SelectItem value="inactiva">Inactivas</SelectItem>
                </SelectContent>
              </Select>

              <Select value={orden} onValueChange={(v) => setOrden(v as Orden)}>
                <SelectTrigger>
                  <ArrowDownAZIcon />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nombre">Ordenar por nombre</SelectItem>
                  <SelectItem value="sectores">Ordenar por sectores</SelectItem>
                </SelectContent>
              </Select>

              <ToggleGroup
                type="single"
                variant="outline"
                value={vista}
                onValueChange={(v) => v && setVista(v)}
                className="ml-auto"
              >
                <ToggleGroupItem value="grid" aria-label="Vista de cuadrícula">
                  <LayoutGridIcon />
                </ToggleGroupItem>
                <ToggleGroupItem value="list" aria-label="Vista de lista">
                  <ListIcon />
                </ToggleGroupItem>
              </ToggleGroup>

              <Button onClick={nueva}>
                <PlusIcon /> Nueva junta
              </Button>
            </div>

            {juntas.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                No se encontraron juntas.
              </p>
            ) : vista === "grid" ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {juntas.map((j) => (
                  <Card
                    key={j.id}
                    onClick={() => abrir(j)}
                    className="motion-press motion-card-in cursor-pointer hover:bg-accent/50"
                  >
                    <CardHeader>
                      <CardTitle>{j.nombre}</CardTitle>
                      <CardDescription>
                        {j.municipio}, {j.departamento}
                      </CardDescription>
                      <CardAction>{acciones(j)}</CardAction>
                    </CardHeader>
                    <CardContent className="flex items-center gap-2">
                      <Badge variant={j.estado === "activa" ? "default" : "secondary"}>
                        {j.estado === "activa" ? "Activa" : "Inactiva"}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {j.sectores.length} sectores
                      </span>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="py-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Ubicación</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Sectores</TableHead>
                      <TableHead className="w-10" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {juntas.map((j) => (
                      <TableRow
                        key={j.id}
                        onClick={() => abrir(j)}
                        className="cursor-pointer"
                      >
                        <TableCell className="font-medium">{j.nombre}</TableCell>
                        <TableCell>
                          {j.municipio}, {j.departamento}
                        </TableCell>
                        <TableCell>
                          <Badge variant={j.estado === "activa" ? "default" : "secondary"}>
                            {j.estado === "activa" ? "Activa" : "Inactiva"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{j.sectores.length}</TableCell>
                        <TableCell>{acciones(j)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </section>

          <aside>
            <Card>
              <CardHeader>
                <CardTitle>Resumen</CardTitle>
                <CardDescription>Estado general de las juntas</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="flex justify-between text-sm">
                  <span>Juntas activas</span>
                  <span className="font-medium">
                    {activas} / {todas.length}
                  </span>
                </div>
                <Progress value={(activas / (todas.length || 1)) * 100} />
                <div className="flex justify-between border-t pt-4 text-sm">
                  <span>Sectores totales</span>
                  <span className="font-medium">
                    {todas.reduce((total, j) => total + j.sectores.length, 0)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>
      </main>
      <JuntaDrawer
        open={drawerAbierto}
        onOpenChange={setDrawerAbierto}
        junta={editando}
        onGuardar={guardar}
      />
    </div>
  )
}
