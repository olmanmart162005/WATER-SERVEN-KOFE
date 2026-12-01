import * as React from "react"
import {
  BookOpenIcon, BotIcon, ChartPieIcon, CircleAlertIcon, ClipboardCheckIcon, FileCheck2Icon, HistoryIcon, LandmarkIcon, Loader2Icon, MessageSquareIcon,
  PauseCircleIcon, RotateCcwIcon, SendIcon, SparklesIcon, TagIcon, UserCogIcon, UserIcon, UsersIcon, WalletIcon,
} from "lucide-react"
import { motion, AnimatePresence } from "motion/react"

import { DatosIa } from "@/components/ia/datos-ia"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import type { MensajeIa } from "@/hooks/use-asistente-ia"
import type { CapacidadesIa } from "@/lib/modulos/contratos-ia"
import { fechaHora } from "@/lib/modulos/formato"

/** Preguntas sugeridas: al elegir una se envía tal cual. `requiere` son las capacidades que deben estar disponibles. */
const SUGERENCIAS = [
  { titulo: "Resumen de abonados", pregunta: "Dame un resumen de los abonados.", icono: UsersIcon, requiere: ["IA-01"] },
  { titulo: "Estado de cuentas", pregunta: "¿Cuál es el estado general de las cuentas?", icono: ChartPieIcon, requiere: ["IA-02"] },
  { titulo: "Recaudación del mes", pregunta: "¿Cuánto hemos recaudado este mes?", icono: WalletIcon, requiere: ["IA-03"] },
  { titulo: "Pagos por verificar", pregunta: "¿Cuántas transferencias y depósitos faltan por verificar?", icono: ClipboardCheckIcon, requiere: ["IA-05"] },
  { titulo: "Reclamos pendientes", pregunta: "¿Cuántos reclamos hay pendientes y cuánto tardamos en responder?", icono: MessageSquareIcon, requiere: ["IA-04"] },
  { titulo: "Suspensiones", pregunta: "¿Cuántas conexiones están suspendidas y cuántas toca suspender?", icono: PauseCircleIcon, requiere: ["IA-06"] },
  { titulo: "Resumen financiero", pregunta: "¿Cuánto dinero hay en las cuentas y cuánto entró y salió este mes?", icono: LandmarkIcon, requiere: ["IA-07"] },
  { titulo: "Conciliaciones", pregunta: "¿Cuadró la última conciliación?", icono: FileCheck2Icon, requiere: ["IA-08"] },
  { titulo: "Tarifas y reglas", pregunta: "¿Cuánto cuesta la mensualidad y cuáles son las reglas de cobro?", icono: TagIcon, requiere: ["IA-09"] },
  { titulo: "Usuarios y roles", pregunta: "¿Cuántas personas hay en cada rol y cuántas invitaciones están pendientes?", icono: UserCogIcon, requiere: ["IA-10"] },
  { titulo: "Actividad del mes", pregunta: "¿Cuánta actividad hubo este mes en el sistema?", icono: HistoryIcon, requiere: ["IA-11"] },
  { titulo: "¿Cómo cobro un pago?", pregunta: "¿Cómo cobro un pago en la caja?", icono: BookOpenIcon, requiere: ["IA-12"] },
] as const

export function SugerenciasIa({ capacidades, deshabilitado, onElegir }: { capacidades: CapacidadesIa | null; deshabilitado: boolean; onElegir: (p: string) => void }) {
  const disponibles = new Set(capacidades?.capacidades.filter((c) => c.disponible).map((c) => c.codigo) ?? [])
  const visibles = SUGERENCIAS.filter((s) => s.requiere.every((c) => disponibles.has(c)))
  if (visibles.length === 0) return null
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {visibles.map((s, i) => (
        <motion.div key={s.titulo} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: i * 0.04 }}>
          <Button variant="outline" disabled={deshabilitado} onClick={() => onElegir(s.pregunta)}
            className="h-auto w-full items-start justify-start gap-3 p-4 text-left whitespace-normal transition-colors hover:border-primary/50">
            <s.icono className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="space-y-0.5"><span className="block font-medium">{s.titulo}</span><span className="block text-xs font-normal text-muted-foreground">{s.pregunta}</span></span>
          </Button>
        </motion.div>
      ))}
    </div>
  )
}

function Avatar({ rol }: { rol: MensajeIa["rol"] }) {
  const Icono = rol === "usuario" ? UserIcon : BotIcon
  return <span aria-hidden="true" className={`flex size-8 shrink-0 items-center justify-center rounded-full ${rol === "usuario" ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground"}`}><Icono className="size-4" /></span>
}

