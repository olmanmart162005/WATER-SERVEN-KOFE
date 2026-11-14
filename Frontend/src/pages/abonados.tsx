import * as React from "react"
import { EyeIcon, LockIcon, PencilIcon, PlusIcon, SearchIcon } from "lucide-react"
import { Link, useSearchParams } from "react-router"
import { toast } from "sonner"
import { AbonadoDetalleDrawer, AbonadoDrawer, ConexionDrawer } from "@/components/abonado-drawers"
import { useCatalogos } from "@/components/catalogos-provider"
import { useAuth } from "@/components/auth-provider"
import { FormDrawer } from "@/components/catalogo-drawers"
import { EstadoModulo } from "@/components/modulo-estado"
import { PiePaginacion } from "@/components/cobros/bloques"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useDebounced } from "@/hooks/use-debounced"
import { sinContenidoSchema, useMutacionOperacion, useOperacion } from "@/hooks/use-abonados-api"
import { enmascararDni, enmascararTelefono, iniciales } from "@/lib/abonados"
import { abonadoSchema, abonadosListaSchema, conexionesListaSchema, conexionDetalleSchema, ESTADO_CONEXION, type AbonadoApi, type AbonadoInput, type AbonadoUpdate, type ConexionApi } from "@/lib/modulos/contratos-operacion"
import { fechaCorta, lempiras } from "@/lib/modulos/formato"
import { VARIANTE_ESTADO_CONEXION } from "@/lib/modulos/etiquetas"
import { conexionTarifaDetalleSchema } from "@/lib/modulos/contratos"

function FilaConexion({ conexion }: { conexion: ConexionApi }) {
  const auth = useAuth()
  const catalogos = useCatalogos()
  const abonado = useOperacion("abonados.ver", `/abonados/${conexion.abonadoId}`, abonadoSchema)
  const detalle = useOperacion("conexiones.ver", `/conexiones/${conexion.conexionId}`, conexionDetalleSchema)
  const tarifa = useOperacion("catalogos.ver", `/conexiones-tarifa/${conexion.conexionId}`, conexionTarifaDetalleSchema)
  return <TableRow>
    <TableCell>
      <Button variant="link" className="h-auto p-0 font-semibold" asChild>
        <Link to={`/abonados/conexiones/${encodeURIComponent(conexion.codigo)}?junta=${auth.juntaId}`}>{conexion.codigo}</Link>
      </Button>
    </TableCell>
    <TableCell>{abonado.data?.nombreCompleto ?? abonado.error ?? `Abonado #${conexion.abonadoId}`}</TableCell>
    <TableCell>{catalogos.calles.find(c => Number(c.id) === conexion.calleId)?.nombre ?? "—"}</TableCell>
    <TableCell>{catalogos.sectores.find(s => Number(s.id) === conexion.sectorId)?.nombre ?? `Sector #${conexion.sectorId}`}</TableCell>
    <TableCell>{tarifa.data?.tipoTarifaNombre ?? tarifa.error ?? "—"}</TableCell>
    <TableCell>
      <Badge variant={VARIANTE_ESTADO_CONEXION[conexion.estado]}>{ESTADO_CONEXION[conexion.estado]}</Badge>
    </TableCell>
    <TableCell className="text-right tabular-nums">{detalle.data ? lempiras(detalle.data.saldoPendiente) : detalle.error ?? "—"}</TableCell>
  </TableRow>
}

