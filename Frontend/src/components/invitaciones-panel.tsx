import { useMemo, useState } from "react"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { ArrowDownUpIcon, BanIcon, CheckCheckIcon, ChevronLeftIcon, ClockIcon, CopyIcon, InboxIcon, ListFilterIcon, MailPlusIcon, SearchIcon, SendIcon } from "lucide-react"

import { fechaHoraLarga12 } from "@/lib/hora-honduras"
import { avisar } from "@/lib/avisar"
import { EstadoVacio } from "@/components/estado-vacio"
import { DemoBadge } from "@/components/demo-badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { ApiRole } from "@/lib/api"
import { cn } from "@/lib/utils"

/**
 * DATOS DE DEMOSTRACIÓN. Las invitaciones aún no existen en el Backend (solicitud
 * `docs/solicitudes/backend/2026-11-13T12-55-33-invitaciones-de-usuarios.md`). Todo vive en
 * memoria y se pierde al recargar; solo se muestra en desarrollo.
 * Diseño: bloque «email-application-01» de shadcn studio (navegación | lista | detalle),
 * con paneles fijos (sin la dependencia de paneles redimensionables).
 */
type Estado = "pendiente" | "aceptada" | "vencida" | "revocada"
type Invitacion = { id: number; email: string; roleIds: number[]; estado: Estado; creadaEn: string; expiraEn: string; invitadaPor: string; envios: number; mensaje: string }
type Orden = "defecto" | "recientes" | "antiguas"

// Fecha de referencia fija de la demostración (los datos de ejemplo son de esta fecha).
const AHORA = new Date("2026-11-13T13:30:00-06:00")
const SEMILLA: Invitacion[] = [
  { id: 1, email: "carlos.mejia@lasfuentes.example", roleIds: [], estado: "pendiente", creadaEn: "2026-11-12T09:15:00-06:00", expiraEn: "2026-11-19T09:15:00-06:00", invitadaPor: "María Fernanda Reyes", envios: 1, mensaje: "Carlos, te sumamos al equipo de la junta para llevar la caja." },
  { id: 2, email: "sandra.lopez@lasfuentes.example", roleIds: [], estado: "pendiente", creadaEn: "2026-11-09T16:40:00-06:00", expiraEn: "2026-11-16T16:40:00-06:00", invitadaPor: "María Fernanda Reyes", envios: 2, mensaje: "" },
  { id: 3, email: "jorge.canales@lasfuentes.example", roleIds: [], estado: "aceptada", creadaEn: "2026-11-02T10:05:00-06:00", expiraEn: "2026-11-09T10:05:00-06:00", invitadaPor: "María Fernanda Reyes", envios: 1, mensaje: "Bienvenido, Jorge." },
  { id: 4, email: "elena.soto@lasfuentes.example", roleIds: [], estado: "vencida", creadaEn: "2026-10-20T11:30:00-06:00", expiraEn: "2026-10-27T11:30:00-06:00", invitadaPor: "María Fernanda Reyes", envios: 1, mensaje: "" },
  { id: 5, email: "pedro.vallejo@lasfuentes.example", roleIds: [], estado: "revocada", creadaEn: "2026-10-28T14:00:00-06:00", expiraEn: "2026-11-04T14:00:00-06:00", invitadaPor: "María Fernanda Reyes", envios: 1, mensaje: "" },
]
const ETIQUETA: Record<Estado, string> = { pendiente: "Pendiente", aceptada: "Aceptada", vencida: "Vencida", revocada: "Revocada" }
const ICONO = { pendiente: ClockIcon, aceptada: CheckCheckIcon, vencida: ClockIcon, revocada: BanIcon } as const
const COLORES = ["bg-violet-500", "bg-teal-500", "bg-orange-500", "bg-lime-500", "bg-pink-500"]

