import * as React from "react"
import { avisarExito } from "@/lib/avisar"

import { CampoEstado, FormDrawer } from "@/components/catalogo-drawers"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useAccionJunta } from "@/hooks/use-modulo"
import { useOpcionesCatalogo } from "@/hooks/use-opciones-catalogo"
import { api, jsonBody } from "@/lib/api"
import type { Interrupcion } from "@/lib/modulos/contratos"
import { instanteALocal, localAInstante } from "@/lib/modulos/formato"

/** Alta o edición de una interrupción del servicio por calle. La fecha de fin, si se indica, debe ser posterior a la de inicio. */
export function InterrupcionDrawer({ open, onOpenChange, interrupcion }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  interrupcion: Interrupcion | null
}) {
  const ejecutar = useAccionJunta()
  const opciones = useOpcionesCatalogo()
  const [calleId, setCalleId] = React.useState(interrupcion ? String(interrupcion.calleId) : "")
  const [motivo, setMotivo] = React.useState(interrupcion?.motivo ?? "")
  const [programada, setProgramada] = React.useState(interrupcion?.programada ?? true)
  const [inicio, setInicio] = React.useState(() => instanteALocal(interrupcion?.fechaInicio ?? new Date().toISOString()))
  const [fin, setFin] = React.useState(interrupcion?.fechaFin ? instanteALocal(interrupcion.fechaFin) : "")
  const [notificada, setNotificada] = React.useState(interrupcion?.notificada ?? false)
  const [medio, setMedio] = React.useState(interrupcion?.medioNotificacion ?? "")
  const inicioEditado = !interrupcion || inicio !== instanteALocal(interrupcion.fechaInicio)
  const finEditado = !interrupcion || fin !== (interrupcion.fechaFin ? instanteALocal(interrupcion.fechaFin) : "")
  const datos = {
    calleId: Number(calleId), motivo: motivo.trim(), programada, fechaInicio: inicioEditado ? localAInstante(inicio) : interrupcion.fechaInicio,
    fechaFin: finEditado ? (fin ? localAInstante(fin) : null) : interrupcion.fechaFin, notificada, medioNotificacion: notificada ? medio.trim() || null : null,
  }
  // El control muestra minutos: no reenviar un instante no editado evita perder sus segundos/microsegundos.
  const cuerpo = interrupcion ? {
    ...(datos.calleId !== interrupcion.calleId ? { calleId: datos.calleId } : {}),
    ...(datos.motivo !== interrupcion.motivo ? { motivo: datos.motivo } : {}),
    ...(datos.programada !== interrupcion.programada ? { programada: datos.programada } : {}),
    ...(inicioEditado ? { fechaInicio: datos.fechaInicio } : {}),
    ...(finEditado ? { fechaFin: datos.fechaFin } : {}),
    ...(datos.notificada !== interrupcion.notificada ? { notificada: datos.notificada } : {}),
    ...(datos.medioNotificacion !== interrupcion.medioNotificacion ? { medioNotificacion: datos.medioNotificacion } : {}),
  } : datos
  const finInvalido = datos.fechaFin !== null && inicio !== "" && (inicioEditado || finEditado) && Date.parse(datos.fechaFin) <= Date.parse(datos.fechaInicio)
  const valido = calleId !== "" && motivo.trim() !== "" && inicio !== "" && !finInvalido && Object.keys(cuerpo).length > 0
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={interrupcion ? "Editar interrupción" : "Registrar interrupción"}
      descripcion="Corte del agua en una calle, programado o por una falla."
      etiquetaGuardar={interrupcion ? "Guardar cambios" : "Registrar"}
      valido={valido}
      onSubmit={async () => {
        await ejecutar({
          real: (base) => api(`${base}/interrupciones${interrupcion ? `/${interrupcion.interrupcionId}` : ""}`, { method: interrupcion ? "PATCH" : "POST", body: jsonBody(cuerpo) }),
        })
        avisarExito(interrupcion ? "Interrupción actualizada" : "Interrupción registrada")
      }}
    >
      <Field>
        <FieldLabel htmlFor="calle-interrupcion">Calle afectada</FieldLabel>
        <Select value={calleId} onValueChange={setCalleId}>
          <SelectTrigger id="calle-interrupcion"><SelectValue placeholder="Elegí una calle" /></SelectTrigger>
          <SelectContent>
            {opciones.calles.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.nombre} · {opciones.sectores.find((s) => s.id === c.sectorId)?.nombre ?? "Sin sector"}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="motivo-interrupcion">Motivo</FieldLabel>
        <Textarea id="motivo-interrupcion" maxLength={250} value={motivo} onChange={(e) => setMotivo(e.target.value)} aria-required="true" />
      </Field>
      <CampoEstado id="programada-interrupcion" etiqueta="Interrupción programada" checked={programada} onChange={setProgramada} />
      <Field>
        <FieldLabel htmlFor="inicio-interrupcion">Inicio</FieldLabel>
        <Input id="inicio-interrupcion" type="datetime-local" value={inicio} onChange={(e) => setInicio(e.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="fin-interrupcion">Fin (opcional)</FieldLabel>
        <Input id="fin-interrupcion" type="datetime-local" value={fin} onChange={(e) => setFin(e.target.value)} aria-invalid={finInvalido} />
        <FieldDescription className={finInvalido ? "text-destructive" : ""}>{finInvalido ? "El fin debe ser posterior al inicio." : "Déjalo vacío mientras el servicio siga cortado."}</FieldDescription>
      </Field>
      <CampoEstado id="notificada-interrupcion" etiqueta="Se avisó a los abonados" checked={notificada} onChange={setNotificada} />
      {notificada && (
        <Field>
          <FieldLabel htmlFor="medio-interrupcion">Medio del aviso (opcional)</FieldLabel>
          <Input id="medio-interrupcion" maxLength={80} value={medio} onChange={(e) => setMedio(e.target.value)} placeholder="Ej.: Perifoneo, WhatsApp" />
        </Field>
      )}
    </FormDrawer>
  )
}
