import { DropletIcon, MenuIcon } from "lucide-react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

const ENLACES = [
  { nombre: "Inicio", href: "#inicio" },
  { nombre: "Funciones", href: "#funciones" },
  { nombre: "Primeros pasos", href: "#pasos" },
  { nombre: "Preguntas", href: "#preguntas" },
]

export function LandingNavbar() {
  return (
    <header className="sticky top-0 z-50 border-b bg-background">
      <div className="container mx-auto flex h-14 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <DropletIcon className="size-5" />
          JuntasAgua
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {ENLACES.map((e) => (
            <Button key={e.href} variant="ghost" size="sm" asChild>
              <a href={e.href}>{e.nombre}</a>
            </Button>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Button variant="outline" size="sm" asChild>
            <Link to="/login">Iniciar sesión</Link>
          </Button>
          <Button size="sm" asChild>
            <Link to="/registro">Crear cuenta</Link>
          </Button>
        </div>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="md:hidden">
              <MenuIcon />
              <span className="sr-only">Abrir menú</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="right">
            <SheetHeader>
              <SheetTitle>JuntasAgua</SheetTitle>
              <SheetDescription>Gestión de juntas de agua</SheetDescription>
            </SheetHeader>
            <nav className="flex flex-col gap-1 px-4">
              {ENLACES.map((e) => (
                <Button key={e.href} variant="ghost" className="justify-start" asChild>
                  <a href={e.href}>{e.nombre}</a>
                </Button>
              ))}
              <Button variant="outline" asChild>
                <Link to="/login">Iniciar sesión</Link>
              </Button>
              <Button asChild>
                <Link to="/registro">Crear cuenta</Link>
              </Button>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
