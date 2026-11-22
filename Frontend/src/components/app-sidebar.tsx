import * as React from "react"
import type { LucideIcon } from "lucide-react"
import { Link, useLocation } from "react-router"
import {
  CalendarIcon, ChartColumnIcon, FileCheck2Icon, ChevronRightIcon, ChevronsUpDownIcon, ClipboardCheckIcon, DropletIcon,
  FilePlus2Icon, HandCoinsIcon, HistoryIcon, LandmarkIcon, LayoutListIcon, ListIcon, ReceiptTextIcon, ScaleIcon, ShieldIcon,
  TagsIcon, UserCogIcon, UsersIcon, MailPlusIcon, WalletIcon, BadgePercentIcon,
  MapPinIcon, SignpostIcon, TagIcon, CircleDollarSignIcon, UserPlusIcon, PlugIcon, PauseCircleIcon, MessageSquareIcon, SlidersHorizontalIcon, LayoutDashboardIcon,
} from "lucide-react"
import { LogoWater7 } from "@/components/logo-water7"
import { useAuth } from "@/components/auth-provider"
import { useRegistroDisponible } from "@/hooks/use-registro-disponible"
import { NavUser } from "@/components/nav-user"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton,
  SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, useSidebar,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

type Hoja = { title: string; url: string; icon: LucideIcon; allowed: boolean; /** Otras rutas que también cuentan como «estar en esta pantalla» (por ejemplo, la ficha de una conexión). */ coincide?: (pathname: string) => boolean }
/** Módulo con varias pantallas: se despliega en línea, como una lista dentro del menú. */
type Rama = { title: string; icon: LucideIcon; hijos: Hoja[] }
const esRama = (entrada: Hoja | Rama): entrada is Rama => "hijos" in entrada

