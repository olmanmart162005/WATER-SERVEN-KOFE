import {
  CalendarDaysIcon,
  ChartNoAxesColumnIcon,
  ClipboardListIcon,
  CreditCardIcon,
  LandmarkIcon,
  LayersIcon,
  ShieldIcon,
  UsersIcon,
  WrenchIcon,
} from "lucide-react"

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const FUNCIONES = [
  {
    titulo: "Abonados y conexiones",
    texto:
      "Fichas de abonados y conexiones, historial de estados, talonarios y reclamos.",
    icono: UsersIcon,
  },
  {
    titulo: "Cobros y pagos",
    texto:
      "Generación de mensualidades, cargos, registro de pagos, recibos y estado de cuenta. Los pagos se pueden anular indicando el motivo.",
    icono: CreditCardIcon,
  },
  {
    titulo: "Servicio",
    texto:
      "Reporte de morosidad, suspensiones, reconexiones y solicitudes de pegue.",
    icono: WrenchIcon,
  },
  {
    titulo: "Asambleas",
    texto: "Registro de asambleas y de asistencias, con multa por inasistencia.",
    icono: CalendarDaysIcon,
  },
  {
    titulo: "Finanzas y reportes",
    texto:
      "Categorías de ingresos y gastos, y reportes para presentar las cuentas de la junta.",
    icono: LandmarkIcon,
  },
  {
    titulo: "Catálogos y configuración",
    texto:
      "Sectores, calles, tipos de tarifa y tarifas, además de los parámetros de cobro: meses de mora, día de vencimiento, moneda y costos.",
    icono: LayersIcon,
  },
  {
    titulo: "Usuarios, roles y permisos",
    texto:
      "Cada usuario tiene un rol, y cada rol define qué puede ver, crear, editar o eliminar en cada módulo.",
    icono: ShieldIcon,
  },
  {
    titulo: "Bitácora",
    texto:
      "Registro de las acciones realizadas, con usuario, tabla, registro afectado y dirección IP. Se puede filtrar y exportar.",
    icono: ClipboardListIcon,
  },
  {
    titulo: "Varias juntas",
    texto:
      "Un mismo usuario puede acceder a varias juntas y cambiar entre ellas desde el selector de junta.",
    icono: ChartNoAxesColumnIcon,
  },
]

export function FuncionesSection() {
  return (
    <section id="funciones" className="bg-muted py-16">
      <div className="container mx-auto flex flex-col gap-10 px-4">
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
          <h2 className="text-3xl font-bold tracking-tight">Funciones</h2>
          <p className="text-muted-foreground">
            Los módulos que incluye el sistema para administrar una junta.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FUNCIONES.map(({ titulo, texto, icono: Icono }) => (
            <Card key={titulo}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Icono className="size-4" /> {titulo}
                </CardTitle>
                <CardDescription>{texto}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
