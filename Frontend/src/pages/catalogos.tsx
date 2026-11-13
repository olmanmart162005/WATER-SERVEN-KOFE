import * as React from "react"
import { CalendarIcon, PencilIcon, PlusIcon, PowerIcon, SearchIcon } from "lucide-react"

import {
  CalleDrawer,
  SectorDrawer,
  TarifaDrawer,
  TipoDrawer,
} from "@/components/catalogo-drawers"
import { useAuth } from "@/components/auth-provider"
import { vigenteEn, hoyLocal } from "@/lib/operaciones-api"
import { useCatalogos } from "@/components/catalogos-provider"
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
import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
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
import {
  SIN_SECTOR,
  fechaCorta,
  moneda,
} from "@/lib/catalogos"

type Pestana = "sectores" | "calles" | "tipos" | "tarifas"

const BOTON_NUEVO: Record<Pestana, string> = {
  sectores: "Nuevo sector",
  calles: "Nueva calle",
  tipos: "Nuevo tipo",
  tarifas: "Nueva tarifa",
}

function Acciones({
  etiqueta,
  activo,
  onEditar,
  onAlternar,
  disabled = false,
}: {
  etiqueta: string
  activo: boolean
  onEditar: () => void
  onAlternar: () => void
  disabled?: boolean
}) {
  return (
    <div className="flex justify-end gap-1">
      <Button variant="ghost" size="icon" className="size-8" disabled={disabled} onClick={onEditar}>
        <PencilIcon />
        <span className="sr-only">Editar {etiqueta}</span>
      </Button>
      <Button variant="ghost" size="icon" className="size-8" disabled={disabled} onClick={onAlternar}>
        <PowerIcon />
        <span className="sr-only">
          {activo ? "Desactivar" : "Activar"} {etiqueta}
        </span>
      </Button>
    </div>
  )
}

function FiltroEstado({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="todos">Estado: todos</SelectItem>
        <SelectItem value="activo">Activos</SelectItem>
        <SelectItem value="inactivo">Inactivos</SelectItem>
      </SelectContent>
    </Select>
  )
}

function Buscador({
  placeholder,
  value,
  onChange,
}: {
  placeholder: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <InputGroup className="min-w-48 flex-1 sm:max-w-xs">
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </InputGroup>
  )
}

const coincide = (texto: string, busqueda: string) =>
  texto.toLowerCase().includes(busqueda.toLowerCase())

const pasaEstado = (activo: boolean, estado: string) =>
  estado === "todos" || (estado === "activo") === activo