const iniciales = (email: string) => email.split("@")[0].split(/[._-]/).map((p) => p[0]).slice(0, 2).join("").toUpperCase()
const fechaCorta = (iso: string) => format(new Date(iso), "d MMM", { locale: es })
const fechaLarga = (iso: string) => fechaHoraLarga12(iso)

function InvitacionForm({ roles, onEnviar, onCancel }: { roles: ApiRole[]; onEnviar: (email: string, roleIds: number[], dias: number, mensaje: string) => void; onCancel: () => void }) {
  const [email, setEmail] = useState("")
  const [roleIds, setRoleIds] = useState<number[]>([])
  const [mensaje, setMensaje] = useState("")
  const [dias, setDias] = useState("7")
  const valid = /^\S+@\S+\.\S+$/.test(email) && roleIds.length > 0
  return <form className="flex min-h-0 flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); if (valid) onEnviar(email.trim().toLowerCase(), roleIds, Number(dias), mensaje.trim()) }}>
    <div className="flex-1 overflow-y-auto px-4 pb-4"><FieldGroup>
      <Field><FieldLabel htmlFor="inv-correo">Correo de la persona</FieldLabel><Input id="inv-correo" type="email" required maxLength={120} autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} /><FieldDescription>Recibirá un enlace para crear su cuenta y elegir su propia contraseña.</FieldDescription></Field>
      <Field><FieldLabel>Roles en esta junta</FieldLabel>{roles.length ? roles.map((role) => <label key={role.id} className="flex items-center gap-3 rounded-md border p-3"><Checkbox checked={roleIds.includes(role.id)} onCheckedChange={(c) => setRoleIds((prev) => c ? [...prev, role.id] : prev.filter((id) => id !== role.id))} /><span className="text-sm font-medium">{role.name}</span></label>) : <p className="text-sm text-muted-foreground">No hay roles activos para asignar.</p>}</Field>
      <Field><FieldLabel htmlFor="inv-dias">Vigencia del enlace</FieldLabel><Select value={dias} onValueChange={setDias}><SelectTrigger id="inv-dias" className="w-full"><SelectValue /></SelectTrigger><SelectContent>{["3", "7", "14", "30"].map((d) => <SelectItem key={d} value={d}>{d} días</SelectItem>)}</SelectContent></Select></Field>
      <Field><FieldLabel htmlFor="inv-mensaje">Mensaje (opcional)</FieldLabel><Textarea id="inv-mensaje" maxLength={300} value={mensaje} onChange={(e) => setMensaje(e.target.value)} /><FieldDescription>{mensaje.length}/300</FieldDescription></Field>
    </FieldGroup></div>
    <DrawerFooter className="flex-row justify-between border-t"><Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={!valid}><SendIcon />Enviar invitación</Button></DrawerFooter>
  </form>
}

function ItemLista({ inv, seleccionada, onClick, colorDe }: { inv: Invitacion; seleccionada: boolean; onClick: () => void; colorDe: (id: number) => string }) {
  const sinResponder = inv.estado === "pendiente"
  return <button type="button" onClick={onClick} aria-current={seleccionada ? "true" : undefined} className={cn("relative flex w-full items-start gap-3 rounded-md border border-transparent p-3 text-left text-sm transition-colors", seleccionada ? "border-border bg-accent" : "hover:bg-muted/40")}>
    <Avatar className="size-10 shrink-0"><AvatarFallback>{iniciales(inv.email)}</AvatarFallback></Avatar>
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <div className="flex items-center gap-2"><span className={cn("min-w-0 flex-1 truncate text-sm", sinResponder ? "font-semibold text-foreground" : "text-foreground/80")}>{inv.email}</span><span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">{fechaCorta(inv.creadaEn)}</span></div>
      <p className={cn("line-clamp-1 flex items-center justify-between gap-1 text-xs leading-snug", sinResponder ? "font-semibold text-foreground" : "text-foreground/75")}>
        <span>{ETIQUETA[inv.estado]}{inv.envios > 1 && <span className="ml-1 font-normal text-muted-foreground">({inv.envios})</span>}</span>
        <span className="flex flex-1 justify-end gap-1">{inv.roleIds.map((id) => <span key={id} className={cn("size-1.5 shrink-0 rounded-full", colorDe(id))} />)}</span>
      </p>
      <p className="line-clamp-1 text-[11px] leading-relaxed text-muted-foreground">{inv.mensaje || `Invitación para unirse a la junta. Vence el ${fechaCorta(inv.expiraEn)}.`}</p>
    </div>
  </button>
}

