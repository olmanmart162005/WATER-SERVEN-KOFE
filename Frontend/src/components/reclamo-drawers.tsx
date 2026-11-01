import * as React from "react"
import { ImageIcon, UploadIcon, XIcon } from "lucide-react"

import { FormDrawer } from "@/components/catalogo-drawers"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  ESTADOS_RECLAMO,
  TIPOS_RECLAMO,
  type EstadoReclamo,
  type Reclamo,
  type TipoReclamo,
} from "@/lib/abonados"
import { fechaCorta } from "@/lib/catalogos"

type ConexionOpcion = { id: string; codigo: string; abonado: string }

const SIN_CONEXION = "sin-conexion"

type DrawerBase = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// ---------- Nuevo reclamo ----------

export function NuevoReclamoDrawer({
  open,
  onOpenChange,
  conexiones,
  conexionInicialId,
  onGuardar,
}: DrawerBase & {
  conexiones: ConexionOpcion[]
  conexionInicialId: string | null
  onGuardar: (reclamo: Reclamo) => void
}) {
  const [tipo, setTipo] = React.useState<TipoReclamo>("Reclamo")
  const [conexionId, setConexionId] = React.useState(conexionInicialId ?? SIN_CONEXION)
  const [descripcion, setDescripcion] = React.useState("")
  const [fotos, setFotos] = React.useState<string[]>([])
  const entrada = React.useRef<HTMLInputElement>(null)

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo="Nuevo reclamo"
      descripcion="Registra un reclamo, una solicitud o una consulta del abonado."
      etiquetaGuardar="Registrar reclamo"
      valido={descripcion.trim() !== ""}
      onSubmit={() =>
        onGuardar({
          id: crypto.randomUUID(),
          conexionId: conexionId === SIN_CONEXION ? null : conexionId,
          fecha: new Date().toISOString().slice(0, 10),
          tipo,
          descripcion: descripcion.trim(),
          estado: "Abierto",
          respuesta: "",
          fotos,
        })
      }
    >
      <Field>
        <FieldLabel>Tipo</FieldLabel>
        <RadioGroup
          value={tipo}
          onValueChange={(v) => setTipo(v as TipoReclamo)}
          className="flex flex-wrap gap-6"
        >
          {TIPOS_RECLAMO.map((t) => (
            <div key={t} className="flex items-center gap-2">
              <RadioGroupItem value={t} id={`rec-tipo-${t}`} />
              <Label htmlFor={`rec-tipo-${t}`}>{t}</Label>
            </div>
          ))}
        </RadioGroup>
      </Field>

      <Field>
        <FieldLabel htmlFor="rec-conexion">Conexión (opcional)</FieldLabel>
        <Select value={conexionId} onValueChange={setConexionId}>
          <SelectTrigger id="rec-conexion">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SIN_CONEXION}>Sin conexión</SelectItem>
            {conexiones.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.codigo} · {c.abonado}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field>
        <FieldLabel htmlFor="rec-descripcion">Descripción *</FieldLabel>
        <Textarea
          id="rec-descripcion"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
        />
      </Field>

      <Field>
        <FieldLabel>Fotos (opcional)</FieldLabel>
        <input
          ref={entrada}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            const nuevas = Array.from(e.target.files ?? []).map((f) => URL.createObjectURL(f))
            setFotos((prev) => [...prev, ...nuevas])
            e.target.value = ""
          }}
        />
        <Button
          type="button"
          variant="outline"
          className="border-dashed"
          onClick={() => entrada.current?.click()}
        >
          <UploadIcon /> Adjuntar fotos
        </Button>
        {fotos.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {fotos.map((url) => (
              <li key={url} className="relative">
                <img src={url} alt="Foto adjunta" className="size-16 rounded-md border object-cover" />
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="absolute -top-2 -right-2 size-5 rounded-full"
                  onClick={() => setFotos((prev) => prev.filter((f) => f !== url))}
                >
                  <XIcon />
                  <span className="sr-only">Quitar foto</span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Field>
    </FormDrawer>
  )
}

// ---------- Ver y gestionar un reclamo ----------

const BADGE_ESTADO: Record<EstadoReclamo, "default" | "outline" | "secondary"> = {
  Abierto: "outline",
  "En proceso": "secondary",
  Resuelto: "default",
  Cerrado: "outline",
}

export function GestionarReclamoDrawer({
  open,
  onOpenChange,
  reclamo,
  onGuardar,
}: DrawerBase & {
  reclamo: Reclamo
  onGuardar: (reclamo: Reclamo) => void
}) {
  const cerrado = reclamo.estado === "Cerrado"
  const [estado, setEstado] = React.useState<EstadoReclamo>(reclamo.estado)
  const [respuesta, setRespuesta] = React.useState(reclamo.respuesta)

  // El estado solo avanza: se ofrecen el actual y los siguientes
  const opciones = ESTADOS_RECLAMO.slice(ESTADOS_RECLAMO.indexOf(reclamo.estado))
  const exigeRespuesta = estado === "Resuelto" || estado === "Cerrado"

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={`${reclamo.tipo} del ${fechaCorta(reclamo.fecha)}`}
      descripcion={
        cerrado
          ? "Este reclamo está cerrado y ya no se puede modificar."
          : "Actualiza el estado y registra la respuesta al abonado."
      }
      etiquetaGuardar="Guardar cambios"
      valido={!cerrado && (!exigeRespuesta || respuesta.trim() !== "")}
      onSubmit={() => onGuardar({ ...reclamo, estado, respuesta: respuesta.trim() })}
    >
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">Descripción</p>
        <p className="text-sm">{reclamo.descripcion}</p>
      </div>

      {reclamo.fotos.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {reclamo.fotos.map((url) => (
            <li key={url}>
              <img src={url} alt="Foto adjunta" className="size-16 rounded-md border object-cover" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <ImageIcon className="size-4" /> Sin fotos adjuntas
        </p>
      )}

      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Estado actual</span>
        <Badge variant={BADGE_ESTADO[reclamo.estado]}>{reclamo.estado}</Badge>
      </div>

      <Field>
        <FieldLabel htmlFor="rec-estado">Estado</FieldLabel>
        <Select
          value={estado}
          onValueChange={(v) => setEstado(v as EstadoReclamo)}
          disabled={cerrado}
        >
          <SelectTrigger id="rec-estado">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {opciones.map((e) => (
              <SelectItem key={e} value={e}>
                {e}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="rec-respuesta">
          Respuesta {exigeRespuesta && !cerrado && "*"}
        </FieldLabel>
        <Textarea
          id="rec-respuesta"
          value={respuesta}
          disabled={cerrado}
          onChange={(e) => setRespuesta(e.target.value)}
        />
      </Field>
    </FormDrawer>
  )
}
