import { DropletIcon } from "lucide-react"
import { Link } from "react-router"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

const PASOS = [
  {
    titulo: "Datos de la junta",
    texto: "Nombre, departamento, municipio y estado de la junta.",
  },
  {
    titulo: "Parámetros",
    texto:
      "Meses de mora para suspender, día de vencimiento, moneda y costos de reconexión, pegue, multa y reposición de talonario.",
  },
  {
    titulo: "Tarifas y catálogos",
    texto: "Tipos de tarifa, sectores y categorías financieras.",
  },
  {
    titulo: "Administrador",
    texto: "Usuario que gestionará la junta, con su contraseña temporal.",
  },
]

const PREGUNTAS = [
  {
    pregunta: "¿Puedo gestionar más de una junta?",
    respuesta:
      "Sí. Un usuario puede tener acceso a varias juntas y cambiar entre ellas desde el selector de junta. En cada una puede tener un rol distinto.",
  },
  {
    pregunta: "¿Cómo se controla quién puede hacer qué?",
    respuesta:
      "Con roles y permisos. Cada rol define, módulo por módulo, si puede ver, crear, editar o eliminar. Los roles se asignan al registrar o editar un usuario.",
  },
  {
    pregunta: "¿Se guarda el historial de cambios?",
    respuesta:
      "Sí. La bitácora registra la fecha, el usuario, la acción, la tabla y el registro afectado. Se puede filtrar por fechas, usuario, acción y tabla, y exportar a CSV.",
  },
  {
    pregunta: "¿Qué parámetros puedo configurar?",
    respuesta:
      "Los meses de mora para suspender, el día de vencimiento mensual, la moneda, el costo de reconexión y de pegue, la multa por inasistencia y la reposición de talonario. Se editan en cualquier momento desde la junta.",
  },
]

export function PasosSection() {
  return (
    <section id="pasos" className="container mx-auto flex flex-col gap-10 px-4 py-16">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
        <h2 className="text-3xl font-bold tracking-tight">Primeros pasos</h2>
        <p className="text-muted-foreground">
          Una junta nueva se crea en 4 pasos.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PASOS.map((p, i) => (
          <Card key={p.titulo}>
            <CardHeader>
              <Badge variant="outline" className="w-fit">
                Paso {i + 1}
              </Badge>
              <CardTitle>{p.titulo}</CardTitle>
              <CardDescription>{p.texto}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </section>
  )
}

export function PreguntasSection() {
  return (
    <section id="preguntas" className="bg-muted py-16">
      <div className="container mx-auto flex max-w-3xl flex-col gap-10 px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <h2 className="text-3xl font-bold tracking-tight">Preguntas frecuentes</h2>
        </div>

        <Accordion type="single" collapsible defaultValue="p0">
          {PREGUNTAS.map((p, i) => (
            <AccordionItem key={p.pregunta} value={`p${i}`}>
              <AccordionTrigger>{p.pregunta}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                {p.respuesta}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}

export function LlamadoSection() {
  return (
    <section className="container mx-auto px-4 py-16">
      <Card className="mx-auto max-w-3xl text-center">
        <CardHeader>
          <CardTitle className="text-2xl">Empieza a administrar tu junta</CardTitle>
          <CardDescription>
            Crea una cuenta, registra tu junta y configura sus parámetros.
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-center gap-3">
          <Button asChild>
            <Link to="/registro">Crear cuenta</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/login">Iniciar sesión</Link>
          </Button>
        </CardFooter>
      </Card>
    </section>
  )
}

export function LandingFooter() {
  return (
    <footer>
      <Separator />
      <div className="container mx-auto flex flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground">
        <Link to="/" className="flex items-center gap-2 font-semibold text-foreground">
          <DropletIcon className="size-5" />
          JuntasAgua
        </Link>
        <nav className="flex gap-1">
          <Button variant="link" size="sm" asChild>
            <a href="#funciones">Funciones</a>
          </Button>
          <Button variant="link" size="sm" asChild>
            <a href="#preguntas">Preguntas</a>
          </Button>
          <Button variant="link" size="sm" asChild>
            <Link to="/login">Iniciar sesión</Link>
          </Button>
        </nav>
        <p>© 2026 JuntasAgua</p>
      </div>
    </footer>
  )
}