function Detalle({ inv, junta, nombreRol, colorDe, onReenviar, onRevocar, onCopiar }: {
  inv: Invitacion | null; junta: string; nombreRol: (id: number) => string; colorDe: (id: number) => string; onReenviar: (i: Invitacion) => void; onRevocar: (i: Invitacion) => void; onCopiar: () => void
}) {
  if (!inv) return <div className="flex h-full flex-col items-center justify-center gap-2 p-10 text-center text-muted-foreground"><p className="text-sm font-medium text-foreground">Ninguna invitación seleccionada</p><p className="text-xs">Elegí una invitación de la lista para ver su detalle.</p></div>
  const Icono = ICONO[inv.estado]
  const abierta = inv.estado === "pendiente" || inv.estado === "vencida"
  const roles = inv.roleIds.map(nombreRol)
  const cuerpo = `Hola,\n\n${inv.invitadaPor} te invitó a unirte a ${junta} en Water Seven${roles.length ? ` con ${roles.length > 1 ? "los roles" : "el rol"} ${roles.join(", ")}` : ""}.${inv.mensaje ? `\n\n«${inv.mensaje}»` : ""}\n\nAceptá la invitación antes del ${fechaLarga(inv.expiraEn)}. Vas a elegir tu propio nombre de usuario y tu contraseña; nadie más la conoce.`
  const eventos = [
    { titulo: "Invitación enviada", fecha: inv.creadaEn, texto: `Enviada por ${inv.invitadaPor} a ${inv.email}.` },
    ...(inv.envios > 1 ? [{ titulo: `Reenviada (${inv.envios - 1} ${inv.envios - 1 === 1 ? "vez" : "veces"})`, fecha: inv.creadaEn, texto: "Cada reenvío genera un enlace nuevo e invalida el anterior." }] : []),
    ...(inv.estado === "aceptada" ? [{ titulo: "Invitación aceptada", fecha: inv.expiraEn, texto: "La persona creó su cuenta y eligió su contraseña." }] : []),
    ...(inv.estado === "vencida" ? [{ titulo: "Invitación vencida", fecha: inv.expiraEn, texto: "El enlace dejó de funcionar. Podés reenviarla." }] : []),
    ...(inv.estado === "revocada" ? [{ titulo: "Invitación revocada", fecha: inv.expiraEn, texto: "El enlace fue inutilizado antes de ser aceptado." }] : []),
  ]
  const accion = (etiqueta: string, icono: React.ReactNode, onClick: () => void, deshabilitado: boolean, destructiva = false) =>
    <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label={etiqueta} disabled={deshabilitado} onClick={onClick} className={destructiva ? "text-destructive hover:text-destructive" : undefined}>{icono}</Button></TooltipTrigger><TooltipContent>{etiqueta}</TooltipContent></Tooltip>
  return <div className="flex h-full min-h-0 flex-col">
    <div className="flex items-center gap-1 p-1 lg:p-3">
      {accion("Reenviar invitación", <SendIcon />, () => onReenviar(inv), !abierta)}
      {accion("Copiar enlace", <CopyIcon />, onCopiar, !abierta)}
      {accion("Revocar invitación", <BanIcon />, () => onRevocar(inv), inv.estado !== "pendiente", true)}
      <div className="ml-auto"><DemoBadge /></div>
    </div>
    <Separator />
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="border-b p-3">
        <div className="flex items-start gap-3">
          <Avatar size="lg" className="shrink-0 max-md:hidden"><AvatarFallback>{iniciales(inv.email)}</AvatarFallback></Avatar>
          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 text-base leading-snug font-medium tracking-tight md:font-semibold">Invitación a {junta}</h2>
            <p className="mt-1 text-sm font-medium"><span className="font-normal text-muted-foreground">Para: </span>{inv.email}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Invitada por {inv.invitadaPor} · {fechaLarga(inv.creadaEn)}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Badge variant={inv.estado === "pendiente" ? "default" : inv.estado === "aceptada" ? "secondary" : "outline"} className="gap-1"><Icono aria-hidden="true" />{ETIQUETA[inv.estado]}</Badge>
              {inv.roleIds.map((id) => <Badge key={id} variant="outline" className="gap-1.5 px-1.5"><span className={cn("size-1.5 rounded-full", colorDe(id))} />{nombreRol(id)}</Badge>)}
            </div>
          </div>
        </div>
      </div>
      <div className="space-y-4 p-3">
        <div className="rounded-lg border border-border/60 bg-muted/20 p-4">
          <div className="mb-4 flex items-start gap-3">
            <Avatar className="size-9 shrink-0"><AvatarFallback>WS</AvatarFallback></Avatar>
            <div className="flex-1"><div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold">Water Seven</span><span className="shrink-0 text-xs text-muted-foreground">{fechaCorta(inv.creadaEn)}</span></div><div className="text-xs text-muted-foreground">no-reply@aguaseven.example</div></div>
          </div>
          <div className="text-sm whitespace-pre-wrap text-foreground/80">{cuerpo}</div>
          <p className="mt-4 text-xs text-muted-foreground">Así lo recibe la persona. El enlace real aparecerá cuando Backend publique las invitaciones.</p>
        </div>
        <ol className="space-y-3" aria-label="Historial de la invitación">
          {eventos.map((ev) => <li key={ev.titulo} className="flex gap-3"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden="true" /><div><p className="text-sm font-medium">{ev.titulo} <span className="font-normal text-muted-foreground">· {fechaLarga(ev.fecha)}</span></p><p className="text-xs text-muted-foreground">{ev.texto}</p></div></li>)}
        </ol>
      </div>
    </div>
  </div>
}