export default function CatalogosPage() {
  const [pestana, setPestana] = React.useState<Pestana>("sectores")
  const auth = useAuth()
  const [today] = React.useState(hoyLocal)
  const { sectores, calles, tipos, tarifas, loading, error, reload, guardarSector, guardarCalle, guardarTipo, guardarTarifa, estado: guardarEstado } = useCatalogos()
  const [busy, setBusy] = React.useState(false)
  const [message, setMessage] = React.useState<string | null>(null)
  const [mutationError, setMutationError] = React.useState<string | null>(null)
  const canEdit = auth.can("catalogos.editar")
  async function changeState(recurso: "sectores"|"calles"|"tipos-tarifa", id: string, activo: boolean) {
    if (busy) return
    setBusy(true); setMutationError(null); setMessage(null)
    try { await guardarEstado(recurso,id,activo); setMessage("Estado actualizado") }
    catch(reason) { setMutationError((reason as Error).message) }
    finally { setBusy(false) }
  }
  async function saved(work: () => Promise<void>) { setMessage(null); await work(); setMessage("Cambios guardados") }

  // Drawer abierto: cuál, qué elemento edita y una clave para remontar el formulario
  const [drawer, setDrawer] = React.useState<{
    tipo: Pestana
    id: string | null
    clave: number
  } | null>(null)
  const [drawerAbierto, setDrawerAbierto] = React.useState(false)
  const abrir = (tipo: Pestana, id: string | null = null) => {
    setDrawer((d) => ({ tipo, id, clave: (d?.clave ?? 0) + 1 }))
    setDrawerAbierto(true)
  }

  const [busqueda, setBusqueda] = React.useState({ sectores: "", calles: "", tipos: "" })
  const [estado, setEstado] = React.useState({ sectores: "todos", calles: "todos", tipos: "todos" })
  const [filtroSector, setFiltroSector] = React.useState("todos")

  const tiposActivos = tipos.filter((t) => t.activo)
  const [tipoElegidoId, setTipoElegidoId] = React.useState("")
  const tipoElegido = tipos.find((t) => t.id === tipoElegidoId) ?? tiposActivos[0]
  const historial = tarifas
    .filter((f) => f.tipoId === tipoElegido?.id)
    .sort((a, b) => b.desde.localeCompare(a.desde))
  const vigente = historial.find((f) => vigenteEn(f.desde, f.hasta, today))
  const tarifaVigenteDe = (tipoId: string) =>
    tarifas.find((f) => f.tipoId === tipoId && vigenteEn(f.desde, f.hasta, today))

  const nombreSector = (id: string | null) =>
    sectores.find((s) => s.id === id)?.nombre ?? null

  const sectoresFiltrados = sectores.filter(
    (s) => coincide(s.nombre, busqueda.sectores) && pasaEstado(s.activo, estado.sectores)
  )
  const callesFiltradas = calles.filter(
    (c) =>
      coincide(c.nombre, busqueda.calles) &&
      pasaEstado(c.activa, estado.calles) &&
      (filtroSector === "todos" ||
        (filtroSector === SIN_SECTOR ? c.sectorId === null : c.sectorId === filtroSector))
  )
  const tiposFiltrados = tipos.filter(
    (t) => coincide(t.nombre, busqueda.tipos) && pasaEstado(t.activo, estado.tipos)
  )

  const editando = {
    sector: sectores.find((s) => s.id === drawer?.id) ?? null,
    calle: calles.find((c) => c.id === drawer?.id) ?? null,
    tipo: tipos.find((t) => t.id === drawer?.id) ?? null,
  }

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      {(error || mutationError) && <p role="alert" className="text-destructive">{error || mutationError}</p>}
      {error && <Button variant="outline" onClick={reload}>Reintentar catálogos</Button>}
      {message && <p role="status" className="text-success">{message}</p>}
      {loading && <p role="status">Cargando catálogos…</p>}
      {!loading && !error && sectores.length === 0 && calles.length === 0 && tipos.length === 0 && <p>No hay catálogos registrados en esta junta.</p>}
      {!loading && !error && <>
      <Tabs value={pestana} onValueChange={(v) => setPestana(v as Pestana)} className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="sectores">Sectores</TabsTrigger>
            <TabsTrigger value="calles">Calles</TabsTrigger>
            <TabsTrigger value="tipos">Tipos de tarifa</TabsTrigger>
            <TabsTrigger value="tarifas">Tarifas</TabsTrigger>
          </TabsList>
          <Button disabled={!canEdit || busy} onClick={() => abrir(pestana)}>
            <PlusIcon /> {BOTON_NUEVO[pestana]}
          </Button>
        </div>

        {/* Sectores */}
        <TabsContent value="sectores" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Buscador
              placeholder="Buscar sector..."
              value={busqueda.sectores}
              onChange={(v) => setBusqueda({ ...busqueda, sectores: v })}
            />
            <FiltroEstado
              value={estado.sectores}
              onChange={(v) => setEstado({ ...estado, sectores: v })}
            />
            <span className="ml-auto text-sm text-muted-foreground">
              {sectoresFiltrados.length} sectores
            </span>
          </div>
          <Card className="py-0">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sector</TableHead>
                    <TableHead className="text-right">Calles</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sectoresFiltrados.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.nombre}</TableCell>
                      <TableCell className="text-right">{s.calles}</TableCell>
                      <TableCell>
                        <Badge variant={s.activo ? "default" : "secondary"}>
                          {s.activo ? "Activo" : "Inactivo"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Acciones disabled={!canEdit || busy}
                          etiqueta={s.nombre}
                          activo={s.activo}
                          onEditar={() => abrir("sectores", s.id)}
                          onAlternar={() =>
                            void changeState("sectores", s.id, !s.activo)
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Calles */}
        <TabsContent value="calles" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Buscador
              placeholder="Buscar calle..."
              value={busqueda.calles}
              onChange={(v) => setBusqueda({ ...busqueda, calles: v })}
            />
            <Select value={filtroSector} onValueChange={setFiltroSector}>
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
            <FiltroEstado
              value={estado.calles}
              onChange={(v) => setEstado({ ...estado, calles: v })}
            />
            <span className="ml-auto text-sm text-muted-foreground">
              {callesFiltradas.length} calles
            </span>
          </div>
          <Card className="py-0">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Calle</TableHead>
                    <TableHead>Sector</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {callesFiltradas.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.nombre}</TableCell>
                      <TableCell>
                        <Badge variant={c.sectorId ? "outline" : "secondary"}>
                          {nombreSector(c.sectorId) ?? "Sin sector"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={c.activa ? "default" : "secondary"}>
                          {c.activa ? "Activa" : "Inactiva"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Acciones disabled={!canEdit || busy}
                          etiqueta={c.nombre}
                          activo={c.activa}
                          onEditar={() => abrir("calles", c.id)}
                          onAlternar={() =>
                            void changeState("calles", c.id, !c.activa)
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tipos de tarifa */}
        <TabsContent value="tipos" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Buscador
              placeholder="Buscar tipo de tarifa..."
              value={busqueda.tipos}
              onChange={(v) => setBusqueda({ ...busqueda, tipos: v })}
            />
            <FiltroEstado
              value={estado.tipos}
              onChange={(v) => setEstado({ ...estado, tipos: v })}
            />
            <span className="ml-auto text-sm text-muted-foreground">
              {tiposFiltrados.length} tipos
            </span>
          </div>
          <Card className="py-0">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead>Tarifa vigente</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tiposFiltrados.map((t) => {
                    const f = tarifaVigenteDe(t.id)
                    return (
                      <TableRow key={t.id}>
                        <TableCell className="font-medium">{t.nombre}</TableCell>
                        <TableCell>{t.descripcion}</TableCell>
                        <TableCell>{f ? moneda(f.monto) : "—"}</TableCell>
                        <TableCell>
                          <Badge variant={t.activo ? "default" : "secondary"}>
                            {t.activo ? "Activo" : "Inactivo"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Acciones disabled={!canEdit || busy}
                            etiqueta={t.nombre}
                            activo={t.activo}
                            onEditar={() => abrir("tipos", t.id)}
                            onAlternar={() =>
                              void changeState("tipos-tarifa", t.id, !t.activo)
                            }
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tarifas */}
        <TabsContent value="tarifas" className="grid gap-4 lg:grid-cols-[20rem_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Tipo de tarifa</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup value={tipoElegido?.id} onValueChange={setTipoElegidoId}>
                {tiposActivos.map((t) => {
                  const f = tarifaVigenteDe(t.id)
                  return (
                    <FieldLabel key={t.id} htmlFor={`tipo-${t.id}`}>
                      <Field orientation="horizontal">
                        <FieldContent>
                          <FieldTitle>{t.nombre}</FieldTitle>
                          <FieldDescription>
                            {f ? `${moneda(f.monto)} / mes` : "Sin tarifa vigente"}
                          </FieldDescription>
                        </FieldContent>
                        <RadioGroupItem value={t.id} id={`tipo-${t.id}`} />
                      </Field>
                    </FieldLabel>
                  )
                })}
              </RadioGroup>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-4">
            <Card>
              <CardHeader>
                <CardDescription>Tarifa vigente · {tipoElegido?.nombre}</CardDescription>
                {vigente && (
                  <CardAction>
                    <Badge>Vigente</Badge>
                  </CardAction>
                )}
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {vigente ? (
                  <>
                    <p className="text-4xl font-bold tabular-nums">
                      {moneda(vigente.monto)}{" "}
                      <span className="text-base font-normal text-muted-foreground">
                        por mes
                      </span>
                    </p>
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CalendarIcon className="size-4" />
                      Desde {fechaCorta(vigente.desde)} · sin fecha final
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Este tipo no tiene una tarifa vigente.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="py-0">
              <CardHeader className="pt-6">
                <CardTitle>Historial de precios</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Monto mensual</TableHead>
                      <TableHead>Vigente desde</TableHead>
                      <TableHead>Vigente hasta</TableHead>
                      <TableHead>Estado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historial.map((f) => (
                      <TableRow key={f.id}>
                        <TableCell className="font-medium">{moneda(f.monto)}</TableCell>
                        <TableCell>{fechaCorta(f.desde)}</TableCell>
                        <TableCell>{f.hasta ? fechaCorta(f.hasta) : "—"}</TableCell>
                        <TableCell>
                          <Badge variant={vigenteEn(f.desde,f.hasta,today) ? "default" : "secondary"}>
                            {vigenteEn(f.desde,f.hasta,today) ? "Vigente" : f.desde > today ? "Programada" : "Cerrada"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {drawer && (
        <>
          <SectorDrawer
            key={`sector-${drawer.clave}`}
            open={drawerAbierto && drawer.tipo === "sectores"}
            onOpenChange={setDrawerAbierto}
            item={editando.sector}
            onGuardar={(s) => saved(() => guardarSector(s, drawer.id !== null))}
          />
          <CalleDrawer
            key={`calle-${drawer.clave}`}
            open={drawerAbierto && drawer.tipo === "calles"}
            onOpenChange={setDrawerAbierto}
            item={editando.calle}
            sectores={sectores}
            onGuardar={(c) => saved(() => guardarCalle(c, drawer.id !== null))}
          />
          <TipoDrawer
            key={`tipo-${drawer.clave}`}
            open={drawerAbierto && drawer.tipo === "tipos"}
            onOpenChange={setDrawerAbierto}
            item={editando.tipo}
            onGuardar={(value) => saved(() => guardarTipo(value, drawer.id !== null))}
          />
          <TarifaDrawer
            key={`tarifa-${drawer.clave}`}
            open={drawerAbierto && drawer.tipo === "tarifas"}
            onOpenChange={setDrawerAbierto}
            tipos={tiposActivos}
            tipoInicialId={tipoElegido?.id ?? ""}
            onGuardar={(value) => saved(async () => { await guardarTarifa(value); setTipoElegidoId(value.tipoId) })}
          />
        </>
      )}
      </>}
    </div>
  )
}
