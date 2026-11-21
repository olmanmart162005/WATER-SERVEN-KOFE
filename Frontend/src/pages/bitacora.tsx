import { FilasCargando } from "@/components/estados-carga"
import * as React from "react"
import { fechaHora12 } from "@/lib/hora-honduras"
import { CalendarIcon, DownloadIcon, ScrollTextIcon, SearchIcon } from "lucide-react"
import type { DateRange } from "react-day-picker"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { EstadoVacio } from "@/components/estado-vacio"
import { BandaFiltros } from "@/components/tabla/banda-filtros"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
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
import { useAuth } from "@/components/auth-provider"
import { useApiResource } from "@/hooks/use-api-resource"
import { Input } from "@/components/ui/input"
import type { ApiEvento } from "@/lib/operaciones-api"

type Filtros = {
  rango: DateRange | undefined
  usuario: string
  accion: string
  tabla: string
}

const FILTROS_INICIALES: Filtros = {
  rango: undefined,
  usuario: "",
  accion: "todas",
  tabla: "todas",
}

const dos = (n: number) => String(n).padStart(2, "0")
const formatoFecha = (d: Date) =>
  `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()}`
const formatoFechaHora = (d: Date) => fechaHora12(d)

const BADGE_ACCION: Record<
  string,
  { variant: React.ComponentProps<typeof Badge>["variant"]; className?: string }
> = {
  INSERT: { variant: "secondary" },
  UPDATE: { variant: "default" },
  ANULAR: { variant: "destructive" },
  SUSPENDER: {
    variant: "outline",
    className: "border-destructive text-destructive",
  },
  LOGIN: { variant: "outline" },
}

function BadgeAccion({ accion }: { accion: string }) {
  const { variant, className } = BADGE_ACCION[accion] ?? { variant: "outline" as const }
  return (
    <Badge variant={variant} className={className}>
      {accion}
    </Badge>
  )
}

type Evento = {id:string;fecha:Date;usuario:string;junta:string;accion:string;tabla:string|null;registro:string|null;ip:string;detalle:string}
function exportarCsv(registros: Evento[]) {
  const filas = [
    ["Fecha y hora", "Usuario", "Junta", "Acción", "Tabla", "Registro", "IP", "Detalle"],
    ...registros.map((r) => [
      formatoFechaHora(r.fecha),
      r.usuario,
      r.junta,
      r.accion,
      r.tabla ?? "",
      r.registro ?? "",
      r.ip,
      r.detalle.replaceAll("\n", " | "),
    ]),
  ]
  const csv = filas
    .map((f) => f.map((c) => `"${(/^[=+@\-\t\r\n]/.test(c)?"'"+c:c).replaceAll('"', '""')}"`).join(","))
    .join("\n")
  const url = URL.createObjectURL(
    new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" })
  )
  const a = document.createElement("a")
  a.href = url
  a.download = "bitacora.csv"
  a.click()
  URL.revokeObjectURL(url)
}

