import * as React from "react"
import { CalendarIcon, DownloadIcon, SearchIcon } from "lucide-react"
import type { DateRange } from "react-day-picker"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent } from "@/components/ui/card"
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
import { useBitacora } from "@/components/bitacora-provider"
import { type AccionBitacora, type RegistroBitacora } from "@/lib/bitacora"

type Filtros = {
  rango: DateRange | undefined
  usuario: string
  accion: string
  tabla: string
}

const FILTROS_INICIALES: Filtros = {
  rango: { from: new Date(2026, 9, 1), to: new Date() },
  usuario: "todos",
  accion: "todas",
  tabla: "todas",
}

const dos = (n: number) => String(n).padStart(2, "0")
const formatoFecha = (d: Date) =>
  `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()}`
const formatoFechaHora = (d: Date) =>
  `${formatoFecha(d)} ${dos(d.getHours())}:${dos(d.getMinutes())}`

const BADGE_ACCION: Record<
  AccionBitacora,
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

function BadgeAccion({ accion }: { accion: AccionBitacora }) {
  const { variant, className } = BADGE_ACCION[accion]
  return (
    <Badge variant={variant} className={className}>
      {accion}
    </Badge>
  )
}

function exportarCsv(registros: RegistroBitacora[]) {
  const filas = [
    ["Fecha y hora", "Usuario", "Rol", "Acción", "Tabla", "Registro", "IP", "Detalle"],
    ...registros.map((r) => [
      formatoFechaHora(r.fecha),
      r.usuario,
      r.rol,
      r.accion,
      r.tabla ?? "",
      r.registro ?? "",
      r.ip,
      r.detalle.replaceAll("\n", " | "),
    ]),
  ]
  const csv = filas
    .map((f) => f.map((c) => `"${c.replaceAll('"', '""')}"`).join(","))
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
  const { registros: todos } = useBitacora()
  const [borrador, setBorrador] = React.useState<Filtros>(FILTROS_INICIALES)
  const [aplicados, setAplicados] = React.useState<Filtros>(FILTROS_INICIALES)
  const [seleccionadoId, setSeleccionadoId] = React.useState<string | null>(null)
  const [drawerAbierto, setDrawerAbierto] = React.useState(false)

  const usuarios = [...new Set(todos.map((r) => r.usuario))]
  const acciones = [...new Set(todos.map((r) => r.accion))]
  const tablas = [
    ...new Set(todos.flatMap((r) => (r.tabla ? [r.tabla] : []))),
  ]

  const registros = todos.filter((r) => {
    const { rango, usuario, accion, tabla } = aplicados
    const desde = rango?.from
    const hasta = rango?.to ?? rango?.from
    const fin = hasta ? new Date(hasta.getTime() + 24 * 60 * 60 * 1000) : null
    return (
      (!desde || r.fecha >= desde) &&
      (!fin || r.fecha < fin) &&
      (usuario === "todos" || r.usuario === usuario) &&
      (accion === "todas" || r.accion === accion) &&
      (tabla === "todas" || r.tabla === tabla)
    )
  }).sort((a, b) => b.fecha.getTime() - a.fecha.getTime())

  const seleccionado =
    todos.find((r) => r.id === seleccionadoId) ?? null

  const textoRango = borrador.rango?.from
    ? `${formatoFecha(borrador.rango.from)} – ${formatoFecha(
        borrador.rango.to ?? borrador.rango.from
      )}`
    : "Selecciona un rango"

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="font-normal">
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

        <Select
          value={borrador.usuario}
          onValueChange={(usuario) => setBorrador((f) => ({ ...f, usuario }))}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los usuarios</SelectItem>
            {usuarios.map((u) => (
              <SelectItem key={u} value={u}>
                {u}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={borrador.accion}
          onValueChange={(accion) => setBorrador((f) => ({ ...f, accion }))}
        >
          <SelectTrigger>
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
          <SelectTrigger>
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

        <Button onClick={() => setAplicados(borrador)}>
          <SearchIcon /> Filtrar
        </Button>
        <Button
          variant="outline"
          className="ml-auto"
          onClick={() => exportarCsv(registros)}
          disabled={registros.length === 0}
        >
          <DownloadIcon /> Exportar
        </Button>
      </div>

      <Card className="py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha y hora</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Acción</TableHead>
                <TableHead>Tabla</TableHead>
                <TableHead>Reg.</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {registros.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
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
        </CardContent>
      </Card>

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
                  ["Usuario", `${seleccionado.usuario} · ${seleccionado.rol}`],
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
