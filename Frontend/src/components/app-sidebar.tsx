import * as React from "react"
import type { LucideIcon } from "lucide-react"
import { Link, useLocation } from "react-router"
import {
  CalendarIcon, ChartColumnIcon, ChevronRightIcon, ChevronsUpDownIcon, ClipboardCheckIcon, DropletIcon,
  FilePlus2Icon, HandCoinsIcon, HistoryIcon, LandmarkIcon, LayoutListIcon, ListIcon, ReceiptTextIcon, ScaleIcon, ShieldIcon,
  TagsIcon, TriangleAlertIcon, UserCogIcon, UsersIcon, MailPlusIcon, WalletIcon, WrenchIcon, ZapOffIcon, BadgePercentIcon,
  MapPinIcon, SignpostIcon, TagIcon, CircleDollarSignIcon,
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

type Hoja = { title: string; url: string; icon: LucideIcon; allowed: boolean }
/** Módulo con varias pantallas: se despliega en línea, como una lista dentro del menú. */
type Rama = { title: string; icon: LucideIcon; hijos: Hoja[] }
const esRama = (entrada: Hoja | Rama): entrada is Rama => "hijos" in entrada

function RamaMenu({ rama, pathname }: { rama: Rama; pathname: string }) {
  const id = React.useId()
  const hijos = rama.hijos.filter((h) => h.allowed)
  const activa = hijos.some((h) => pathname === h.url)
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
              <SidebarMenuSubButton asChild isActive={pathname === h.url}>
                <Link to={h.url} aria-current={pathname === h.url ? "page" : undefined}><h.icon /><span>{h.title}</span></Link>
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
  const servicio = auth.can("servicio.ver")
  const catalogos = auth.can("catalogos.ver")
  // Un módulo con varias pantallas va como lista desplegable y solo aparece si la cuenta puede ver alguna.
  const grupos: { titulo: string; entradas: (Hoja | Rama)[] }[] = [
    {
      titulo: "Administración",
      entradas: [
        {
          title: "Usuarios", icon: UserCogIcon,
          hijos: [
            { title: "Miembros de la junta", url: "/usuarios", icon: UsersIcon, allowed: auth.can("usuarios.ver") },
            { title: "Todas las cuentas", url: "/usuarios/cuentas", icon: UserCogIcon, allowed: Boolean(auth.session?.user.superadmin) && auth.can("usuarios.ver") },
            // Invitaciones: solo en desarrollo (datos de demostración) hasta que Backend publique la API.
            { title: "Invitaciones", url: "/usuarios/invitaciones", icon: MailPlusIcon, allowed: import.meta.env.DEV && auth.can("usuarios.ver") && auth.can("usuarios.crear") && auth.can("usuarios.asignar_roles") && auth.can("roles.ver") },
          ],
        },
        { title: "Roles y permisos", url: "/roles-y-permisos", icon: ShieldIcon, allowed: auth.can("roles.ver") },
        { title: "Solicitudes de registro", url: "/solicitudes-registro", icon: ClipboardCheckIcon, allowed: Boolean(auth.session?.user.superadmin)&&registro.state==='available' },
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
        { title: "Tarifa por conexión", url: "/tarifas/conexiones", icon: BadgePercentIcon, allowed: catalogos },
        {
          title: "Cobros", icon: ReceiptTextIcon,
          hijos: [
            { title: "Cargos", url: "/cobros/cargos", icon: ReceiptTextIcon, allowed: cobros },
            { title: "Emisión masiva", url: "/cobros/emision", icon: FilePlus2Icon, allowed: cobros },
            { title: "Caja", url: "/cobros/caja", icon: HandCoinsIcon, allowed: cobros },
            { title: "Pagos por verificar", url: "/cobros/verificar", icon: ClipboardCheckIcon, allowed: cobros },
            { title: "Morosos", url: "/cobros/morosos", icon: TriangleAlertIcon, allowed: cobros },
          ],
        },
        {
          title: "Finanzas", icon: LandmarkIcon,
          hijos: [
            { title: "Cuentas", url: "/finanzas/cuentas", icon: WalletIcon, allowed: finanzas },
            { title: "Libro de movimientos", url: "/finanzas/movimientos", icon: LayoutListIcon, allowed: finanzas },
            { title: "Saldos de corte", url: "/finanzas/saldos", icon: ScaleIcon, allowed: finanzas },
            { title: "Categorías y mapeo", url: "/finanzas/categorias", icon: TagsIcon, allowed: finanzas },
            { title: "Informes", url: "/finanzas/informes", icon: ChartColumnIcon, allowed: finanzas },
          ],
        },
        {
          title: "Servicio", icon: DropletIcon,
          hijos: [
            { title: "Interrupciones", url: "/servicio/interrupciones", icon: ZapOffIcon, allowed: servicio },
            { title: "Mantenimientos", url: "/servicio/mantenimientos", icon: WrenchIcon, allowed: servicio },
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
        : <SidebarMenuItem key={entrada.url}><SidebarMenuButton asChild isActive={pathname === entrada.url}><Link to={entrada.url}><entrada.icon /><span>{entrada.title}</span></Link></SidebarMenuButton></SidebarMenuItem>)}
    </SidebarMenu></SidebarGroupContent></SidebarGroup>)}</SidebarContent>
    <SidebarFooter>{auth.session && <NavUser user={{ name: auth.session.user.name, email: auth.session.user.email, avatar: "" }} />}</SidebarFooter>
  </Sidebar>
}
