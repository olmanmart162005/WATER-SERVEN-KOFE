import * as React from "react"
import { EyeIcon, LockIcon, PencilIcon, PlusIcon, SearchIcon } from "lucide-react"

import {
  AbonadoDetalleDrawer,
  AbonadoDrawer,
  ConexionDrawer,
  TalonarioDrawer,
} from "@/components/abonado-drawers"
import { useAbonados } from "@/components/abonados-provider"
import { useCatalogos } from "@/components/catalogos-provider"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Toggle } from "@/components/ui/toggle"
import {
  ESTADOS_CONEXION,
  TIPOS_TALONARIO,
  enmascararDni,
  enmascararTelefono,
  iniciales,
  type EstadoConexion,
  type TipoTalonario,
} from "@/lib/abonados"
import { SIN_SECTOR, fechaCorta, moneda } from "@/lib/catalogos"
import { useNavigate, useSearchParams } from "react-router"

type Pestana = "abonados" | "conexiones" | "talonarios"
type TipoDrawer = "abonado" | "abonado-ver" | "conexion" | "talonario"

const BOTON_NUEVO: Record<Pestana, { texto: string; drawer: TipoDrawer }> = {
  abonados: { texto: "Nuevo abonado", drawer: "abonado" },
  conexiones: { texto: "Nueva conexión", drawer: "conexion" },
  talonarios: { texto: "Registrar entrega", drawer: "talonario" },
}

const BADGE_CONEXION: Record<EstadoConexion, "default" | "destructive" | "outline" | "secondary"> = {
  Activa: "default",
  Suspendida: "destructive",
  "En trámite": "outline",
  Inactiva: "secondary",
}

const BADGE_TALONARIO: Record<TipoTalonario, "default" | "outline" | "secondary"> = {
  Entrega: "default",
  Pendiente: "outline",
  Reposición: "secondary",
}

const contiene = (texto: string, busqueda: string) =>
  texto.toLowerCase().includes(busqueda.trim().toLowerCase())