export function InvitacionesPanel({ roles: todos, junta }: { roles: ApiRole[]; junta: string }) {
  const roles = useMemo(() => todos.filter((role) => role.code !== "superadmin"), [todos]) // una invitación nunca otorga superadmin (V5)
  const [items, setItems] = useState<Invitacion[]>(() => SEMILLA.map((i, n) => ({ ...i, roleIds: roles.length ? [roles[n % roles.length].id] : [] })))
  const [estadoF, setEstadoF] = useState<Estado | "todas">("todas")
  const [rolF, setRolF] = useState("todos")
  const [soloPendientes, setSoloPendientes] = useState(false)
  const [search, setSearch] = useState("")
  const [orden, setOrden] = useState<Orden>("defecto")
  const [seleccionId, setSeleccionId] = useState<number | null>(null)
  const [abierto, setAbierto] = useState(false)
  const [movil, setMovil] = useState<"lista" | "detalle">("lista")
  const setAviso = (titulo: string | null, detalle?: string) => { if (titulo) avisar.info(titulo, detalle) }

  const colorDe = (id: number) => COLORES[Math.max(0, roles.findIndex((r) => r.id === id)) % COLORES.length]
  const nombreRol = (id: number) => roles.find((r) => r.id === id)?.name ?? `Rol #${id}`
  const filtrosActivos = Number(estadoF !== "todas") + Number(rolF !== "todos")
  const titulo = "Invitaciones"
  const enVista = items.filter((i) => (estadoF === "todas" || i.estado === estadoF) && (rolF === "todos" || i.roleIds.includes(Number(rolF))) && i.email.includes(search.trim().toLowerCase()))
  const pendientes = enVista.filter((i) => i.estado === "pendiente").length
  const visibles = (soloPendientes ? enVista.filter((i) => i.estado === "pendiente") : enVista).slice().sort((a, b) => {
    const r = orden === "antiguas" ? a.creadaEn.localeCompare(b.creadaEn) : b.creadaEn.localeCompare(a.creadaEn)
    return r
  })
  const seleccionada = visibles.find((i) => i.id === seleccionId) ?? visibles[0] ?? null

  const cambiar = (id: number, parche: Partial<Invitacion>, texto: string, detalle?: string) => { setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...parche } : i))); setAviso(texto, detalle) }
  const reenviar = (i: Invitacion) => cambiar(i.id, { estado: "pendiente", envios: i.envios + 1, expiraEn: "2026-11-20T13:30:00-06:00" }, "Invitación reenviada", `Para ${i.email}. Demostración: no se envía ningún correo.`)
  const revocar = (i: Invitacion) => { if (window.confirm(`Revocar la invitación a ${i.email}?`)) cambiar(i.id, { estado: "revocada" }, "Invitación revocada", "Demostración: no se guardó en el servidor.") }
  const detalle = <Detalle inv={seleccionada} junta={junta} nombreRol={nombreRol} colorDe={colorDe} onReenviar={reenviar} onRevocar={revocar} onCopiar={() => setAviso("Enlace no disponible", "El enlace real existirá cuando se publique la API de invitaciones.")} />
  const lista = <>
    <div className="flex items-center gap-2 border-b bg-[repeating-linear-gradient(135deg,transparent_0_5px,color-mix(in_oklab,var(--foreground)_4%,transparent)_5px_6px)] px-3 py-3 [&_button]:bg-background [&_[data-slot=input-group]]:bg-background">
      <InputGroup className="relative flex-1"><InputGroupAddon><SearchIcon className="size-4" /><span className="sr-only">Buscar</span></InputGroupAddon><InputGroupInput type="search" aria-label="Buscar invitaciones por correo" placeholder="Buscar por correo" value={search} onChange={(e) => setSearch(e.target.value)} /></InputGroup>
      <Popover><PopoverTrigger asChild><Button variant="outline" className="shrink-0"><ListFilterIcon aria-hidden="true" />Filtros{filtrosActivos > 0 && <span className="rounded-md bg-primary px-1.5 text-xs text-primary-foreground">{filtrosActivos}</span>}</Button></PopoverTrigger>
        <PopoverContent align="end" className="w-64 space-y-3">
          <div className="space-y-1.5"><Label htmlFor="filtro-estado">Estado</Label><Select value={estadoF} onValueChange={(v) => { setEstadoF(v as Estado | "todas"); setSeleccionId(null) }}><SelectTrigger id="filtro-estado" className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todas">Todos los estados</SelectItem>{(Object.keys(ETIQUETA) as Estado[]).map((e) => <SelectItem key={e} value={e}>{ETIQUETA[e]}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label htmlFor="filtro-rol-inv">Rol</Label><Select value={rolF} onValueChange={(v) => { setRolF(v); setSeleccionId(null) }}><SelectTrigger id="filtro-rol-inv" className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos los roles</SelectItem>{roles.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent></Select></div>
          <Button variant="ghost" size="sm" className="w-full" disabled={!filtrosActivos} onClick={() => { setEstadoF("todas"); setRolF("todos"); setSeleccionId(null) }}>Limpiar filtros</Button>
        </PopoverContent></Popover>
      <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" className="shrink-0" aria-label="Ordenar"><ArrowDownUpIcon className="size-4" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => setOrden("defecto")}>Orden predeterminado</DropdownMenuItem><DropdownMenuItem onSelect={() => setOrden("recientes")}>Más recientes primero</DropdownMenuItem><DropdownMenuItem onSelect={() => setOrden("antiguas")}>Más antiguas primero</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
    </div>
    {visibles.length ? <div className="min-h-0 flex-1 overflow-y-auto"><div className="flex flex-col p-3 pt-0">{visibles.map((i) => <ItemLista key={i.id} inv={i} seleccionada={seleccionada?.id === i.id} colorDe={colorDe} onClick={() => { setSeleccionId(i.id); setMovil("detalle") }} />)}</div></div>
      : <EstadoVacio className="flex-1" icono={InboxIcon} titulo="Sin invitaciones" descripcion="No hay invitaciones en esta vista. Probá con otro filtro o invitá a una persona." accion={<Button onClick={() => setAbierto(true)}><MailPlusIcon />Invitar usuario</Button>} />}
  </>
  const encabezadoLista = <div className="flex items-center gap-3 p-3 pb-0">
    <h2 className="text-xl font-bold">{titulo}</h2>
    <Button size="sm" className="ml-auto" onClick={() => setAbierto(true)}><MailPlusIcon />Invitar usuario</Button>
  </div>
  const pestanas = <div className="px-3">
    <Tabs value={soloPendientes ? "pendientes" : "todas"} onValueChange={(v) => setSoloPendientes(v === "pendientes")}><TabsList className="bg-muted/60"><TabsTrigger value="todas" className="font-normal">Todas</TabsTrigger><TabsTrigger value="pendientes" className="font-normal">Sin responder{pendientes > 0 ? ` (${pendientes})` : ""}</TabsTrigger></TabsList></Tabs>
  </div>

  return <div className="-mx-4 -mt-4 -mb-4 md:-mt-6 md:-mb-6 lg:-mx-6">
    <div className="flex h-[calc(100dvh-var(--header-height)-1rem)] min-h-[32rem] overflow-hidden bg-background">
      <section aria-label="Lista de invitaciones" className={cn("min-h-0 w-full flex-col gap-3 border-r lg:flex lg:w-[24rem] lg:shrink-0 xl:w-[28rem]", movil === "lista" ? "flex" : "hidden")}>{encabezadoLista}{pestanas}<Separator />{lista}<p className="border-t px-3 py-2 text-xs text-muted-foreground">{visibles.length} invitaciones</p></section>
      <section aria-label="Detalle de la invitación" className={cn("relative min-h-0 min-w-0 flex-1 flex-col lg:flex", movil === "detalle" ? "flex" : "hidden")}>
        <Button variant="ghost" size="sm" className="absolute top-1.5 left-2 z-10 lg:hidden" onClick={() => setMovil("lista")}><ChevronLeftIcon />{titulo}</Button>
        <div className="min-h-0 flex-1 max-lg:pt-9">{detalle}</div>
      </section>
    </div>
    {abierto && <Drawer open onOpenChange={setAbierto} direction="right"><DrawerContent className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-md"><DrawerHeader><DrawerTitle>Invitar usuario</DrawerTitle><DrawerDescription>La persona elegirá su propia contraseña al aceptar. Nadie más la conoce.</DrawerDescription></DrawerHeader>
      <InvitacionForm roles={roles} onCancel={() => setAbierto(false)} onEnviar={(email, roleIds, dias, mensaje) => {
        const id = Math.max(0, ...items.map((p) => p.id)) + 1
        const creadaEn = "2026-11-13T13:30:00-06:00"
        const expira = new Date(AHORA.getTime() + dias * 86_400_000).toISOString()
        setItems((prev) => [{ id, email, roleIds, estado: "pendiente", creadaEn, expiraEn: expira, invitadaPor: "Usted", envios: 1, mensaje }, ...prev])
        setEstadoF("todas"); setRolF("todos"); setSeleccionId(id); setMovil("detalle")
        setAviso("Invitación enviada", `Para ${email}. Demostración: no se envía ningún correo.`); setAbierto(false)
      }} /></DrawerContent></Drawer>}
  </div>
}
