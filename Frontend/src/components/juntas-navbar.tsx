import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { BookOpenIcon, ChevronDownIcon, CircleUserRoundIcon, DropletIcon, LogOutIcon, PaletteIcon, RocketIcon, HelpCircleIcon } from "lucide-react"

import { useAuth } from "@/components/auth-provider"
import { Navbar1 } from "@/components/navbar1"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { logout } from "@/lib/api"

const MENU = [
  { title: "Inicio", url: "/" },
  { title: "Mis juntas", url: "/juntas" },
  {
    title: "Recursos",
    url: "#",
    items: [
      { title: "Funciones", description: "Qué puede hacer el sistema por tu junta", icon: <BookOpenIcon className="size-5 shrink-0" />, url: "/#funciones" },
      { title: "Primeros pasos", description: "Cómo se configura una junta nueva", icon: <RocketIcon className="size-5 shrink-0" />, url: "/#pasos" },
      { title: "Preguntas frecuentes", description: "Respuestas a las dudas más comunes", icon: <HelpCircleIcon className="size-5 shrink-0" />, url: "/#preguntas" },
    ],
  },
]

/** Barra superior del selector de juntas (bloque navbar1): inicio, secciones y menú de la cuenta (perfil, apariencia, cerrar sesión). */
export function JuntasNavbar({ onError }: { onError: (mensaje: string | null) => void }) {
  const auth = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const user = auth.session?.user
  const iniciales = (user?.name ?? "").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()
  const cerrarSesion = async () => {
    if (busy) return
    setBusy(true); onError(null)
    try { await logout(); navigate("/login", { replace: true }) }
    catch (reason) { onError((reason as Error).message) }
    finally { setBusy(false) }
  }
  const cuenta = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="h-9 gap-2 px-2 sm:px-3" aria-label="Menú de la cuenta">
          <Avatar className="size-6"><AvatarFallback className="text-[10px]">{iniciales}</AvatarFallback></Avatar>
          <span className="hidden max-w-32 truncate sm:inline">{user?.name}</span>
          <ChevronDownIcon aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuLabel className="font-normal"><p className="truncate text-sm font-medium">{user?.name}</p><p className="truncate text-xs text-muted-foreground">{user?.email}</p></DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link to="/mi-perfil"><CircleUserRoundIcon />Mi perfil</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/preferencias"><PaletteIcon />Apariencia</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={busy} onSelect={(event) => { event.preventDefault(); void cerrarSesion() }}><LogOutIcon />{busy ? "Cerrando sesión…" : "Cerrar sesión"}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-md">
      <Navbar1
        className="py-3"
        logo={{ url: "/", alt: "Water Seven", title: "Water Seven", icon: <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"><DropletIcon className="size-5" aria-hidden="true" /></span> }}
        menu={MENU}
        actions={cuenta}
      />
    </header>
  )
}
