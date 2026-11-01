import { Link } from "react-router"

import { SectionCards } from "@/components/section-cards"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export function HeroSection() {
  return (
    <section id="inicio" className="container mx-auto flex flex-col gap-10 px-4 py-16">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
        <Badge variant="secondary">Gestión de juntas de agua</Badge>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Administra tu junta de agua en un solo lugar
        </h1>
        <p className="text-lg text-muted-foreground">
          Abonados, conexiones, cobros y pagos, morosidad, asambleas, finanzas
          y reportes, con roles y permisos para cada integrante de la
          directiva.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button size="lg" asChild>
            <Link to="/registro">Crear cuenta</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link to="/login">Iniciar sesión</Link>
          </Button>
        </div>
      </div>

      <div className="@container/main flex flex-col gap-3">
        <p className="text-center text-sm text-muted-foreground">
          Ejemplo de los indicadores del panel de una junta
        </p>
        <SectionCards />
      </div>
    </section>
  )
}