export default function AbonadosPage() {
  const { sectores, calles, tipos } = useCatalogos()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const pestanaUrl = params.get("tab")
  const pestana: Pestana =
    pestanaUrl === "conexiones" || pestanaUrl === "talonarios" ? pestanaUrl : "abonados"
  const setPestana = (p: Pestana) => setParams({ tab: p }, { replace: true })
  const { abonados, conexiones, talonarios, registrarTalonario, guardarAbonado, crearConexion, cuentaDe } =
    useAbonados()

  const [drawer, setDrawer] = React.useState<{
    tipo: TipoDrawer
    id: string | null
    clave: number
  } | null>(null)
  const [drawerAbierto, setDrawerAbierto] = React.useState(false)
  const verParam = params.get("ver")
  React.useEffect(() => {
    if (verParam) {
      setDrawer((d) => ({ tipo: "abonado-ver", id: verParam, clave: (d?.clave ?? 0) + 1 }))
      setDrawerAbierto(true)
      setParams({ tab: "abonados" }, { replace: true })
    }
  }, [verParam, setParams])
  const abrir = (tipo: TipoDrawer, id: string | null = null) => {
    setDrawer((d) => ({ tipo, id, clave: (d?.clave ?? 0) + 1 }))
    setDrawerAbierto(true)
  }

  // Filtros
  const [fAbonados, setFAbonados] = React.useState({ q: "", estado: "todos", tercera: false })
  const FILTROS_CONEXION = { q: "", estado: "todos", calle: "todas", sector: "todos" }
  const [fConexiones, setFConexiones] = React.useState(FILTROS_CONEXION)
  const [fTalonarios, setFTalonarios] = React.useState({
    q: "",
    anio: "2026",
    tipo: "todos",
  })

  // Búsquedas auxiliares
  const abonadoDe = (id: string) => abonados.find((a) => a.id === id)
  const calleDe = (id: string) => calles.find((c) => c.id === id)
  const sectorDe = (calleId: string) => {
    const sectorId = calleDe(calleId)?.sectorId
    return sectores.find((s) => s.id === sectorId)
  }
  const tipoDe = (id: string) => tipos.find((t) => t.id === id)
  const conexionDe = (id: string) => conexiones.find((c) => c.id === id)

  // Tabla de abonados
  const abonadosFiltrados = abonados.filter(
    (a) =>
      (contiene(a.nombre, fAbonados.q) ||
        contiene(a.dni, fAbonados.q) ||
        contiene(a.telefono, fAbonados.q)) &&
      (fAbonados.estado === "todos" || (fAbonados.estado === "activo") === a.activo) &&
      (!fAbonados.tercera || a.terceraEdad)
  )

  // Tabla de conexiones
  const conexionesFiltradas = conexiones.filter((c) => {
    const calle = calleDe(c.calleId)
    return (
      (contiene(c.codigo, fConexiones.q) ||
        contiene(abonadoDe(c.abonadoId)?.nombre ?? "", fConexiones.q)) &&
      (fConexiones.estado === "todos" || c.estado === fConexiones.estado) &&
      (fConexiones.calle === "todas" || c.calleId === fConexiones.calle) &&
      (fConexiones.sector === "todos" ||
        (fConexiones.sector === SIN_SECTOR
          ? calle?.sectorId === null
          : calle?.sectorId === fConexiones.sector))
    )
  })
  const hayFiltrosConexion =
    JSON.stringify(fConexiones) !== JSON.stringify(FILTROS_CONEXION)

  // Talonarios
  const anios = [...new Set([2026, ...talonarios.map((t) => t.anio)])].sort((a, b) => b - a)
  const delAnio = talonarios.filter((t) => String(t.anio) === fTalonarios.anio)
  const talonariosFiltrados = delAnio.filter((t) => {
    const conexion = conexionDe(t.conexionId)
    return (
      (contiene(conexion?.codigo ?? "", fTalonarios.q) ||
        contiene(abonadoDe(conexion?.abonadoId ?? "")?.nombre ?? "", fTalonarios.q)) &&
      (fTalonarios.tipo === "todos" || t.tipo === fTalonarios.tipo)
    )
  })
  const contar = (tipo: TipoTalonario) => delAnio.filter((t) => t.tipo === tipo).length

  const siguienteCodigo = `A${String(
    Math.max(0, ...conexiones.map((c) => Number(c.codigo.slice(1)))) + 1
  ).padStart(4, "0")}`

  const abonadoSeleccionado = abonados.find((a) => a.id === drawer?.id) ?? null

  return (
    <div className="px-4 lg:px-6">
      <Tabs value={pestana} onValueChange={(v) => setPestana(v as Pestana)} className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="abonados">Abonados</TabsTrigger>
            <TabsTrigger value="conexiones">Conexiones</TabsTrigger>
            <TabsTrigger value="talonarios">Talonarios</TabsTrigger>
          </TabsList>
          <Button onClick={() => abrir(BOTON_NUEVO[pestana].drawer)}>
            <PlusIcon /> {BOTON_NUEVO[pestana].texto}
          </Button>
        </div>

        {/* Abonados */}
        <TabsContent value="abonados" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <InputGroup className="min-w-48 flex-1 sm:max-w-sm">
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                placeholder="Buscar por nombre, DNI o teléfono..."
                value={fAbonados.q}
                onChange={(e) => setFAbonados({ ...fAbonados, q: e.target.value })}
              />
            </InputGroup>
            <Select
              value={fAbonados.estado}
              onValueChange={(estado) => setFAbonados({ ...fAbonados, estado })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Estado: todos</SelectItem>
                <SelectItem value="activo">Activos</SelectItem>
                <SelectItem value="inactivo">Inactivos</SelectItem>
              </SelectContent>
            </Select>
            <Toggle
              variant="outline"
              pressed={fAbonados.tercera}
              onPressedChange={(tercera) => setFAbonados({ ...fAbonados, tercera })}
            >
              Tercera edad
            </Toggle>
            <span className="ml-auto text-sm text-muted-foreground">
              {abonadosFiltrados.length} abonados
            </span>
          </div>

          <Card className="py-0">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Abonado</TableHead>
                    <TableHead>
                      <span className="flex items-center gap-1">
                        DNI <LockIcon className="size-3" />
                      </span>
                    </TableHead>
                    <TableHead>
                      <span className="flex items-center gap-1">
                        Teléfono <LockIcon className="size-3" />
                      </span>
                    </TableHead>
                    <TableHead className="text-right">Conexiones</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {abonadosFiltrados.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarFallback>{iniciales(a.nombre)}</AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <span className="font-medium">{a.nombre}</span>
                            <span className="text-xs text-muted-foreground">
                              {a.terceraEdad
                                ? "Tercera edad"
                                : `Ficha creada ${fechaCorta(a.fichaCreada)}`}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{enmascararDni(a.dni)}</TableCell>
                      <TableCell>{enmascararTelefono(a.telefono)}</TableCell>
                      <TableCell className="text-right">{a.conexiones}</TableCell>
                      <TableCell>
                        <Badge variant={a.activo ? "default" : "secondary"}>
                          {a.activo ? "Activo" : "Inactivo"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={() => abrir("abonado-ver", a.id)}
                          >
                            <EyeIcon />
                            <span className="sr-only">Ver {a.nombre}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={() => abrir("abonado", a.id)}
                          >
                            <PencilIcon />
                            <span className="sr-only">Editar {a.nombre}</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Conexiones */}
        <TabsContent value="conexiones" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <InputGroup className="min-w-48 flex-1 sm:max-w-xs">
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                placeholder="Código o abonado..."
                value={fConexiones.q}
                onChange={(e) => setFConexiones({ ...fConexiones, q: e.target.value })}
              />
            </InputGroup>
            <Select
              value={fConexiones.estado}
              onValueChange={(estado) => setFConexiones({ ...fConexiones, estado })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Estado: todos</SelectItem>
                {ESTADOS_CONEXION.map((e) => (
                  <SelectItem key={e} value={e}>
                    {e}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={fConexiones.calle}
              onValueChange={(calle) => setFConexiones({ ...fConexiones, calle })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas las calles</SelectItem>
                {calles.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={fConexiones.sector}
              onValueChange={(sector) => setFConexiones({ ...fConexiones, sector })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los sectores</SelectItem>
                <SelectItem value={SIN_SECTOR}>Sin sector</SelectItem>
                {sectores.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hayFiltrosConexion && (
              <Button variant="link" onClick={() => setFConexiones(FILTROS_CONEXION)}>
                Limpiar
              </Button>
            )}
          </div>

          <Card className="py-0">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Abonado</TableHead>
                    <TableHead>Calle</TableHead>
                    <TableHead>Sector</TableHead>
                    <TableHead>Tarifa</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Saldo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {conexionesFiltradas.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>
                        <Button
                          variant="link"
                          className="h-auto p-0 font-semibold"
                          onClick={() => navigate(`/abonados/conexiones/${c.codigo}`)}
                        >
                          {c.codigo}
                        </Button>
                      </TableCell>
                      <TableCell>{abonadoDe(c.abonadoId)?.nombre}</TableCell>
                      <TableCell>{calleDe(c.calleId)?.nombre}</TableCell>
                      <TableCell>{sectorDe(c.calleId)?.nombre ?? "Sin sector"}</TableCell>
                      <TableCell>{tipoDe(c.tipoId)?.nombre}</TableCell>
                      <TableCell>
                        <Badge variant={BADGE_CONEXION[c.estado]}>{c.estado}</Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {c.estado === "En trámite" ? "—" : moneda(cuentaDe(c.id).saldo)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Talonarios */}
        <TabsContent value="talonarios" className="flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardDescription>Entregados en {fTalonarios.anio}</CardDescription>
                <CardTitle className="text-3xl tabular-nums">{contar("Entrega")}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Pendientes de entrega</CardDescription>
                <CardTitle className="text-3xl tabular-nums">{contar("Pendiente")}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Reposiciones {fTalonarios.anio}</CardDescription>
                <CardTitle className="text-3xl tabular-nums">{contar("Reposición")}</CardTitle>
              </CardHeader>
            </Card>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <InputGroup className="min-w-48 flex-1 sm:max-w-xs">
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                placeholder="Buscar por código o abonado..."
                value={fTalonarios.q}
                onChange={(e) => setFTalonarios({ ...fTalonarios, q: e.target.value })}
              />
            </InputGroup>
            <Select
              value={fTalonarios.anio}
              onValueChange={(anio) => setFTalonarios({ ...fTalonarios, anio })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {anios.map((a) => (
                  <SelectItem key={a} value={String(a)}>
                    Año: {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={fTalonarios.tipo}
              onValueChange={(tipo) => setFTalonarios({ ...fTalonarios, tipo })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Tipo: todos</SelectItem>
                {TIPOS_TALONARIO.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Card className="py-0">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Conexión</TableHead>
                    <TableHead>Abonado</TableHead>
                    <TableHead>Año</TableHead>
                    <TableHead>Entrega</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Observaciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {talonariosFiltrados.map((t) => {
                    const conexion = conexionDe(t.conexionId)
                    return (
                      <TableRow key={t.id}>
                        <TableCell>
                          {conexion && (
                            <Button
                              variant="link"
                              className="h-auto p-0 font-semibold"
                              onClick={() => navigate(`/abonados/conexiones/${conexion.codigo}`)}
                            >
                              {conexion.codigo}
                            </Button>
                          )}
                        </TableCell>
                        <TableCell>{abonadoDe(conexion?.abonadoId ?? "")?.nombre}</TableCell>
                        <TableCell>{t.anio}</TableCell>
                        <TableCell>{t.entrega ? fechaCorta(t.entrega) : "—"}</TableCell>
                        <TableCell>
                          <Badge variant={BADGE_TALONARIO[t.tipo]}>{t.tipo}</Badge>
                        </TableCell>
                        <TableCell>{t.observaciones || "—"}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {drawer && (
        <>
          <AbonadoDrawer
            key={`ab-${drawer.clave}`}
            open={drawerAbierto && drawer.tipo === "abonado"}
            onOpenChange={setDrawerAbierto}
            item={abonadoSeleccionado}
            onGuardar={guardarAbonado}
          />
          <AbonadoDetalleDrawer
            key={`abv-${drawer.clave}`}
            open={drawerAbierto && drawer.tipo === "abonado-ver"}
            onOpenChange={setDrawerAbierto}
            abonado={abonadoSeleccionado}
            conexiones={conexiones.filter((c) => c.abonadoId === abonadoSeleccionado?.id)}
            nombreTipo={(id) => tipoDe(id)?.nombre ?? "—"}
          />
          <ConexionDrawer
            key={`cx-${drawer.clave}`}
            open={drawerAbierto && drawer.tipo === "conexion"}
            onOpenChange={setDrawerAbierto}
            abonados={abonados.filter((a) => a.activo)}
            calles={calles.filter((c) => c.activa)}
            tipos={tipos.filter((t) => t.activo)}
            siguienteCodigo={siguienteCodigo}
            onGuardar={crearConexion}
          />
          <TalonarioDrawer
            key={`tal-${drawer.clave}`}
            open={drawerAbierto && drawer.tipo === "talonario"}
            onOpenChange={setDrawerAbierto}
            conexiones={conexiones}
            nombreAbonado={(c) => abonadoDe(c.abonadoId)?.nombre ?? ""}
            onGuardar={registrarTalonario}
          />
        </>
      )}
    </div>
  )
}
