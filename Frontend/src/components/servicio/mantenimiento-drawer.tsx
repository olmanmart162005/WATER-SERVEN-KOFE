import * as React from "react"
import { avisarExito } from "@/lib/avisar"

import { FormDrawer } from "@/components/catalogo-drawers"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useAccionJunta } from "@/hooks/use-modulo"
import { useOpcionesCatalogo } from "@/hooks/use-opciones-catalogo"
import { api, jsonBody } from "@/lib/api"
import { almacenDemo, demoOpsServicio } from "@/lib/demo/fuentes"
import type { Mantenimiento } from "@/lib/modulos/contratos"
import { ETIQUETA_ESTADO_MANTENIMIENTO, ETIQUETA_TIPO_MANTENIMIENTO } from "@/lib/modulos/etiquetas"
import { avisarDemo } from "@/lib/modulos/fuente"
import { aDinero } from "@/lib/modulos/formato"
import { hoyLocal } from "@/lib/operaciones-api"

const SIN_SECTOR = "ninguno"

/** Alta o edición de un mantenimiento. Al marcarlo como resuelto sin fecha, se toma la de hoy. */
export function MantenimientoDrawer({ open, onOpenChange, mantenimiento, esDemo }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  mantenimiento: Mantenimiento | null
  esDemo: boolean
}) {
  const ejecutar = useAccionJunta(almacenDemo)
  const opciones = useOpcionesCatalogo(esDemo)
  const [hoy] = React.useState(hoyLocal)
  const [titulo, setTitulo] = React.useState(mantenimiento?.titulo ?? "")
  const [tipo, setTipo] = React.useState<Mantenimiento["tipo"]>(mantenimiento?.tipo ?? "correctivo")
  const [estado, setEstado] = React.useState<Mantenimiento["estado"]>(mantenimiento?.estado ?? "pendiente")
  const [sector, setSector] = React.useState(mantenimiento?.sectorId ? String(mantenimiento.sectorId) : SIN_SECTOR)
  const [reporte, setReporte] = React.useState(mantenimiento?.fechaReporte ?? hoy)
  const [resolucion, setResolucion] = React.useState(mantenimiento?.fechaResolucion ?? "")
  const [costo, setCosto] = React.useState(mantenimiento?.costo ?? "0.00")
  const [responsable, setResponsable] = React.useState(mantenimiento?.responsable ?? "")
  const [descripcion, setDescripcion] = React.useState(mantenimiento?.descripcion ?? "")
  const costoValido = aDinero(costo) !== null
  const resolucionInvalida = resolucion !== "" && resolucion < reporte
  const valido = titulo.trim() !== "" && reporte !== "" && costoValido && !resolucionInvalida
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={mantenimiento ? "Editar mantenimiento" : "Registrar mantenimiento"}
      descripcion="Trabajos preventivos o correctivos sobre la red y sus instalaciones."
      etiquetaGuardar={mantenimiento ? "Guardar cambios" : "Registrar"}
      valido={valido}
      onSubmit={async () => {
        const fechaResolucion = resolucion || (estado === "resuelto" ? hoy : "")
        const cuerpo = {
          titulo: titulo.trim(), descripcion: descripcion.trim() || null, tipo, sectorId: sector === SIN_SECTOR ? null : Number(sector),
          fechaReporte: reporte, fechaResolucion: fechaResolucion || null, estado, costo: aDinero(costo), responsable: responsable.trim() || null,
        }
        await ejecutar({
          esDemo,
          real: (base) => api(`${base}/mantenimientos${mantenimiento ? `/${mantenimiento.mantenimientoId}` : ""}`, { method: mantenimiento ? "PATCH" : "POST", body: jsonBody(cuerpo) }),
          demo: (e) => {
            const entrada = { ...cuerpo, descripcion: cuerpo.descripcion ?? "", costo: cuerpo.costo ?? "0.00", responsable: cuerpo.responsable ?? "" }
            return mantenimiento ? demoOpsServicio!.editarMantenimiento(e, mantenimiento.mantenimientoId, entrada) : demoOpsServicio!.crearMantenimiento(e, entrada)
          },
        })
        if (esDemo) avisarDemo()
        else avisarExito(mantenimiento ? "Mantenimiento actualizado" : "Mantenimiento registrado")
      }}
    >
      <Field>
        <FieldLabel htmlFor="titulo-mantenimiento">Título</FieldLabel>
        <Input id="titulo-mantenimiento" maxLength={150} value={titulo} onChange={(e) => setTitulo(e.target.value)} aria-required="true" />
      </Field>
      <Field>
        <FieldLabel htmlFor="tipo-mantenimiento">Tipo</FieldLabel>
        <Select value={tipo} onValueChange={(v) => setTipo(v as Mantenimiento["tipo"])}>
          <SelectTrigger id="tipo-mantenimiento"><SelectValue /></SelectTrigger>
          <SelectContent>{(Object.keys(ETIQUETA_TIPO_MANTENIMIENTO) as Mantenimiento["tipo"][]).map((t) => <SelectItem key={t} value={t}>{ETIQUETA_TIPO_MANTENIMIENTO[t]}</SelectItem>)}</SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="sector-mantenimiento">Sector (opcional)</FieldLabel>
        <Select value={sector} onValueChange={setSector}>
          <SelectTrigger id="sector-mantenimiento"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={SIN_SECTOR}>Sin sector (toda la red)</SelectItem>
            {opciones.sectores.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.nombre}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="estado-mantenimiento">Estado</FieldLabel>
        <Select value={estado} onValueChange={(v) => setEstado(v as Mantenimiento["estado"])}>
          <SelectTrigger id="estado-mantenimiento"><SelectValue /></SelectTrigger>
          <SelectContent>{(Object.keys(ETIQUETA_ESTADO_MANTENIMIENTO) as Mantenimiento["estado"][]).map((s) => <SelectItem key={s} value={s}>{ETIQUETA_ESTADO_MANTENIMIENTO[s]}</SelectItem>)}</SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="reporte-mantenimiento">Fecha del reporte</FieldLabel>
        <Input id="reporte-mantenimiento" type="date" value={reporte} onChange={(e) => setReporte(e.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="resolucion-mantenimiento">Fecha de resolución (opcional)</FieldLabel>
        <Input id="resolucion-mantenimiento" type="date" min={reporte} value={resolucion} onChange={(e) => setResolucion(e.target.value)} aria-invalid={resolucionInvalida} />
        <FieldDescription className={resolucionInvalida ? "text-destructive" : ""}>{resolucionInvalida ? "No puede ser anterior a la fecha del reporte." : "Si lo marcás como resuelto y la dejás vacía, se usa la de hoy."}</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="costo-mantenimiento">Costo</FieldLabel>
        <Input id="costo-mantenimiento" inputMode="decimal" value={costo} onChange={(e) => setCosto(e.target.value)} aria-invalid={!costoValido} />
        <FieldDescription>Para reflejarlo en el libro, registrá el gasto en Finanzas.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="responsable-mantenimiento">Responsable (opcional)</FieldLabel>
        <Input id="responsable-mantenimiento" maxLength={100} value={responsable} onChange={(e) => setResponsable(e.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="descripcion-mantenimiento">Descripción (opcional)</FieldLabel>
        <Textarea id="descripcion-mantenimiento" maxLength={500} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
      </Field>
    </FormDrawer>
  )
}
