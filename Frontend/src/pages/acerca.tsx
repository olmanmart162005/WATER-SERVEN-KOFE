import { Link } from "react-router"

import { LandingNavbar } from "@/components/landing/navbar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const SECCIONES = [
  { id: "resumen", titulo: "Resumen ejecutivo" },
  { id: "problema", titulo: "El problema" },
  { id: "solucion", titulo: "La solución" },
  { id: "destinatarios", titulo: "Para quién es" },
  { id: "ofrece", titulo: "Qué ofrece hoy" },
  { id: "ciclo-cobro", titulo: "Cómo funciona un ciclo de cobro" },
  { id: "seguridad", titulo: "Confianza y seguridad" },
  { id: "proyecto", titulo: "Sobre el proyecto" },
  { id: "acceso", titulo: "Llamado a la acción" },
]

export default function AcercaPage() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <LandingNavbar />
      <main className="mx-auto flex max-w-7xl flex-col gap-12 px-6 pt-32 pb-24">
        <header className="flex max-w-4xl flex-col items-start gap-6">
          <Badge variant="outline">Informe ejecutivo</Badge>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            Water Seven: administración clara para las juntas de agua
          </h1>
          <Button variant="outline" asChild><Link to="/">Volver al inicio</Link></Button>
        </header>
        <div className="grid items-start gap-12 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-24">
            <Card>
              <CardHeader><CardTitle>En este informe</CardTitle></CardHeader>
              <CardContent>
                <nav aria-label="Índice del informe">
                  <ul className="flex flex-col gap-2">
                    {SECCIONES.map(({ id, titulo }) => (
                      <li key={id}>
                        <Button variant="ghost" className="h-auto w-full justify-start whitespace-normal text-left" asChild>
                          <a href={`#${id}`}>{titulo}</a>
                        </Button>
                      </li>
                    ))}
                  </ul>
                </nav>
              </CardContent>
            </Card>
          </aside>
          <article className="flex min-w-0 flex-col gap-12 leading-7 [&_section]:scroll-mt-24 [&_section]:flex [&_section]:flex-col [&_section]:gap-5 [&_h2]:text-2xl [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-2">
            <section id="resumen" aria-labelledby="resumen-titulo">
              <h2 id="resumen-titulo">Resumen ejecutivo</h2>
              <p>
                Water Seven es un sistema web de gestión para juntas de agua comunitarias de Honduras. Reúne en una sola herramienta el registro de abonados y conexiones, el cobro de mensualidades, el registro de pagos con recibo, el control de la mora y la bitácora de las acciones realizadas. Cada junta trabaja con sus propios datos, aislados de los de las demás, y cada persona accede solo a lo que su rol le permite.
              </p>
              <p>
                El sistema nació en Choluteca, como un proyecto de vinculación de la Universidad Católica de Honduras, Campus Dios Espíritu Santo, y se desarrolló con prácticas profesionales de seguridad, pruebas automáticas y documentación abierta.
              </p>
            </section>
            <section id="problema" aria-labelledby="problema-titulo">
              <h2 id="problema-titulo">El problema</h2>
              <p>
                Administrar una junta de agua es una tarea de confianza y de constancia. En muchas comunidades todavía se hace con cuadernos, recibos manuscritos y hojas de cálculo. Eso trae problemas conocidos.
              </p>
              <ul>
                <li>Es difícil saber quién está al día y quién no sin revisar páginas a mano.</li>
                <li>Los saldos dependen de la memoria o del cuidado de una sola persona.</li>
                <li>Cuando cambia la directiva, la información se pierde o se interpreta distinto.</li>
                <li>Resulta complicado rendir cuentas a la comunidad, porque no hay un registro único y verificable.</li>
              </ul>
            </section>
            <section id="solucion" aria-labelledby="solucion-titulo">
              <h2 id="solucion-titulo">La solución</h2>
              <p>
                Water Seven ordena esa operación. Cada abonado tiene su ficha, cada conexión sus datos y estado, y cada cobro su detalle. El sistema calcula los cargos del mes, aplica los pagos según el vencimiento de los cargos, emite el recibo correlativo y permite consultar los meses de mora de cada conexión. Los cambios importantes quedan en una bitácora con el nombre de quien los hizo.
              </p>
              <figure className="flex flex-col gap-3">
                <Card>
                  <img
                    src="/landing/dashboard-light.png"
                    alt="Vista de referencia del panel de una junta de agua con tarjetas de indicadores y una tabla de conexiones"
                    width={2160}
                    height={1350}
                    className="block h-auto w-full dark:hidden"
                  />
                  <img
                    src="/landing/dashboard-dark.png"
                    alt="Vista de referencia del panel de una junta de agua con tarjetas de indicadores y una tabla de conexiones"
                    width={2160}
                    height={1350}
                    className="hidden h-auto w-full dark:block"
                  />
                </Card>
                <figcaption className="text-sm text-muted-foreground">Vista de referencia del panel de una junta de agua.</figcaption>
              </figure>
            </section>
            <section id="destinatarios" aria-labelledby="destinatarios-titulo">
              <h2 id="destinatarios-titulo">Para quién es</h2>
              <ul>
                <li><strong>Directivas y tesoreros de juntas de agua</strong>, que necesitan cobrar con orden y rendir cuentas con claridad.</li>
                <li><strong>Administradores</strong>, que gestionan usuarios, catálogos y la configuración de cobro de su junta.</li>
                <li><strong>Coordinadores y supervisores</strong>, que necesitan ver la actividad y la mora sin depender de reportes manuales.</li>
                <li><strong>Comunidades</strong>, que ganan transparencia sobre el uso de sus cuotas.</li>
              </ul>
              <p>
                Está pensado para la realidad de las juntas de agua de Honduras. La moneda por defecto es el lempira, y cada junta define su día de vencimiento, sus meses de mora y sus costos.
              </p>
            </section>
            <section id="ofrece" aria-labelledby="ofrece-titulo">
              <h2 id="ofrece-titulo">Qué ofrece hoy</h2>
              <ul>
                <li><strong>Abonados.</strong> Registro con nombre, documento y fecha de nacimiento, búsqueda rápida y estado activo o inactivo. La tarifa de tercera edad se aplica automáticamente según la fecha de nacimiento y las tarifas configuradas.</li>
                <li><strong>Conexiones.</strong> Cada conexión pasa por etapas claras de solicitada, activa, suspendida o cancelada, con su código, sector y calle.</li>
                <li><strong>Cobros.</strong> Generación de las mensualidades de cada periodo, cargos anticipados y cargo de pegue. Un cargo se puede anular indicando el motivo.</li>
                <li><strong>Pagos y recibos.</strong> Pagos totales o parciales, por efectivo, transferencia u otros métodos, con número de recibo correlativo. Los pagos se pueden anular con motivo y los de transferencia se verifican.</li>
                <li><strong>Control de mora.</strong> Cada junta define cuántos meses de atraso permite. El sistema ayuda a suspender y a reconectar el servicio con su cobro de reconexión.</li>
                <li><strong>Catálogos y tarifas.</strong> Sectores, calles y tipos de tarifa, con fechas de vigencia que no se pueden traslapar.</li>
                <li><strong>Calendario de distribución.</strong> Programación del reparto de agua por sector y fecha.</li>
                <li><strong>Usuarios, roles y permisos.</strong> Cada persona tiene su cuenta y su rol, y el sistema verifica los permisos en cada acción.</li>
                <li><strong>Bitácora.</strong> Registro de las acciones realizadas, con usuario, junta, fecha y dirección de origen, con filtros para consultarlo.</li>
                <li><strong>Varias juntas.</strong> El sistema administra varias juntas a la vez, sin mezclar sus datos.</li>
              </ul>
            </section>
            <section id="ciclo-cobro" aria-labelledby="ciclo-cobro-titulo">
              <h2 id="ciclo-cobro-titulo">Cómo funciona un ciclo de cobro</h2>
              <ol>
                <li>Se registra el <strong>abonado</strong> y su <strong>conexión</strong>.</li>
                <li>Se <strong>activa</strong> la conexión cuando cumple los requisitos.</li>
                <li>Cada mes se generan las <strong>mensualidades</strong> con la tarifa vigente.</li>
                <li>El abonado paga y el sistema aplica el pago según el vencimiento de los cargos y emite el <strong>recibo</strong>.</li>
                <li>Si el atraso llega al límite de la junta, la conexión puede <strong>suspenderse</strong>.</li>
                <li>Al ponerse al día, se <strong>reconecta</strong> con su cargo correspondiente.</li>
                <li>Todo el recorrido queda en la <strong>bitácora</strong>.</li>
              </ol>
            </section>
            <section id="seguridad" aria-labelledby="seguridad-titulo">
              <h2 id="seguridad-titulo">Confianza y seguridad</h2>
              <ul>
                <li>Las contraseñas se guardan con un método moderno que impide leerlas, aun para el equipo técnico.</li>
                <li>Las sesiones se cierran de verdad al salir y se renuevan de forma segura.</li>
                <li>Los permisos se verifican en el servidor en cada acción.</li>
                <li>Cada junta ve únicamente su información.</li>
                <li>Las operaciones importantes y su registro de bitácora se guardan juntas. Si el registro falla, la operación no se realiza.</li>
                <li>El sistema se prueba de forma automática con cientos de pruebas, incluidos casos de acceso indebido.</li>
              </ul>
            </section>
            <section id="proyecto" aria-labelledby="proyecto-titulo">
              <h2 id="proyecto-titulo">Sobre el proyecto</h2>
              <p>
                Water Seven es un proyecto de vinculación con la sociedad para juntas de agua, desarrollado en la asignatura <strong>Seminario - Taller de Software</strong> de la carrera de <strong>Ingeniería en Ciencias de la Computación</strong>, en la <strong>Universidad Católica de Honduras, Campus Dios Espíritu Santo</strong>, en Choluteca. Fue construido por un equipo de estudiantes de diseño y experiencia de usuario, desarrollo, base de datos y control de calidad, con la guía de un ingeniero supervisor.
              </p>
            </section>
            <section id="acceso" aria-labelledby="acceso-titulo">
              <h2 id="acceso-titulo">Llamado a la acción</h2>
              <p>Inicia sesión para explorar el sistema.</p>
              {/* TODO: agregar el canal de contacto cuando el responsable lo defina. */}
              <div><Button variant="outline" asChild><Link to="/login">Iniciar sesión</Link></Button></div>
            </section>
          </article>
        </div>
      </main>
    </div>
  )
}
