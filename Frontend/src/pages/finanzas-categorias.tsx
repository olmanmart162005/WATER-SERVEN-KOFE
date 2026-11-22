import * as React from "react"
import { ArrowDownLeftIcon, ArrowUpRightIcon, CircleCheckIcon, CircleOffIcon, PencilIcon, PlusIcon, PowerIcon, SaveIcon, SearchIcon, SearchXIcon, TagsIcon } from "lucide-react"
import { avisarError, avisarExito } from "@/lib/avisar"

import { useAuth } from "@/components/auth-provider"
import { AccionesFila } from "@/components/acciones-fila"
import { filaClicable } from "@/lib/fila-clicable"
import { Indicador } from "@/components/cobros/bloques"
import { CategoriaDrawer } from "@/components/finanzas/saldo-categoria-drawers"
import { EstadoModulo } from "@/components/modulo-estado"
import { EstadoVacio } from "@/components/estado-vacio"
import { BandaFiltros } from "@/components/tabla/banda-filtros"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useCategorias, useMapeo } from "@/hooks/use-finanzas"
import { useAccionJunta } from "@/hooks/use-modulo"
import { api, jsonBody } from "@/lib/api"
import type { Categoria, TipoCargo } from "@/lib/modulos/contratos"
import { ETIQUETA_TIPO_CARGO } from "@/lib/modulos/etiquetas"

type Filtro = "todos" | "ingreso" | "egreso"
const TIPOS_CARGO = Object.keys(ETIQUETA_TIPO_CARGO) as TipoCargo[]