function ListaConexiones() {
  const catalogos = useCatalogos()
  const [busqueda, setBusqueda] = React.useState("")
  const [estado, setEstado] = React.useState("todos")
  const [sector, setSector] = React.useState("todos")
  const [pagina, setPagina] = React.useState(0)
  const [porPagina, setPorPagina] = React.useState(8)
  const search = useDebounced(busqueda.trim(), 300)
  const lista = useOperacion("conexiones.ver", "/conexiones", conexionesListaSchema, {
    search: search || undefined, estado: estado === "todos" ? undefined : estado,
    sectorId: sector === "todos" ? undefined : Number(sector), limit: porPagina, offset: pagina * porPagina,
  })
  return <div className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center gap-2">
      <InputGroup className="min-w-48 flex-1 sm:max-w-xs">
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          aria-label="Buscar conexión"
          placeholder="Código o dirección..."
          value={busqueda}
          onChange={e => { setBusqueda(e.target.value); setPagina(0) }}
        />
      </InputGroup>
      <Select value={estado} onValueChange={value => { setEstado(value); setPagina(0) }}>
        <SelectTrigger aria-label="Estado de la conexión">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="todos">Estado: todos</SelectItem>{Object.entries(ESTADO_CONEXION).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectGroup>
        </SelectContent>
      </Select>
      <Select value={sector} onValueChange={value => { setSector(value); setPagina(0) }}>
        <SelectTrigger aria-label="Sector de la conexión">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="todos">Todos los sectores</SelectItem>{catalogos.sectores.map(s => <SelectItem key={s.id} value={s.id}>{s.nombre}</SelectItem>)}</SelectGroup>
        </SelectContent>
      </Select>
    </div>
    <EstadoModulo origen={lista.origen} error={lista.error} nombre="las conexiones" onReintentar={lista.reload}>
      {lista.data && <Card className="py-0">
        <CardContent className="p-0">
          <div aria-busy={lista.actualizando}>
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
              <TableBody>{lista.data.items.length === 0 && <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Ninguna conexión coincide con los filtros.</TableCell>
              </TableRow>}{lista.data.items.map(c => <FilaConexion key={c.conexionId} conexion={c} />)}</TableBody>
            </Table>
          </div>
          <PiePaginacion
            total={lista.data.total}
            pagina={pagina}
            porPagina={porPagina}
            nombre="conexiones"
            onPagina={setPagina}
            onPorPagina={setPorPagina}
          />
        </CardContent>
      </Card>}
    </EstadoModulo>
  </div>
}

export default function AbonadosPage() {
  const auth = useAuth()
  const [params, setParams] = useSearchParams()
  const pestana = ["conexiones", "talonarios"].includes(params.get("tab") ?? "") ? params.get("tab")! : "abonados"
  const [busqueda, setBusqueda] = React.useState("")
  const [estado, setEstado] = React.useState("todos")
  const [pagina, setPagina] = React.useState(0)
  const [porPagina, setPorPagina] = React.useState(8)
  const search = useDebounced(busqueda.trim(), 300)
  const lista = useOperacion("abonados.ver", pestana === "abonados" ? "/abonados" : null, abonadosListaSchema, {
    search: search || undefined, estado: estado === "todos" ? undefined : estado, limit: porPagina, offset: pagina * porPagina,
  })
  const mutar = useMutacionOperacion()
  const verId = Number(params.get("ver"))
  const [drawer, setDrawer] = React.useState<{ tipo: "editar" | "ver" | "estado" | "conexion"; item: AbonadoApi | null; id: number; clave: number } | null>(
    () => Number.isInteger(verId) && verId > 0 ? { tipo: "ver", item: null, id: verId, clave: 0 } : null,
  )
  const [abierto, setAbierto] = React.useState(Boolean(drawer))
  const abrir = (tipo: "editar" | "ver" | "estado" | "conexion", item: AbonadoApi | null = null) => {
    setDrawer(d => ({ tipo, item, id: item?.abonadoId ?? 0, clave: (d?.clave ?? 0) + 1 }))
    setAbierto(true)
  }
  async function guardar(input: AbonadoInput | AbonadoUpdate) {
    const item = drawer?.item
    if (item) {
      const cambios = Object.fromEntries(Object.entries(input).filter(([key, value]) => value !== undefined && value !== item[key as keyof AbonadoApi]))
      if (Object.keys(cambios).length === 0) return
      await mutar(`/abonados/${item.abonadoId}`, "PATCH", cambios, abonadoSchema)
    } else await mutar("/abonados", "POST", input, abonadoSchema)
    toast.success(item ? "Abonado actualizado" : "Abonado registrado")
  }
  function cambiarPestana(tab: string) {
    setParams(prev => { const next = new URLSearchParams(prev); next.set("tab", tab); next.delete("ver"); return next }, { replace: true })
  }
  return (
    <div className="px-4 lg:px-6">
      <Tabs value={pestana} onValueChange={cambiarPestana} className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="abonados">Abonados</TabsTrigger>
            <TabsTrigger value="conexiones">Conexiones</TabsTrigger>
            <TabsTrigger value="talonarios">Talonarios</TabsTrigger>
          </TabsList>
          {pestana === "abonados" && auth.can("abonados.crear") && <Button onClick={() => abrir("editar")}>
            <PlusIcon /> Nuevo abonado</Button>}
          {pestana === "conexiones" && auth.can("conexiones.crear") && <Button onClick={() => abrir("conexion")}>
            <PlusIcon /> Nueva conexión</Button>}
        </div>
        <TabsContent value="abonados" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <InputGroup className="min-w-48 flex-1 sm:max-w-sm">
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                aria-label="Buscar abonado"
                placeholder="Buscar por nombre o DNI..."
                value={busqueda}
                onChange={e => { setBusqueda(e.target.value); setPagina(0) }}
              />
            </InputGroup>
            <Select value={estado} onValueChange={value => { setEstado(value); setPagina(0) }}>
              <SelectTrigger aria-label="Estado del abonado">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="todos">Estado: todos</SelectItem>
                  <SelectItem value="activo">Activos</SelectItem>
                  <SelectItem value="inactivo">Inactivos</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            {lista.data && <span className="ml-auto text-sm text-muted-foreground">{lista.data.total} abonados</span>}
          </div>
          <EstadoModulo origen={lista.origen} error={lista.error} nombre="los abonados" onReintentar={lista.reload}>
            {lista.data && <Card className="py-0">
              <CardContent className="p-0">
                <div aria-busy={lista.actualizando}>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Abonado</TableHead>
                        <TableHead>
                          <span className="flex items-center gap-1">DNI <LockIcon className="size-3" />
                          </span>
                        </TableHead>
                        <TableHead>Teléfono</TableHead>
                        <TableHead>Conexiones</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead className="text-right">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lista.data.items.length === 0 && <TableRow>
                        <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">Ningún abonado coincide con los filtros.</TableCell>
                      </TableRow>}
                      {lista.data.items.map(a => <TableRow key={a.abonadoId}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarFallback>{iniciales(a.nombreCompleto)}</AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col">
                              <span className="font-medium">{a.nombreCompleto}</span>
                              <span className="text-xs text-muted-foreground">{a.terceraEdad ? "Tercera edad" : `Ficha creada ${fechaCorta(a.fechaRegistro.slice(0, 10))}`}</span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{enmascararDni(a.dni ?? "")}</TableCell>
                        <TableCell>{enmascararTelefono(a.telefono ?? "")}</TableCell>
                        <TableCell>
                          <span className="tabular-nums" aria-label={`Conexiones no canceladas ${a.conexiones}`}>{a.conexiones}</span>
                          <Button variant="link" onClick={() => abrir("ver", a)}>Ver conexiones</Button>
                        </TableCell>
                        <TableCell>
                          <Badge variant={a.estado === "activo" ? "default" : "secondary"}>{a.estado === "activo" ? "Activo" : "Inactivo"}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="size-8" onClick={() => abrir("ver", a)}>
                              <EyeIcon />
                              <span className="sr-only">Ver {a.nombreCompleto}</span>
                            </Button>
                            {auth.can("abonados.editar") && <>
                              <Button variant="ghost" size="icon" className="size-8" onClick={() => abrir("editar", a)}>
                                <PencilIcon />
                                <span className="sr-only">Editar {a.nombreCompleto}</span>
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => abrir("estado", a)}>{a.estado === "activo" ? "Desactivar" : "Activar"} {a.nombreCompleto}</Button></>}
                          </div>
                        </TableCell>
                      </TableRow>)}
                    </TableBody>
                  </Table>
                </div>
                <PiePaginacion
                  total={lista.data.total}
                  pagina={pagina}
                  porPagina={porPagina}
                  nombre="abonados"
                  onPagina={setPagina}
                  onPorPagina={setPorPagina}
                />
              </CardContent>
            </Card>}
          </EstadoModulo>
        </TabsContent>
        <TabsContent value="conexiones">
          <ListaConexiones />
        </TabsContent>
        <TabsContent value="talonarios">
          <EstadoModulo origen="no-disponible" error={null} nombre="Esta sección" onReintentar={() => { }}>{null}</EstadoModulo>
        </TabsContent>
      </Tabs>
      {drawer?.tipo === "editar" && <AbonadoDrawer
        key={drawer.clave}
        open={abierto}
        onOpenChange={setAbierto}
        item={drawer.item}
        onGuardar={guardar}
      />}
      {drawer?.tipo === "ver" && <AbonadoDetalleDrawer key={drawer.clave} open={abierto} onOpenChange={setAbierto} abonadoId={drawer.id} />}
      {drawer?.tipo === "conexion" && <ConexionDrawer key={drawer.clave} open={abierto} onOpenChange={setAbierto} />}
      {drawer?.tipo === "estado" && drawer.item && <FormDrawer
        key={drawer.clave}
        open={abierto}
        onOpenChange={setAbierto}

        titulo={`${drawer.item.estado === "activo" ? "Desactivar" : "Activar"} abonado`}
        descripcion={drawer.item.nombreCompleto}

        etiquetaGuardar="Confirmar estado"
        valido={auth.can("abonados.editar")}
        onSubmit={async () => {
          await mutar(`/abonados/${drawer.item!.abonadoId}/estado`, "PATCH", { activo: drawer.item!.estado !== "activo" }, sinContenidoSchema)
          toast.success("Estado del abonado actualizado")
        }}
      >
        <p>El cambio se guardará para este abonado.</p>
      </FormDrawer>}
    </div>
  )
}