function RamaMenu({ rama, pathname }: { rama: Rama; pathname: string }) {
  const id = React.useId()
  const hijos = rama.hijos.filter((h) => h.allowed)
  const esActiva = (h: Hoja) => (h.coincide ? h.coincide(pathname) : pathname === h.url)
  const activa = hijos.some(esActiva)
  // Abierta por defecto si la pantalla actual es del módulo; después manda lo que decida la persona.
  const [manual, setManual] = React.useState<boolean | null>(null)
  const abierta = manual ?? activa
  return (
    <SidebarMenuItem>
      <SidebarMenuButton isActive={activa && !abierta} aria-expanded={abierta} aria-controls={id} onClick={() => setManual(!abierta)}>
        <rama.icon /><span>{rama.title}</span>
        <ChevronRightIcon className={cn("ml-auto transition-transform", abierta && "rotate-90")} aria-hidden="true" />
      </SidebarMenuButton>
      {abierta && (
        <SidebarMenuSub id={id}>
          {hijos.map((h) => (
            <SidebarMenuSubItem key={h.url}>
              <SidebarMenuSubButton asChild isActive={esActiva(h)}>
                <Link to={h.url} aria-current={esActiva(h) ? "page" : undefined}><h.icon /><span>{h.title}</span></Link>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      )}
    </SidebarMenuItem>
  )
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const auth = useAuth()
  const registro=useRegistroDisponible(Boolean(auth.session?.user.superadmin))
  const { isMobile } = useSidebar()
  const { pathname } = useLocation()
  const current = auth.juntas.find((j) => j.id === auth.juntaId)
  const cobros = auth.can("cobros.ver")
  const finanzas = auth.can("finanzas.ver")
  const catalogos = auth.can("catalogos.ver")
  // Un módulo con varias pantallas va como lista desplegable y solo aparece si la cuenta puede ver alguna.
  const grupos: { titulo: string; entradas: (Hoja | Rama)[] }[] = [
    {
      // El Dashboard es la pantalla de inicio de la junta: se adapta a los permisos de la cuenta, así que siempre se ofrece.
      titulo: "General",
      entradas: [{ title: "Dashboard", url: "/dashboard", icon: LayoutDashboardIcon, allowed: true }],
    },
    {
      titulo: "Administración",
      entradas: [
        {
          title: "Usuarios", icon: UserCogIcon,
          hijos: [
            { title: "Solicitudes de registro", url: "/solicitudes-registro", icon: ClipboardCheckIcon, allowed: Boolean(auth.session?.user.superadmin)&&registro.state==='available' },
            { title: "Roles y permisos", url: "/roles-y-permisos", icon: ShieldIcon, allowed: auth.can("roles.ver") },
            { title: "Miembros de la junta", url: "/usuarios", icon: UsersIcon, allowed: auth.can("usuarios.ver") },
            { title: "Invitaciones", url: "/usuarios/invitaciones", icon: MailPlusIcon, allowed: auth.can("invitaciones.ver") || auth.can("invitaciones.crear") },
            { title: "Todas las cuentas", url: "/usuarios/cuentas", icon: UserCogIcon, allowed: Boolean(auth.session?.user.superadmin) && auth.can("usuarios.ver") },
          ],
        },
        { title: "Configuración de la junta", url: "/configuracion", icon: SlidersHorizontalIcon, allowed: auth.can("juntas.ver") },
        {
          title: "Catálogos", icon: ListIcon,
          hijos: [
            { title: "Sectores", url: "/catalogos", icon: MapPinIcon, allowed: catalogos },
            { title: "Calles", url: "/catalogos/calles", icon: SignpostIcon, allowed: catalogos },
            { title: "Tipos de tarifa", url: "/catalogos/tipos", icon: TagIcon, allowed: catalogos },
            { title: "Tarifas", url: "/catalogos/tarifas", icon: CircleDollarSignIcon, allowed: catalogos },
          ],
        },
        // Las pruebas E2E (calendario.spec.ts) buscan este enlace plano y con este nombre exacto: no moverlo ni renombrarlo sin avisar a QA.
        { title: "Calendario", url: "/calendario", icon: CalendarIcon, allowed: catalogos },
        { title: "Bitácora", url: "/bitacora", icon: HistoryIcon, allowed: auth.can("bitacora.ver") },
      ],
    },
    {
      titulo: "Módulos",
      entradas: [
        {
          title: "Abonados y conexiones", icon: UserPlusIcon,
          hijos: [
            { title: "Abonados", url: "/abonados", icon: UsersIcon, allowed: auth.can("abonados.ver") },
            // La ficha de una conexión (/abonados/conexiones/:codigo) también pertenece a «Conexiones».
            { title: "Conexiones", url: "/conexiones", icon: PlugIcon, allowed: auth.can("conexiones.ver"), coincide: (p) => p === "/conexiones" || p.startsWith("/abonados/conexiones/") },
            { title: "Reclamos", url: "/reclamos", icon: MessageSquareIcon, allowed: auth.can("reclamos.ver") },
            { title: "Suspensiones", url: "/suspensiones", icon: PauseCircleIcon, allowed: cobros },
          ],
        },
        { title: "Tarifa por conexión", url: "/tarifas/conexiones", icon: BadgePercentIcon, allowed: catalogos },
        {
          title: "Cobros", icon: ReceiptTextIcon,
          hijos: [
            { title: "Generar mensualidades", url: "/cobros/emision", icon: FilePlus2Icon, allowed: cobros },
            { title: "Cargos", url: "/cobros/cargos", icon: ReceiptTextIcon, allowed: cobros },
            { title: "Caja", url: "/cobros/caja", icon: HandCoinsIcon, allowed: cobros },
            { title: "Pagos por verificar", url: "/cobros/verificar", icon: ClipboardCheckIcon, allowed: cobros },
          ],
        },
        {
          title: "Finanzas", icon: LandmarkIcon,
          hijos: [
            { title: "Cuentas", url: "/finanzas/cuentas", icon: WalletIcon, allowed: finanzas },
            { title: "Categorías y destino contable", url: "/finanzas/categorias", icon: TagsIcon, allowed: finanzas },
            { title: "Libro de movimientos", url: "/finanzas/movimientos", icon: LayoutListIcon, allowed: finanzas },
            { title: "Cierre de cuentas", url: "/finanzas/saldos", icon: ScaleIcon, allowed: finanzas },
            { title: "Conciliación", url: "/finanzas/conciliacion", icon: FileCheck2Icon, allowed: finanzas, coincide: (p) => p.startsWith("/finanzas/conciliacion") },
            { title: "Informes", url: "/finanzas/informes", icon: ChartColumnIcon, allowed: finanzas },
          ],
        },
      ],
    },
  ]
  const visible = (entrada: Hoja | Rama) => (esRama(entrada) ? entrada.hijos.some((h) => h.allowed) : entrada.allowed)
  return <Sidebar collapsible="offcanvas" {...props}>
    <SidebarHeader><SidebarMenu><SidebarMenuItem><SidebarMenuButton asChild><Link to="/juntas"><LogoWater7 className="size-5" /><span className="text-base font-semibold">Water Seven</span></Link></SidebarMenuButton></SidebarMenuItem>
      <SidebarMenuItem><DropdownMenu><DropdownMenuTrigger asChild><SidebarMenuButton size="lg" aria-label="Cambiar de junta"><DropletIcon /><span className="flex-1 truncate">{current?.name ?? "Seleccionar junta"}</span><ChevronsUpDownIcon /></SidebarMenuButton></DropdownMenuTrigger>
        <DropdownMenuContent side={isMobile ? "bottom" : "right"} align="start"><DropdownMenuLabel>Cambiar de junta</DropdownMenuLabel>
          {auth.juntas.map((j) => <DropdownMenuItem key={j.id} disabled={!j.active} onSelect={() => auth.selectJunta(j.id)}>{j.name}</DropdownMenuItem>)}
          <DropdownMenuSeparator /><DropdownMenuItem asChild><Link to="/juntas">Ver mis juntas</Link></DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu></SidebarMenuItem>
    </SidebarMenu></SidebarHeader>
    <SidebarContent>{grupos.filter((grupo) => grupo.entradas.some(visible)).map((grupo) => <SidebarGroup key={grupo.titulo}><SidebarGroupLabel>{grupo.titulo}</SidebarGroupLabel><SidebarGroupContent><SidebarMenu>
      {grupo.entradas.filter(visible).map((entrada) => esRama(entrada)
        ? <RamaMenu key={entrada.title} rama={entrada} pathname={pathname} />
        : <SidebarMenuItem key={entrada.url}><SidebarMenuButton asChild isActive={pathname === entrada.url}><Link to={entrada.url} aria-current={pathname === entrada.url ? "page" : undefined}><entrada.icon /><span>{entrada.title}</span></Link></SidebarMenuButton></SidebarMenuItem>)}
    </SidebarMenu></SidebarGroupContent></SidebarGroup>)}</SidebarContent>
    <SidebarFooter>{auth.session && <NavUser user={{ name: auth.session.user.name, email: auth.session.user.email, avatar: "" }} />}</SidebarFooter>
  </Sidebar>
}