export default function FinanzasCategoriasPage() {
  const auth = useAuth()
  const esSuperadmin = Boolean(auth.session?.user.superadmin)
  const categorias = useCategorias()
  const mapeo = useMapeo()
  const ejecutar = useAccionJunta()
  const [filtro, setFiltro] = React.useState<Filtro>("todos")
  const [busqueda, setBusqueda] = React.useState("")
  const [soloActivas, setSoloActivas] = React.useState(false)
  const [drawer, setDrawer] = React.useState<{ categoria: Categoria | null; clave: number } | null>(null)
  const [abierto, setAbierto] = React.useState(false)
  const [eleccion, setEleccion] = React.useState<Partial<Record<TipoCargo, string>>>({})
  const [guardando, setGuardando] = React.useState(false)
  const [ocupada, setOcupada] = React.useState<number | null>(null)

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
        real: (base) => api(`${base}/categorias-financieras/${c.categoriaId}/estado`, { method: "PATCH", body: jsonBody({ activa }) }),
      })
      avisarExito(activa ? "Categoría activada" : "Categoría desactivada")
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
          real: (base) => api(`${base}/mapeo-cargo-categoria/${tipo}`, { method: "PUT", body: jsonBody({ categoriaId }) }),
        })
      }
      setEleccion({})
      avisarExito("Destino contable guardado")
    } catch (razon) {
      avisarError("No se pudo guardar el destino contable", razon)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Categorías y destino contable</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Catálogo de rubros de ingreso y gasto y el destino contable de cada tipo de cargo. Son <strong>globales</strong>: aplican a todas las juntas.
          </p>
        </div>
        {esSuperadmin && <Button onClick={() => abrir(null)}><PlusIcon /> Nueva categoría</Button>}
      </div>
      {!esSuperadmin && <p role="note" className="text-sm text-muted-foreground">Solo el superadmin puede crear o cambiar categorías y el destino contable. Tu cuenta puede consultarlos.</p>}

      <EstadoModulo origen={categorias.origen} error={categorias.error} nombre="las categorías financieras" onReintentar={categorias.reload}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Indicador titulo="Categorías" valor={String(lista.length)} detalle={`${lista.filter((c) => c.estado === "activo").length} activas`} icono={TagsIcon} />
          <Indicador titulo="De ingreso" valor={String(ingresos.length)} detalle="Fuentes de recaudación" icono={ArrowDownLeftIcon} />
          <Indicador titulo="De egreso" valor={String(lista.length - ingresos.length)} detalle="Destinos de gasto" icono={ArrowUpRightIcon} />
        </div>

        {/* Banda de filtrado con rayado, igual que en Administración. */}
        <BandaFiltros etiqueta="Filtros de categorías">
          <Tabs value={filtro} onValueChange={(v) => setFiltro(v as Filtro)}>
            <TabsList>
              <TabsTrigger value="todos">Todas</TabsTrigger><TabsTrigger value="ingreso">Ingresos</TabsTrigger><TabsTrigger value="egreso">Egresos</TabsTrigger>
            </TabsList>
          </Tabs>
          <InputGroup className="min-w-48 flex-1 bg-background sm:max-w-xs">
            <InputGroupAddon><SearchIcon aria-hidden="true" /></InputGroupAddon>
            <InputGroupInput aria-label="Buscar categoría" placeholder="Buscar categoría…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </InputGroup>
          <div className="flex items-center gap-2">
            <Checkbox id="solo-activas" className="bg-background" checked={soloActivas} onCheckedChange={(v) => setSoloActivas(v === true)} />
            <Label htmlFor="solo-activas">Solo activas</Label>
          </div>
        </BandaFiltros>

        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">
            Categorías <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{filtradas.length}</span>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead><TableHead>Tipo</TableHead><TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* El vacío va dentro de la tabla: la pantalla siempre muestra la tabla, también sin categorías. */}
              {filtradas.length === 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={4} className="p-0 whitespace-normal">
                    <EstadoVacio icono={SearchXIcon} titulo="Ninguna categoría coincide con los filtros." descripcion="Prueba con otra búsqueda, otro tipo o quita «Solo activas»." />
                  </TableCell>
                </TableRow>
              )}
              {filtradas.map((c) => (
                <TableRow key={c.categoriaId} {...(esSuperadmin ? filaClicable(() => abrir(c)) : {})} className={`${esSuperadmin ? filaClicable(() => undefined).className : ""} ${c.estado === "inactivo" ? "text-muted-foreground" : ""}`}>
                  <TableCell className="font-medium">{c.nombre}</TableCell>
                  <TableCell><Badge variant="outline">{c.tipo === "ingreso" ? "Ingreso" : "Egreso"}</Badge></TableCell>
                  <TableCell><Badge variant={c.estado === "activo" ? "default" : "secondary"} className="gap-1">{c.estado === "activo" ? <CircleCheckIcon aria-hidden="true" /> : <CircleOffIcon aria-hidden="true" />}{c.estado === "activo" ? "Activa" : "Inactiva"}</Badge></TableCell>
                  <TableCell className="text-right">
                    {esSuperadmin && (
                      <AccionesFila nombre={`la categoría ${c.nombre}`} deshabilitado={ocupada !== null} acciones={[
                        { etiqueta: "Editar categoría", icono: PencilIcon, onSelect: () => abrir(c) },
                        { etiqueta: c.estado === "activo" ? "Desactivar categoría" : "Activar categoría", icono: PowerIcon, onSelect: () => void alternar(c), separada: true },
                      ]} />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <section aria-labelledby="titulo-mapeo" className="overflow-hidden rounded-xl border bg-card">
          <div className="border-b px-4 py-3">
            <h2 id="titulo-mapeo" className="text-sm font-medium">Destino contable de los cargos</h2>
            <p className="text-xs text-muted-foreground">Cada pago genera sus ingresos en la categoría que corresponde al tipo de cargo que cubre.</p>
          </div>
          <div className="px-4 py-2">
            <EstadoModulo origen={mapeo.origen} error={mapeo.error} nombre="el destino contable" onReintentar={mapeo.reload}>
              <ul className="flex flex-col divide-y">
                {TIPOS_CARGO.map((tipo) => (
                  <li key={tipo} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <Label htmlFor={`mapeo-${tipo}`}>{ETIQUETA_TIPO_CARGO[tipo]}</Label>
                    <Select value={eleccion[tipo] ?? actual(tipo)} onValueChange={(v) => setEleccion((e) => ({ ...e, [tipo]: v }))} disabled={!esSuperadmin || guardando}>
                      <SelectTrigger id={`mapeo-${tipo}`} className="w-72"><SelectValue placeholder="Sin categoría" /></SelectTrigger>
                      <SelectContent>{opciones.map((c) => <SelectItem key={c.categoriaId} value={String(c.categoriaId)}>{c.nombre}</SelectItem>)}</SelectContent>
                    </Select>
                  </li>
                ))}
              </ul>
              {esSuperadmin && (
                <div className="-mx-4 mt-2 flex flex-wrap items-center justify-between gap-2 border-t px-4 pt-3 pb-1">
                  <p className="text-sm text-muted-foreground">Afecta a los ingresos de los pagos que se registren desde ahora.</p>
                  <div className="flex gap-2">
                    <Button variant="outline" disabled={cambios.length === 0 || guardando} onClick={() => setEleccion({})}>Restablecer</Button>
                    <Button disabled={cambios.length === 0 || guardando} onClick={() => void guardarMapeo()}><SaveIcon /> {guardando ? "Guardando…" : "Guardar destino contable"}</Button>
                  </div>
                </div>
              )}
            </EstadoModulo>
          </div>
        </section>
      </EstadoModulo>

      {drawer && <CategoriaDrawer key={drawer.clave} open={abierto} onOpenChange={setAbierto} categoria={drawer.categoria} />}
    </div>
  )
}
