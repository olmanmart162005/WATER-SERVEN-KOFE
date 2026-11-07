import { DropletIcon, MenuIcon, MoonIcon, SunIcon, XIcon } from "lucide-react"
import * as React from "react"
import { Link } from "react-router"

import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const ENLACES = [
  { nombre: "Inicio", href: "#inicio" },
  { nombre: "Funciones", href: "#funciones" },
  { nombre: "Primeros pasos", href: "#pasos" },
  { nombre: "Preguntas", href: "#preguntas" },
]

function ThemeToggle() {
  const { mode, setMode } = useTheme()
  const dark =
    mode === "dark" ||
    (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)
  return (
    <Button
      variant="ghost"
      size="icon"
      className="rounded-full"
      onClick={() => setMode(dark ? "light" : "dark")}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
      <span className="sr-only">Cambiar tema</span>
    </Button>
  )
}

export function LandingNavbar() {
  const [abierto, setAbierto] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <nav className="fixed z-30 w-full px-2" aria-label="Principal">
      <div
        className={cn(
          "mx-auto mt-2 max-w-6xl px-6 transition-all duration-300 lg:px-12",
          scrolled && "max-w-4xl rounded-full border bg-background/60 backdrop-blur-lg lg:px-6"
        )}
      >
        <div className="relative flex flex-wrap items-center justify-between gap-6 py-2 lg:gap-0 lg:py-2.5">
          <div className="flex w-full items-center justify-between lg:w-auto">
            <Link to="/" aria-label="Inicio" className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <DropletIcon className="size-5" />
              </span>
              <span className="text-lg font-semibold">Water Seven</span>
            </Link>
            <button
              type="button"
              onClick={() => setAbierto((v) => !v)}
              aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={abierto}
              className="-mr-2 p-2 lg:hidden"
            >
              {abierto ? <XIcon className="size-6" /> : <MenuIcon className="size-6" />}
            </button>
          </div>

          <ul className="absolute inset-0 m-auto hidden size-fit gap-8 text-sm lg:flex">
            {ENLACES.map((e) => (
              <li key={e.href}>
                <a href={e.href} className="text-base text-foreground/75 [text-shadow:0_0_14px_var(--background),0_0_28px_var(--background),0_0_44px_var(--background)] duration-150 hover:text-foreground">
                  {e.nombre}
                </a>
              </li>
            ))}
          </ul>

          <div
            className={cn(
              "mb-2 w-full flex-col gap-6 rounded-3xl border bg-background p-6 shadow-2xl shadow-zinc-300/20 lg:m-0 lg:flex lg:w-fit lg:flex-row lg:items-center lg:gap-3 lg:border-transparent lg:bg-transparent lg:p-0 lg:shadow-none dark:shadow-none",
              abierto ? "flex" : "hidden"
            )}
          >
            <ul className="space-y-4 lg:hidden">
              {ENLACES.map((e) => (
                <li key={e.href}>
                  <a
                    href={e.href}
                    onClick={() => setAbierto(false)}
                    className="block text-muted-foreground hover:text-foreground"
                  >
                    {e.nombre}
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button variant="outline" size="sm" className="rounded-full px-3 text-foreground" asChild>
                <Link to="/login">Iniciar sesión</Link>
              </Button>
              <Button size="sm" className="rounded-full px-3" asChild>
                <Link to="/registro">Crear cuenta</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}
