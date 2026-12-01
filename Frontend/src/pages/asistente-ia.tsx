import { MessageSquarePlusIcon } from "lucide-react"

import { TituloModulo } from "@/components/ayuda-tutorial"
import { EntradaIa, MensajesIa, PresentacionIa, SugerenciasIa } from "@/components/ia/chat-ia"
import { EstadoModulo } from "@/components/modulo-estado"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { useAsistenteIa } from "@/hooks/use-asistente-ia"

/**
 * Asistente de IA: preguntas en lenguaje natural sobre los datos de la junta (IA-01 a IA-11) y guía de uso del sistema (IA-12).
 * Solo lectura, para todos los usuarios de la junta: cada capacidad exige el permiso de su dato (abonados.ver o cobros.ver).
 * El servidor valida sesión, junta y cada función; el superadministrador no entra.
 */
export default function AsistenteIaPage() {
  const ia = useAsistenteIa()
  const listo = ia.capacidades?.proveedorConfigurado ?? false
  const hayDisponibles = ia.capacidades?.capacidades.some((c) => c.disponible) ?? false
  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3 pt-1">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <TituloModulo modulo="asistente-ia">Asistente de IA KOFE</TituloModulo>
            {ia.capacidades && (
              <Badge variant={listo ? "secondary" : "destructive"} className="gap-1.5">
                <span aria-hidden="true" className={`size-2 rounded-full ${listo ? "bg-primary motion-safe:animate-pulse" : "bg-destructive-foreground"}`} />
                {listo ? "Disponible" : "No configurado"}
              </Badge>
            )}
          </div>
          <p className="max-w-3xl text-sm text-muted-foreground">Pregunta por abonados, mora, cobros, reclamos, finanzas, conciliaciones, tarifas, usuarios o actividad, o cómo hacer algo en el sistema. Las cifras salen de la base de datos de tu junta y cada una respeta los permisos de tu rol.</p>
        </div>
        <Button variant="outline" onClick={ia.nueva} disabled={ia.enviando || ia.mensajes.length === 0}><MessageSquarePlusIcon />Nueva conversación</Button>
      </div>

      <EstadoModulo origen={ia.cargandoCatalogo ? "cargando" : ia.errorCatalogo ? "error" : "api"} error={ia.errorCatalogo} nombre="el asistente" onReintentar={ia.recargarCatalogo}>
        <Card className="flex min-h-[60vh] flex-1 flex-col gap-0 py-0">
          <CardContent className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
            {ia.mensajes.length === 0 ? (
              <div className="mx-auto max-w-3xl space-y-5">
                <PresentacionIa capacidades={ia.capacidades} cargando={ia.cargandoCatalogo} />
                {!listo && ia.capacidades && <p role="alert" className="text-sm text-destructive">El servidor aún no tiene configurada la clave del proveedor de IA. Avisa al responsable técnico.</p>}
                {listo && !hayDisponibles && <p role="alert" className="text-sm text-muted-foreground">Tu rol no tiene permiso para ver abonados ni cobros: puedes escribir, pero el asistente no podrá darte cifras. Pide al administrador de tu junta que te asigne esos permisos.</p>}
                <SugerenciasIa capacidades={ia.capacidades} deshabilitado={!listo || ia.enviando} onElegir={(p) => void ia.enviar(p)} />
              </div>
            ) : (
              <div className="mx-auto max-w-3xl"><MensajesIa mensajes={ia.mensajes} enviando={ia.enviando} onReintentar={ia.reintentar} /></div>
            )}
          </CardContent>
          <CardFooter className="flex-col items-stretch gap-2 border-t p-3 sm:p-4">
            <EntradaIa enviando={ia.enviando} deshabilitado={!listo} onEnviar={(t) => void ia.enviar(t)} />
            <p className="text-center text-[11px] text-muted-foreground">Solo consulta: el asistente no registra, modifica ni elimina información. Enter envía · Shift+Enter nueva línea.</p>
          </CardFooter>
        </Card>
      </EstadoModulo>
    </div>
  )
}
