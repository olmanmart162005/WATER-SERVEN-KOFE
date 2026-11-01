import * as React from "react"
import { Link, useLocation, useSearchParams } from "react-router"
import {
  ActivityIcon,
  CalendarDaysIcon,
  ChartNoAxesColumnIcon,
  ChevronsUpDownIcon,
  ClipboardListIcon,
  CreditCardIcon,
  DropletIcon,
  HouseIcon,
  LandmarkIcon,
  LayersIcon,
  SettingsIcon,
  ShieldIcon,
  UserCogIcon,
  UsersIcon,
  WrenchIcon,
} from "lucide-react"

import { NavUser } from "@/components/nav-user"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar"

const data = {
  user: {
    name: "María Reyes",
    email: "Tesorero",
    avatar: "",
  },
  juntas: [
    { name: "J.A.A.P.S. Colonia Gracias a Cristo", activa: true },
    { name: "Junta de Agua El Mirador", activa: true },
    { name: "Junta de Agua Villa Nueva", activa: false },
  ],
  navMain: [
    { title: "Inicio", url: "/dashboard", icon: HouseIcon },
    {
      title: "Abonados",
      url: "/abonados",
      icon: UsersIcon,
      sub: [
        { title: "Abonados", tab: "abonados" },
        { title: "Conexiones", tab: "conexiones" },
        { title: "Talonarios", tab: "talonarios" },
      ],
    },
    { title: "Cobros y pagos", url: "/cobros-y-pagos", icon: CreditCardIcon },
    { title: "Servicio", url: "/servicio", icon: WrenchIcon },
    { title: "Asambleas", url: "/asambleas", icon: CalendarDaysIcon },
    { title: "Finanzas", url: "/finanzas", icon: LandmarkIcon },
    { title: "Operación", url: "/operacion", icon: ActivityIcon },
    { title: "Reportes", url: "/reportes", icon: ChartNoAxesColumnIcon },
  ],
  navAdmin: [
    { title: "Configuración", url: "/configuracion", icon: SettingsIcon },
    { title: "Catálogos", url: "/catalogos", icon: LayersIcon },
    { title: "Usuarios", url: "/usuarios", icon: UserCogIcon },
    { title: "Roles y permisos", url: "/roles-y-permisos", icon: ShieldIcon },
    { title: "Bitácora", url: "/bitacora", icon: ClipboardListIcon },
  ],
}

type NavItem = {
  title: string
  url: string
  icon: React.ComponentType
  sub?: { title: string; tab: string }[]
}

function NavGroup({ label, items }: { label?: string; items: NavItem[] }) {
  const { pathname } = useLocation()
  const [params] = useSearchParams()

  return (
    <SidebarGroup>
      {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => {
            const activo = pathname === item.url || pathname.startsWith(`${item.url}/`)
            // La ficha de una conexión pertenece a la pestaña Conexiones
            const pestanaActual = pathname.startsWith("/abonados/conexiones/")
              ? "conexiones"
              : (params.get("tab") ?? "abonados")
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton asChild tooltip={item.title} isActive={activo && !item.sub}>
                  <Link to={item.sub ? `${item.url}?tab=${item.sub[0].tab}` : item.url}>
                    <item.icon />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
                {item.sub && activo && (
                  <SidebarMenuSub>
                    {item.sub.map((sub) => (
                      <SidebarMenuSubItem key={sub.tab}>
                        <SidebarMenuSubButton asChild isActive={pestanaActual === sub.tab}>
                          <Link to={`${item.url}?tab=${sub.tab}`}>
                            <span>{sub.title}</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                )}
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

function JuntaSwitcher() {
  const { isMobile } = useSidebar()
  const [junta, setJunta] = React.useState(data.juntas[0])

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg">
              <DropletIcon />
              <span className="flex-1 truncate font-medium">{junta.name}</span>
              <ChevronsUpDownIcon className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56"
            side={isMobile ? "bottom" : "right"}
            align="start"
          >
            <DropdownMenuLabel>Cambiar de junta</DropdownMenuLabel>
            {data.juntas.map((j) => (
              <DropdownMenuItem
                key={j.name}
                disabled={!j.activa}
                onSelect={() => setJunta(j)}
              >
                {j.name}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/juntas">Ver todas las juntas</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link to="/dashboard">
                <DropletIcon className="size-5!" />
                <span className="text-base font-semibold">JuntasAgua</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <JuntaSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavGroup items={data.navMain} />
        <NavGroup label="Administración" items={data.navAdmin} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