export default function BitacoraPage() {
  const auth = useAuth()
  const [offset,setOffset] = React.useState(0)
  const [borrador, setBorrador] = React.useState<Filtros>(FILTROS_INICIALES)
  const [aplicados, setAplicados] = React.useState<Filtros>(FILTROS_INICIALES)
  const [seleccionadoId, setSeleccionadoId] = React.useState<string | null>(null)
  const [drawerAbierto, setDrawerAbierto] = React.useState(false)

  const query = new URLSearchParams({limit:"26",offset:String(offset)})
  if(aplicados.usuario)query.set("usuarioId",aplicados.usuario)
  if(aplicados.accion!=="todas")query.set("accion",aplicados.accion)
  if(aplicados.tabla!=="todas")query.set("tabla",aplicados.tabla)
  if(aplicados.rango?.from)query.set("desde",aplicados.rango.from.toISOString())
  const hasta=aplicados.rango?.to??aplicados.rango?.from
  if(hasta){const fin=new Date(hasta);fin.setHours(23,59,59,999);query.set("hasta",fin.toISOString())}
  const path=auth.juntaId && auth.can("bitacora.ver")?`/juntas/${auth.juntaId}/bitacora?${query}`:null
  const resource=useApiResource<ApiEvento[]>(path,auth.identityKey)
  const todos:Evento[]=(resource.data??[]).slice(0,25).map(r=>({id:r.id,fecha:new Date(r.fecha.replace(" ","T").replace(/([+-]\d{2})$/,"$1:00")),usuario:r.usuarioId===null?"Sistema":`Usuario #${r.usuarioId}`,junta:r.juntaId===null?"—":String(r.juntaId),accion:r.accion,tabla:r.tabla,registro:r.registroId,ip:r.ipOrigen??"—",detalle:JSON.stringify(r.detalle,null,2)}))
  const acciones=["LOGIN","LOGOUT","REFRESH","REFRESH_REUTILIZADO","CAMBIO_PASSWORD","SOLICITUD_RECUPERACION","RESET_PASSWORD","CREAR_USUARIO","EDITAR_USUARIO","ESTADO_USUARIO","ASIGNAR_ROLES","CREAR_ROL","EDITAR_ROL","EDITAR_PERFIL","CREAR_JUNTA","EDITAR_JUNTA","ESTADO_JUNTA","CONFIGURAR_JUNTA","CREAR_SECTOR","EDITAR_SECTOR","ESTADO_SECTOR","CREAR_CALLE","EDITAR_CALLE","ESTADO_CALLE","CREAR_TIPO_TARIFA","EDITAR_TIPO_TARIFA","ESTADO_TIPO_TARIFA","CREAR_TARIFA","EDITAR_TARIFA","CONFIGURAR_DISTRIBUCION","CREAR_TURNO","EDITAR_TURNO","CANCELAR_TURNO","GENERAR_DISTRIBUCION"]
  const tablas=["usuarios","usuarios_roles","roles","juntas","sectores","calles","tipos_tarifa","tarifas","auth_sesiones","distribucion_programada"]
  const registros=todos

  const seleccionado =
    todos.find((r) => r.id === seleccionadoId) ?? null

  const textoRango = borrador.rango?.from
    ? `${formatoFecha(borrador.rango.from)} – ${formatoFecha(
        borrador.rango.to ?? borrador.rango.from
      )}`
    : "Selecciona un rango"

  const limpiar = () => { setBorrador(FILTROS_INICIALES); setAplicados(FILTROS_INICIALES); setOffset(0); setDrawerAbierto(false) }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <div className="space-y-1 pt-1"><h1 className="text-2xl font-semibold tracking-tight">Bitácora</h1><p className="text-sm text-muted-foreground">Eventos registrados en esta junta: quién hizo qué y cuándo.</p></div>
      {resource.error && <><p role="alert" className="text-destructive">{resource.error}</p><Button variant="outline" onClick={resource.reload}>Reintentar bitácora</Button></>}
      <BandaFiltros etiqueta="Filtrar bitácora">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="bg-background font-normal">
              <CalendarIcon /> {textoRango}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              numberOfMonths={2}
              defaultMonth={borrador.rango?.from}
              selected={borrador.rango}
              onSelect={(rango) => setBorrador((f) => ({ ...f, rango }))}
            />
          </PopoverContent>
        </Popover>

        <label htmlFor="bitacora-usuario" className="text-xs text-muted-foreground">Usuario (ID)</label><Input id="bitacora-usuario" className="w-32 bg-background" type="number" min={1} max={2147483647} value={borrador.usuario} placeholder="Todos" onChange={e=>setBorrador(f=>({...f,usuario:e.target.value}))}/>

        <Select
          value={borrador.accion}
          onValueChange={(accion) => setBorrador((f) => ({ ...f, accion }))}
        >
          <SelectTrigger aria-label="Acción de bitácora" className="w-48 bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas las acciones</SelectItem>
            {acciones.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={borrador.tabla}
          onValueChange={(tabla) => setBorrador((f) => ({ ...f, tabla }))}
        >
          <SelectTrigger aria-label="Tabla de bitácora" className="w-48 bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas las tablas</SelectItem>
            {tablas.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button disabled={resource.loading} onClick={() => {setAplicados({...borrador});setOffset(0);setDrawerAbierto(false);resource.reload()}}>
          <SearchIcon /> Filtrar
        </Button>
        <Button
          variant="outline"
          className="ml-auto"
          onClick={() => exportarCsv(registros)}
          disabled={registros.length === 0}
        >
          <DownloadIcon /> Exportar página
        </Button>
      </BandaFiltros>

      {!resource.loading && !resource.error && registros.length === 0 ? <EstadoVacio icono={ScrollTextIcon} titulo="No hay registros" descripcion="No hay eventos con esos filtros. Prueba con otro rango o quita algún filtro." accion={<Button variant="outline" onClick={limpiar}>Limpiar filtros</Button>} /> : <div className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">Registros <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{registros.length}</span></div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha y hora</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Junta (ID)</TableHead>
                <TableHead>Acción</TableHead>
                <TableHead>Tabla</TableHead>
                <TableHead>Reg.</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {resource.loading ? <FilasCargando nombre="bitácora" columnas={6} /> : resource.error ? <TableRow><TableCell colSpan={6}>No se pudo cargar la bitácora.</TableCell></TableRow> : registros.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-12 text-center text-muted-foreground"
                  >
                    No hay registros con esos filtros.
                  </TableCell>
                </TableRow>
              ) : (
                registros.map((r) => (
                  <TableRow
                    key={r.id}
                    onClick={() => {
                      setSeleccionadoId(r.id)
                      setDrawerAbierto(true)
                    }}
                    className="cursor-pointer"
                  >
                    <TableCell>{formatoFechaHora(r.fecha)}</TableCell>
                    <TableCell>{r.usuario}</TableCell>
                    <TableCell>{r.junta}</TableCell>
                    <TableCell>
                      <BadgeAccion accion={r.accion} />
                    </TableCell>
                    <TableCell>{r.tabla ?? "—"}</TableCell>
                    <TableCell>{r.registro ?? "—"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
      </div>}

      <div className="flex items-center justify-end gap-3"><Button variant="outline" disabled={resource.loading || offset===0} onClick={()=>{setOffset(Math.max(0,offset-25));setDrawerAbierto(false)}}>Anterior</Button><span>Página {Math.floor(offset/25)+1}</span><Button variant="outline" disabled={resource.loading || Boolean(resource.error) || (resource.data?.length??0)<=25} onClick={()=>{setOffset(offset+25);setDrawerAbierto(false)}}>Siguiente</Button></div>
      <Drawer open={drawerAbierto} onOpenChange={setDrawerAbierto} direction="right">
        <DrawerContent className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-md">
          <DrawerHeader>
            <DrawerTitle>Detalle del registro</DrawerTitle>
            <DrawerDescription>
              Información del evento registrado en la bitácora.
            </DrawerDescription>
          </DrawerHeader>
          {seleccionado && (
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
              <dl className="flex flex-col gap-3 text-sm">
                {[
                  ["Acción", <BadgeAccion key="a" accion={seleccionado.accion} />],
                  ["Tabla", seleccionado.tabla ?? "—"],
                  ["Registro", seleccionado.registro ?? "—"],
                  ["Usuario", seleccionado.usuario],
                  ["Junta (ID)", seleccionado.junta],
                  ["IP de origen", seleccionado.ip],
                  ["Fecha", formatoFechaHora(seleccionado.fecha)],
                ].map(([k, v]) => (
                  <div key={String(k)} className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
              <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs whitespace-pre-wrap">
                {seleccionado.detalle}
              </pre>
            </div>
          )}
          <DrawerFooter className="border-t">
            <Button variant="outline" onClick={() => setDrawerAbierto(false)}>
              Cerrar
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  )
}
