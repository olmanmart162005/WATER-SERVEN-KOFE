import * as React from "react"
import { CalendarIcon, PencilIcon, PlusIcon, PowerIcon, SearchIcon } from "lucide-react"

import {
  CalleDrawer,
  SectorDrawer,
  TarifaDrawer,
  TipoDrawer,
} from "@/components/catalogo-drawers"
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
  diaAnterior,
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

const upsert = <T extends { id: string }>(lista: T[], item: T) =>
  lista.some((x) => x.id === item.id)
    ? lista.map((x) => (x.id === item.id ? item : x))
    : [...lista, item]

function Acciones({
  etiqueta,
  activo,
  onEditar,
  onAlternar,
}: {
  etiqueta: string
  activo: boolean
  onEditar: () => void
  onAlternar: () => void
}) {
  return (
    <div className="flex justify-end gap-1">
      <Button variant="ghost" size="icon" className="size-8" onClick={onEditar}>
        <PencilIcon />
        <span className="sr-only">Editar {etiqueta}</span>
      </Button>
      <Button variant="ghost" size="icon" className="size-8" onClick={onAlternar}>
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
  const { sectores, setSectores, calles, setCalles, tipos, setTipos, tarifas, setTarifas } =
    useCatalogos()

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
  const [tipoElegidoId, setTipoElegidoId] = React.useState("t1")
  const tipoElegido = tipos.find((t) => t.id === tipoElegidoId) ?? tiposActivos[0]
  const historial = tarifas
    .filter((f) => f.tipoId === tipoElegido?.id)
    .sort((a, b) => b.desde.localeCompare(a.desde))
  const vigente = historial.find((f) => f.hasta === null)
  const tarifaVigenteDe = (tipoId: string) =>
    tarifas.find((f) => f.tipoId === tipoId && f.hasta === null)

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
    <div className="px-4 lg:px-6">
      <Tabs value={pestana} onValueChange={(v) => setPestana(v as Pestana)} className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="sectores">Sectores</TabsTrigger>
            <TabsTrigger value="calles">Calles</TabsTrigger>
            <TabsTrigger value="tipos">Tipos de tarifa</TabsTrigger>
            <TabsTrigger value="tarifas">Tarifas</TabsTrigger>
          </TabsList>
          <Button onClick={() => abrir(pestana)}>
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
                    <TableHead className="text-right">Conexiones</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sectoresFiltrados.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.nombre}</TableCell>
                      <TableCell className="text-right">{s.calles}</TableCell>
                      <TableCell className="text-right">{s.conexiones}</TableCell>
                      <TableCell>
                        <Badge variant={s.activo ? "default" : "secondary"}>
                          {s.activo ? "Activo" : "Inactivo"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Acciones
                          etiqueta={s.nombre}
                          activo={s.activo}
                          onEditar={() => abrir("sectores", s.id)}
                          onAlternar={() =>
                            setSectores((prev) => upsert(prev, { ...s, activo: !s.activo }))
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
                    <TableHead className="text-right">Conexiones</TableHead>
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
                      <TableCell className="text-right">{c.conexiones}</TableCell>
                      <TableCell>
                        <Badge variant={c.activa ? "default" : "secondary"}>
                          {c.activa ? "Activa" : "Inactiva"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Acciones
                          etiqueta={c.nombre}
                          activo={c.activa}
                          onEditar={() => abrir("calles", c.id)}
                          onAlternar={() =>
                            setCalles((prev) => upsert(prev, { ...c, activa: !c.activa }))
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
                    <TableHead className="text-right">Conexiones</TableHead>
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
                        <TableCell className="text-right">{t.conexiones}</TableCell>
                        <TableCell>
                          <Badge variant={t.activo ? "default" : "secondary"}>
                            {t.activo ? "Activo" : "Inactivo"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Acciones
                            etiqueta={t.nombre}
                            activo={t.activo}
                            onEditar={() => abrir("tipos", t.id)}
                            onAlternar={() =>
                              setTipos((prev) => upsert(prev, { ...t, activo: !t.activo }))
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
                          <Badge variant={f.hasta === null ? "default" : "secondary"}>
                            {f.hasta === null ? "Vigente" : "Cerrada"}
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
            onGuardar={(s) => setSectores((prev) => upsert(prev, s))}
          />
          <CalleDrawer
            key={`calle-${drawer.clave}`}
            open={drawerAbierto && drawer.tipo === "calles"}
            onOpenChange={setDrawerAbierto}
            item={editando.calle}
            sectores={sectores}
            onGuardar={(c) => setCalles((prev) => upsert(prev, c))}
          />
          <TipoDrawer
            key={`tipo-${drawer.clave}`}
            open={drawerAbierto && drawer.tipo === "tipos"}
            onOpenChange={setDrawerAbierto}
            item={editando.tipo}
            onGuardar={({ tipo, tarifaInicial }) => {
              setTipos((prev) => upsert(prev, tipo))
              if (tarifaInicial) setTarifas((prev) => [...prev, tarifaInicial])
            }}
          />
          <TarifaDrawer
            key={`tarifa-${drawer.clave}`}
            open={drawerAbierto && drawer.tipo === "tarifas"}
            onOpenChange={setDrawerAbierto}
            tipos={tiposActivos}
            tipoInicialId={tipoElegido?.id ?? ""}
            onGuardar={({ tipoId, monto, desde }) => {
              setTarifas((prev) => [
                ...prev.map((f) =>
                  f.tipoId === tipoId && f.hasta === null
                    ? { ...f, hasta: diaAnterior(desde) }
                    : f
                ),
                { id: crypto.randomUUID(), tipoId, monto, desde, hasta: null },
              ])
              setTipoElegidoId(tipoId)
            }}
          />
        </>
      )}
    </div>
  )
}
