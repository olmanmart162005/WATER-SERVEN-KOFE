import { ChevronsUpDownIcon, DropletIcon, ShieldCheckIcon } from "lucide-react"
import { Link } from "react-router"

import { useAuth } from "@/components/auth-provider"
import { LogoWater7 } from "@/components/logo-water7"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar"

/**
 * Encabezado de los menús laterales: el logo y el selector de juntas. Solo el superadministrador ve además la entrada
 * «Administración general» (flujos de toda la plataforma, fuera de cualquier junta); desde allí se vuelve a una junta
 * con el mismo selector.
 */
export function SelectorJuntas() {
  const auth = useAuth()
  const { isMobile } = useSidebar()
  const superadmin = Boolean(auth.session?.user.superadmin)
  const actual = auth.juntas.find((j) => j.id === auth.juntaId)
  const Icono = DropletIcon
  return (
    <SidebarMenu>
      <SidebarMenuItem><SidebarMenuButton asChild><Link to="/juntas"><LogoWater7 className="size-5" /><span className="text-base font-semibold">Water Seven</span></Link></SidebarMenuButton></SidebarMenuItem>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" aria-label="Cambiar de junta">
              <Icono /><span className="flex-1 truncate">{actual?.name ?? "Seleccionar junta"}</span><ChevronsUpDownIcon />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side={isMobile ? "bottom" : "right"} align="start">
            {superadmin && (
              <>
                <DropdownMenuLabel>Toda la plataforma</DropdownMenuLabel>
                <DropdownMenuItem asChild><Link to="/admin/solicitudes-registro"><ShieldCheckIcon />Administración general</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuLabel>Cambiar de junta</DropdownMenuLabel>
            {auth.juntas.map((j) => (
              <DropdownMenuItem key={j.id} disabled={!j.active} onSelect={() => { auth.selectJunta(j.id) }}>{j.name}</DropdownMenuItem>
            ))}
            <DropdownMenuSeparator /><DropdownMenuItem asChild><Link to="/juntas">Ver mis juntas</Link></DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