export function MensajesIa({ mensajes, enviando, onReintentar }: { mensajes: MensajeIa[]; enviando: boolean; onReintentar: (id: string) => void }) {
  const fin = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => { fin.current?.scrollIntoView({ behavior: "smooth", block: "end" }) }, [mensajes.length, enviando])
  return (
    <ol aria-label="Conversación con el asistente" aria-live="polite" className="space-y-5">
      <AnimatePresence initial={false}>
        {mensajes.map((m) => (
          <motion.li key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-3 ${m.rol === "usuario" ? "flex-row-reverse" : ""}`}>
            <Avatar rol={m.rol} />
            <div className={`min-w-0 space-y-2 ${m.rol === "usuario" ? "max-w-[85%] text-right" : "flex-1"}`}>
              <div className={`inline-block rounded-2xl px-4 py-2.5 text-left text-sm leading-relaxed whitespace-pre-wrap ${
                m.rol === "usuario" ? "bg-primary text-primary-foreground" : m.error || m.respuesta?.estado === "error_datos" ? "border border-destructive/40 bg-destructive/5" : "bg-muted"}`}>
                {(m.error || m.respuesta?.estado === "error_datos") && <CircleAlertIcon className="mr-1.5 inline size-4 text-destructive" aria-hidden="true" />}
                {m.texto}
              </div>
              {m.respuesta?.capacidades.map((c) => <DatosIa key={c.codigo + JSON.stringify(c.argumentos)} capacidad={c} />)}
              <div className={`flex flex-wrap items-center gap-2 text-xs text-muted-foreground ${m.rol === "usuario" ? "justify-end" : ""}`}>
                <time dateTime={m.fecha}>{fechaHora(m.fecha)}</time>
                {m.respuesta?.estado === "respondida" && <Badge variant="outline" className="text-[10px]">Verificado con datos del sistema</Badge>}
                {m.error && <Button size="sm" variant="ghost" className="h-7" onClick={() => onReintentar(m.id)}><RotateCcwIcon />Reintentar</Button>}
              </div>
            </div>
          </motion.li>
        ))}
        {enviando && (
          <motion.li key="pensando" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex gap-3" role="status">
            <Avatar rol="asistente" />
            <div className="flex-1 space-y-2">
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2Icon className="size-4 animate-spin" aria-hidden="true" />Consultando los datos de la junta…</p>
              <Skeleton className="h-4 w-3/4" /><Skeleton className="h-24 w-full" />
            </div>
          </motion.li>
        )}
      </AnimatePresence>
      <div ref={fin} />
    </ol>
  )
}

export function EntradaIa({ enviando, deshabilitado, onEnviar }: { enviando: boolean; deshabilitado: boolean; onEnviar: (texto: string) => void }) {
  const [texto, setTexto] = React.useState("")
  const enviar = () => { if (texto.trim().length >= 2 && !enviando) { onEnviar(texto); setTexto("") } }
  return (
    <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); enviar() }}>
      <label htmlFor="pregunta-ia" className="sr-only">Escribe tu pregunta</label>
      <Textarea id="pregunta-ia" value={texto} maxLength={500} rows={1} disabled={deshabilitado}
        placeholder="Pregunta sobre tu junta o cómo hacer algo en el sistema…" className="max-h-40 min-h-11 resize-none"
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviar() } }} />
      <Button type="submit" size="icon" className="size-11 shrink-0" disabled={deshabilitado || enviando || texto.trim().length < 2} aria-label="Enviar pregunta">
        {enviando ? <Loader2Icon className="animate-spin" /> : <SendIcon />}
      </Button>
    </form>
  )
}

export function PresentacionIa({ capacidades, cargando }: { capacidades: CapacidadesIa | null; cargando: boolean }) {
  return (
    <Card className="gap-3 border-primary/20 bg-linear-to-br from-primary/5 to-transparent py-5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><SparklesIcon className="size-5 text-primary" aria-hidden="true" />¿Qué quieres saber de tu junta?</CardTitle>
        <CardDescription>Respondo con datos reales del sistema, solo de la junta seleccionada y sin modificar nada.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-1.5">
        {cargando && <Skeleton className="h-6 w-64" />}
        {capacidades?.capacidades.map((c) => (
          <Badge key={c.codigo} variant={c.disponible ? "secondary" : "outline"} className={c.disponible ? "" : "text-muted-foreground line-through"}
            title={c.disponible ? c.descripcion : "No disponible para tu rol o deshabilitada"}>{c.nombre}</Badge>
        ))}
      </CardContent>
    </Card>
  )
}
