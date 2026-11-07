import { Link, useLocation } from "react-router"
import { ChevronsUpDownIcon, CircleUserRoundIcon, DropletIcon, ShieldIcon, UserCogIcon, ListIcon, HistoryIcon, CalendarIcon } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { NavUser } from "@/components/nav-user"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const auth = useAuth()
  const { isMobile } = useSidebar()
  const { pathname } = useLocation()
  const current = auth.juntas.find((j) => j.id === auth.juntaId)
  const items = [
    { title: "Mis juntas", url: "/juntas", icon: DropletIcon, allowed: true },
    { title: "Mi perfil", url: "/mi-perfil", icon: CircleUserRoundIcon, allowed: true },
    { title: "Usuarios", url: "/usuarios", icon: UserCogIcon, allowed: auth.can("usuarios.ver") },
    { title: "Roles y permisos", url: "/roles-y-permisos", icon: ShieldIcon, allowed: auth.can("roles.ver") },
    { title: "Catálogos", url: "/catalogos", icon: ListIcon, allowed: auth.can("catalogos.ver") },
    { title: "Calendario", url: "/calendario", icon: CalendarIcon, allowed: auth.can("catalogos.ver") },
    { title: "Bitácora", url: "/bitacora", icon: HistoryIcon, allowed: auth.can("bitacora.ver") },
  ]
  return <Sidebar collapsible="offcanvas" {...props}>
    <SidebarHeader><SidebarMenu><SidebarMenuItem><SidebarMenuButton asChild><Link to="/juntas"><DropletIcon /><span className="text-base font-semibold">Water Seven</span></Link></SidebarMenuButton></SidebarMenuItem>
      <SidebarMenuItem><DropdownMenu><DropdownMenuTrigger asChild><SidebarMenuButton size="lg" aria-label="Cambiar de junta"><DropletIcon /><span className="flex-1 truncate">{current?.name ?? "Seleccionar junta"}</span><ChevronsUpDownIcon /></SidebarMenuButton></DropdownMenuTrigger>
        <DropdownMenuContent side={isMobile ? "bottom" : "right"} align="start"><DropdownMenuLabel>Cambiar de junta</DropdownMenuLabel>
          {auth.juntas.map((j) => <DropdownMenuItem key={j.id} disabled={!j.active} onSelect={() => auth.selectJunta(j.id)}>{j.name}</DropdownMenuItem>)}
          <DropdownMenuSeparator /><DropdownMenuItem asChild><Link to="/juntas">Ver mis juntas</Link></DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu></SidebarMenuItem>
    </SidebarMenu></SidebarHeader>
    <SidebarContent><SidebarGroup><SidebarGroupLabel>Administración</SidebarGroupLabel><SidebarGroupContent><SidebarMenu>
      {items.filter((item) => item.allowed).map((item) => <SidebarMenuItem key={item.url}><SidebarMenuButton asChild isActive={pathname === item.url}><Link to={item.url}><item.icon /><span>{item.title}</span></Link></SidebarMenuButton></SidebarMenuItem>)}
    </SidebarMenu></SidebarGroupContent></SidebarGroup></SidebarContent>
    <SidebarFooter>{auth.session && <NavUser user={{ name: auth.session.user.name, email: auth.session.user.email, avatar: "" }} />}</SidebarFooter>
  </Sidebar>
}
