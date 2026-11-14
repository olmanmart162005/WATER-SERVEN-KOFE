import * as React from "react"
import { ArrowDownLeftIcon, ArrowUpRightIcon, PencilIcon, PlusIcon, PowerIcon, SaveIcon, TagsIcon } from "lucide-react"
import { avisarError, avisarExito } from "@/lib/avisar"

import { useAuth } from "@/components/auth-provider"
import { Buscador, Indicador } from "@/components/cobros/bloques"
import { DemoBadge } from "@/components/demo-badge"
import { CategoriaDrawer } from "@/components/finanzas/saldo-categoria-drawers"
import { EstadoModulo } from "@/components/modulo-estado"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useCategorias, useMapeo } from "@/hooks/use-finanzas"
import { useAccionJunta } from "@/hooks/use-modulo"
import { api, jsonBody } from "@/lib/api"
import { almacenDemo, demoOpsFinanzas } from "@/lib/demo/fuentes"
import type { Categoria, TipoCargo } from "@/lib/modulos/contratos"
import { ETIQUETA_TIPO_CARGO } from "@/lib/modulos/etiquetas"
import { avisarDemo } from "@/lib/modulos/fuente"

type Filtro = "todos" | "ingreso" | "egreso"
const TIPOS_CARGO = Object.keys(ETIQUETA_TIPO_CARGO) as TipoCargo[]

