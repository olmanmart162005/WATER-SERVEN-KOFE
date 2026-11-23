import { ChevronsUpDownIcon, DropletIcon, ShieldCheckIcon } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate } from "react-router"

import { useAuth } from "@/components/auth-provider"
import { LogoWater7 } from "@/components/logo-water7"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar"

/** Texto sin acentos ni mayúsculas, para que «atlantida» encuentre «Atlántida» (misma regla del buscador de Bitácora). */
const normalizar = (texto: string) => texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
function coincidencia(_valor: string, busqueda: string, palabras?: string[]) {
  const texto = normalizar((palabras ?? []).join(" "))
  return busqueda.trim() === "" || normalizar(busqueda).split(/\s+/).every((parte) => texto.includes(parte)) ? 1 : 0
}

/**
 * Encabezado de los menús laterales: el logo y el selector de juntas. Solo el superadministrador ve además la entrada
 * «Administración general» (flujos de toda la plataforma, fuera de cualquier junta); desde allí se vuelve a una junta
 * con el mismo selector.
 */
export function SelectorJuntas() {
  const auth = useAuth()
  const { isMobile } = useSidebar()
  const navigate = useNavigate()
  const [abierto, setAbierto] = useState(false)
  const ir = (ruta: string) => { setAbierto(false); void navigate(ruta) }
  const superadmin = Boolean(auth.session?.user.superadmin)
  const actual = auth.juntas.find((j) => j.id === auth.juntaId)
  const Icono = DropletIcon
  return (
    <SidebarMenu>
      <SidebarMenuItem><SidebarMenuButton asChild><Link to="/juntas"><LogoWater7 className="size-5" /><span className="text-base font-semibold">Water Seven</span></Link></SidebarMenuButton></SidebarMenuItem>
      <SidebarMenuItem>
        <Popover open={abierto} onOpenChange={setAbierto}>
          <PopoverTrigger asChild>
            <SidebarMenuButton size="lg" aria-label="Cambiar de junta">
              <Icono /><span className="flex-1 truncate">{actual?.name ?? "Seleccionar junta"}</span><ChevronsUpDownIcon />
            </SidebarMenuButton>
          </PopoverTrigger>
          <PopoverContent side={isMobile ? "bottom" : "right"} align="start" className="w-72 p-0">
            <Command filter={coincidencia}>
              <CommandInput placeholder="Buscar junta…" aria-label="Buscar junta" />
              <CommandList className="max-h-64">
                <CommandEmpty>No hay juntas con ese nombre.</CommandEmpty>
                {superadmin && (
                  <CommandGroup heading="Toda la plataforma">
                    <CommandItem value="administracion-general" keywords={["Administración general"]} onSelect={() => { ir("/admin/solicitudes-registro") }}><ShieldCheckIcon />Administración general</CommandItem>
                  </CommandGroup>
                )}
                <CommandGroup heading="Cambiar de junta">
                  {auth.juntas.map((j) => (
                    <CommandItem key={j.id} value={`junta-${j.id}`} keywords={[j.name]} disabled={!j.active} data-checked={j.id === auth.juntaId}
                      onSelect={() => { auth.selectJunta(j.id); setAbierto(false) }}>
                      <span className="truncate">{j.name}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
              <CommandSeparator />
              <CommandGroup>
                <CommandItem value="ver-mis-juntas" keywords={["Ver mis juntas"]} onSelect={() => { ir("/juntas") }}>Ver mis juntas</CommandItem>
              </CommandGroup>
            </Command>
          </PopoverContent>
        </Popover>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