export default function FinanzasCategoriasPage() {
  const auth = useAuth()
  const esSuperadmin = Boolean(auth.session?.user.superadmin)
  const categorias = useCategorias()
  const mapeo = useMapeo()
  const ejecutar = useAccionJunta(almacenDemo)
  const [filtro, setFiltro] = React.useState<Filtro>("todos")
  const [busqueda, setBusqueda] = React.useState("")
  const [soloActivas, setSoloActivas] = React.useState(false)
  const [drawer, setDrawer] = React.useState<{ categoria: Categoria | null; clave: number } | null>(null)
  const [abierto, setAbierto] = React.useState(false)
  const [eleccion, setEleccion] = React.useState<Partial<Record<TipoCargo, string>>>({})
  const [guardando, setGuardando] = React.useState(false)
  const [ocupada, setOcupada] = React.useState<number | null>(null)
  const esDemo = categorias.esDemo || mapeo.esDemo

  const lista = React.useMemo(() => categorias.data ?? [], [categorias.data])
  const filtradas = lista
    .filter((c) => filtro === "todos" || c.tipo === filtro)
    .filter((c) => !soloActivas || c.estado === "activo")
    .filter((c) => !busqueda.trim() || c.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()))
  const ingresos = lista.filter((c) => c.tipo === "ingreso")
  const opciones = ingresos.filter((c) => c.estado === "activo")
  const actual = (tipo: TipoCargo) => String(mapeo.data?.find((m) => m.tipoCargo === tipo)?.categoriaId ?? "")
  const cambios = TIPOS_CARGO.filter((t) => eleccion[t] !== undefined && eleccion[t] !== actual(t))
  const abrir = (categoria: Categoria | null) => { setDrawer((d) => ({ categoria, clave: (d?.clave ?? 0) + 1 })); setAbierto(true) }

  async function alternar(c: Categoria) {
    if (ocupada !== null) return
    setOcupada(c.categoriaId)
    try {
      const activa = c.estado !== "activo"
      await ejecutar({
        esDemo: categorias.esDemo,
        real: (base) => api(`${base}/categorias-financieras/${c.categoriaId}/estado`, { method: "PATCH", body: jsonBody({ activa }) }),
        demo: (estado) => demoOpsFinanzas!.estadoCategoria(estado, c.categoriaId, activa),
      })
      if (categorias.esDemo) avisarDemo()
      else avisarExito(activa ? "Categoría activada" : "Categoría desactivada")
    } catch (razon) {
      avisarError("No se pudo cambiar la categoría", razon)
    } finally {
      setOcupada(null)
    }
  }

  async function guardarMapeo() {
    if (guardando || cambios.length === 0) return
    setGuardando(true)
    try {
      for (const tipo of cambios) {
        const categoriaId = Number(eleccion[tipo])
        await ejecutar({
          esDemo: mapeo.esDemo,
          real: (base) => api(`${base}/mapeo-cargo-categoria/${tipo}`, { method: "PUT", body: jsonBody({ categoriaId }) }),
          demo: (estado) => demoOpsFinanzas!.guardarMapeo(estado, tipo, categoriaId),
        })
      }
      setEleccion({})
      if (mapeo.esDemo) avisarDemo()
      else avisarExito("Mapeo guardado")
    } catch (razon) {
      avisarError("No se pudo guardar el mapeo", razon)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-muted-foreground">
          Catálogo de rubros de ingreso y gasto y el destino contable de cada tipo de cargo. Son <strong>globales</strong>: aplican a todas las juntas.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {esDemo && <DemoBadge />}
          {esSuperadmin && <Button onClick={() => abrir(null)}><PlusIcon /> Nueva categoría</Button>}
        </div>
      </div>
      {!esSuperadmin && <p role="note" className="text-sm text-muted-foreground">Solo el superadmin puede crear o cambiar categorías y el mapeo. Tu cuenta puede consultarlos.</p>}

      <EstadoModulo origen={categorias.origen} error={categorias.error} nombre="las categorías financieras" onReintentar={categorias.reload}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Indicador titulo="Categorías" valor={String(lista.length)} detalle={`${lista.filter((c) => c.estado === "activo").length} activas`} icono={TagsIcon} />
          <Indicador titulo="De ingreso" valor={String(ingresos.length)} detalle="Fuentes de recaudación" icono={ArrowDownLeftIcon} />
          <Indicador titulo="De egreso" valor={String(lista.length - ingresos.length)} detalle="Destinos de gasto" icono={ArrowUpRightIcon} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2" role="search" aria-label="Filtros de categorías">
          <Tabs value={filtro} onValueChange={(v) => setFiltro(v as Filtro)}>
            <TabsList>
              <TabsTrigger value="todos">Todas</TabsTrigger><TabsTrigger value="ingreso">Ingresos</TabsTrigger><TabsTrigger value="egreso">Egresos</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex flex-wrap items-center gap-3">
            <Buscador etiqueta="Buscar categoría" placeholder="Buscar categoría…" valor={busqueda} onCambio={setBusqueda} />
            <div className="flex items-center gap-2">
              <Checkbox id="solo-activas" checked={soloActivas} onCheckedChange={(v) => setSoloActivas(v === true)} />
              <Label htmlFor="solo-activas">Solo activas</Label>
            </div>
          </div>
        </div>

        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead><TableHead>Tipo</TableHead><TableHead>Estado</TableHead>
                <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtradas.length === 0 && <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">Ninguna categoría coincide con los filtros.</TableCell></TableRow>}
              {filtradas.map((c) => (
                <TableRow key={c.categoriaId} className={c.estado === "inactivo" ? "text-muted-foreground" : ""}>
                  <TableCell className="font-medium">{c.nombre}</TableCell>
                  <TableCell><Badge variant="outline">{c.tipo === "ingreso" ? "Ingreso" : "Egreso"}</Badge></TableCell>
                  <TableCell><Badge variant={c.estado === "activo" ? "default" : "secondary"}>{c.estado === "activo" ? "Activa" : "Inactiva"}</Badge></TableCell>
                  <TableCell className="text-right">
                    {esSuperadmin && (
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="size-8" onClick={() => abrir(c)}><PencilIcon /><span className="sr-only">Editar la categoría {c.nombre}</span></Button>
                        <Button variant="ghost" size="icon" className="size-8" disabled={ocupada !== null} onClick={() => void alternar(c)}>
                          <PowerIcon /><span className="sr-only">{c.estado === "activo" ? "Desactivar" : "Activar"} la categoría {c.nombre}</span>
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Mapeo de cargos a categorías de ingreso</CardTitle>
            <CardDescription>Cada pago genera sus ingresos en la categoría que corresponde al tipo de cargo que cubre.</CardDescription>
          </CardHeader>
          <CardContent>
            <EstadoModulo origen={mapeo.origen} error={mapeo.error} nombre="el mapeo contable" onReintentar={mapeo.reload}>
              <ul className="flex flex-col divide-y">
                {TIPOS_CARGO.map((tipo) => (
                  <li key={tipo} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <Label htmlFor={`mapeo-${tipo}`} className="text-base">{ETIQUETA_TIPO_CARGO[tipo]}</Label>
                    <Select value={eleccion[tipo] ?? actual(tipo)} onValueChange={(v) => setEleccion((e) => ({ ...e, [tipo]: v }))} disabled={!esSuperadmin || guardando}>
                      <SelectTrigger id={`mapeo-${tipo}`} className="w-72"><SelectValue placeholder="Sin categoría" /></SelectTrigger>
                      <SelectContent>{opciones.map((c) => <SelectItem key={c.categoriaId} value={String(c.categoriaId)}>{c.nombre}</SelectItem>)}</SelectContent>
                    </Select>
                  </li>
                ))}
              </ul>
              {esSuperadmin && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">Afecta a los ingresos de los pagos que se registren desde ahora.</p>
                  <div className="flex gap-2">
                    <Button variant="outline" disabled={cambios.length === 0 || guardando} onClick={() => setEleccion({})}>Restablecer</Button>
                    <Button disabled={cambios.length === 0 || guardando} onClick={() => void guardarMapeo()}><SaveIcon /> {guardando ? "Guardando…" : "Guardar mapeo"}</Button>
                  </div>
                </div>
              )}
            </EstadoModulo>
          </CardContent>
        </Card>
      </EstadoModulo>

      {drawer && <CategoriaDrawer key={drawer.clave} open={abierto} onOpenChange={setAbierto} categoria={drawer.categoria} esDemo={categorias.esDemo} />}
    </div>
  )
}
