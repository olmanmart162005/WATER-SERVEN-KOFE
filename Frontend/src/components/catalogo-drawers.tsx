import { ErrorCampo, ErrorServidor, useErrorServidor } from "@/components/error-campo"
import { useConfirmarDescarte } from "@/components/descartar-cambios"
import { CampoFecha } from "@/components/campo-fecha"
import * as React from "react"
import { hoyLocal } from "@/lib/operaciones-api"
import { CheckIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  SIN_SECTOR,
  type Calle,
  type Sector,
  type Tarifa,
  type TarifaFormulario,
  type TipoTarifa,
} from "@/lib/catalogos"

/** Estructura común de los drawers: encabezado, formulario y pie con acciones */
export function FormDrawer({
  open,
  onOpenChange,
  titulo,
  descripcion,
  etiquetaGuardar,
  valido,
  onSubmit,
  ancho = "md",
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  titulo: string
  descripcion: string
  etiquetaGuardar: string
  valido: boolean
  onSubmit: () => unknown
  ancho?: "md" | "3xl"
  children: React.ReactNode
}) {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const submitting = React.useRef(false)
  // Cerrar sin guardar (clic fuera, Esc, X o «Cancelar») pregunta si hay cambios; tras guardar se cierra directo.
  const descarte = useConfirmarDescarte(onOpenChange)
  const servidor = useErrorServidor()
  return (
    <Drawer open={open} onOpenChange={(value) => { if (!submitting.current) descarte.onOpenChange(value) }} direction="right">
      {descarte.dialogo}
      <DrawerContent
        {...descarte.propsContenido}
        className={`data-[vaul-drawer-direction=right]:w-full ${
          ancho === "3xl"
            ? "data-[vaul-drawer-direction=right]:sm:max-w-3xl"
            : "data-[vaul-drawer-direction=right]:sm:max-w-md"
        }`}
      >
        <DrawerHeader>
          <DrawerTitle>{titulo}</DrawerTitle>
          <DrawerDescription>{descripcion}</DrawerDescription>
        </DrawerHeader>
        <form
          className="flex min-h-0 flex-1 flex-col"
          aria-busy={busy}
          {...servidor.propsFormulario}
          onSubmit={async (e) => {
            e.preventDefault()
            if (!valido || submitting.current) return
            submitting.current = true
            setBusy(true)
            setError(null)
            servidor.limpiar()
            try { await onSubmit(); onOpenChange(false) }
            catch (reason) { if (!servidor.tratar(reason)) setError((reason as Error).message) }
            finally { submitting.current = false; setBusy(false) }
          }}
        >
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <FieldGroup>{error && <p role="alert" className="text-destructive">{error}</p>}<fieldset disabled={busy} className="flex flex-col gap-6"><ErrorServidor valor={servidor.valor}>{children}</ErrorServidor></fieldset></FieldGroup>
          </div>
          <DrawerFooter className="flex-row justify-between border-t">
            <Button type="button" variant="outline" disabled={busy} onClick={() => descarte.onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!valido || busy}>
              <CheckIcon /> {busy ? "Guardando…" : etiquetaGuardar}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  )
}

type DrawerBase<T> = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** null = crear; con valor = editar */
  item: T | null
}

export function CampoEstado({
  id,
  etiqueta,
  checked,
  onChange,
}: {
  id: string
  etiqueta: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <Field orientation="horizontal">
      <FieldContent>
        <FieldLabel htmlFor={id}>{etiqueta}</FieldLabel>
      </FieldContent>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </Field>
  )
}

export const aNumero = (texto: string) => /^\d{1,10}([.,]\d{1,2})?$/.test(texto.trim()) ? Number(texto.replace(",", ".")) : Number.NaN

// Cada drawer se remonta con una `key` nueva cada vez que se abre (lo hace la página),
// así el formulario siempre parte de los datos correctos y conserva la animación de cierre.

// ---------- Sector ----------

export function SectorDrawer({
  open,
  onOpenChange,
  item,
  onGuardar,
}: DrawerBase<Sector> & { onGuardar: (sector: Sector) => void | Promise<void> }) {
  const [nombre, setNombre] = React.useState(item?.nombre ?? "")
  const [activo, setActivo] = React.useState(item?.activo ?? true)

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={item ? "Editar sector" : "Nuevo sector"}
      descripcion="Los sectores agrupan las calles de la junta."
      etiquetaGuardar={item ? "Guardar cambios" : "Crear sector"}
      valido={nombre.trim() !== ""}
      onSubmit={() =>
        onGuardar({
          id: item?.id ?? crypto.randomUUID(),
          calles: item?.calles ?? 0,
          conexiones: item?.conexiones ?? 0,
          nombre: nombre.trim(),
          activo,
        })
      }
    >
      <Field>
        <FieldLabel htmlFor="sector-nombre">Nombre del sector *</FieldLabel>
        <Input id="sector-nombre" maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <ErrorCampo campo="nombre" />
      </Field>
      <CampoEstado id="sector-activo" etiqueta="Sector activo" checked={activo} onChange={setActivo} />
    </FormDrawer>
  )
}


// ---------- Calle ----------

export function CalleDrawer({
  open,
  onOpenChange,
  item,
  sectores,
  onGuardar,
}: DrawerBase<Calle> & { sectores: Sector[]; onGuardar: (calle: Calle) => void | Promise<void> }) {
  const [nombre, setNombre] = React.useState(item?.nombre ?? "")
  const [sectorId, setSectorId] = React.useState(item?.sectorId ?? SIN_SECTOR)
  const [activa, setActiva] = React.useState(item?.activa ?? true)

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={item ? "Editar calle" : "Nueva calle"}
      descripcion="Cada calle pertenece a un sector de esta junta."
      etiquetaGuardar={item ? "Guardar cambios" : "Crear calle"}
      valido={nombre.trim() !== "" && sectorId !== SIN_SECTOR}
      onSubmit={() =>
        onGuardar({
          id: item?.id ?? crypto.randomUUID(),
          conexiones: item?.conexiones ?? 0,
          nombre: nombre.trim(),
          sectorId: sectorId === SIN_SECTOR ? null : sectorId,
          activa,
        })
      }
    >
      <Field>
        <FieldLabel htmlFor="calle-nombre">Nombre de la calle *</FieldLabel>
        <Input id="calle-nombre" maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <ErrorCampo campo="nombre" />
      </Field>
      <Field>
        <FieldLabel htmlFor="calle-sector">Sector *</FieldLabel>
        <Select value={sectorId} onValueChange={setSectorId}>
          <SelectTrigger id="calle-sector">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SIN_SECTOR} disabled>Seleccion? un sector</SelectItem>
            {sectores.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <CampoEstado id="calle-activa" etiqueta="Calle activa" checked={activa} onChange={setActiva} />
    </FormDrawer>
  )
}


// ---------- Tipo de tarifa ----------

type NuevoTipo = { tipo: TipoTarifa; tarifaInicial: Tarifa | null }

export function TipoDrawer({
  open,
  onOpenChange,
  item,
  onGuardar,
}: DrawerBase<TipoTarifa> & { onGuardar: (resultado: NuevoTipo) => void | Promise<void> }) {
  const [nombre, setNombre] = React.useState(item?.nombre ?? "")
  const [descripcion, setDescripcion] = React.useState(item?.descripcion ?? "")
  const [activo, setActivo] = React.useState(item?.activo ?? true)
  const [requiereTerceraEdad, setRequiereTerceraEdad] = React.useState(item?.requiereTerceraEdad ?? false)
  const [requiereCisterna, setRequiereCisterna] = React.useState(item?.requiereCisterna ?? false)
  const [monto, setMonto] = React.useState("")
  const [desde, setDesde] = React.useState(hoyLocal)

  const esNuevo = item === null
  const montoValido = Number.isFinite(aNumero(monto)) && aNumero(monto) > 0

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={item ? "Editar tipo de tarifa" : "Nuevo tipo de tarifa"}
      descripcion={
        item
          ? "Modifica los datos del tipo. Los precios se gestionan en la pestaña Tarifas."
          : "Define el tipo y su tarifa mensual inicial."
      }
      etiquetaGuardar={item ? "Guardar cambios" : "Crear tipo"}
      valido={nombre.trim() !== "" && (!esNuevo || (montoValido && desde !== ""))}
      onSubmit={() => {
        const id = item?.id ?? crypto.randomUUID()
        return onGuardar({
          tipo: {
            id,
            conexiones: item?.conexiones ?? 0,
            nombre: nombre.trim(),
            descripcion: descripcion.trim(),
            activo,
            requiereTerceraEdad,
            requiereCisterna,
          },
          tarifaInicial: esNuevo
            ? { id: crypto.randomUUID(), tipoId: id, monto: aNumero(monto), desde, hasta: null }
            : null,
        })
      }}
    >
      <Field>
        <FieldLabel htmlFor="tipo-nombre">Nombre *</FieldLabel>
        <Input id="tipo-nombre" maxLength={60} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <ErrorCampo campo="nombre" />
      </Field>
      <Field>
        <FieldLabel htmlFor="tipo-descripcion">Descripción</FieldLabel>
        <Textarea
          id="tipo-descripcion"
          maxLength={200}
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
        />
      </Field>
      {esNuevo && (
        <>
          <Field>
            <FieldLabel htmlFor="tipo-monto">Tarifa mensual *</FieldLabel>
            <InputGroup>
              <InputGroupAddon>
                <InputGroupText>L</InputGroupText>
              </InputGroupAddon>
              <InputGroupInput
                id="tipo-monto"
                inputMode="decimal"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
              />
            </InputGroup>
          </Field>
          <Field>
            <FieldLabel htmlFor="tipo-desde">Vigente desde *</FieldLabel>
            <CampoFecha id="tipo-desde" required value={desde} onChange={setDesde} />
          </Field>
        </>
      )}
      <CampoEstado id="tipo-activo" etiqueta="Tipo activo" checked={activo} onChange={setActivo} />
      <CampoEstado id="tipo-tercera-edad" etiqueta="Requiere tercera edad" checked={requiereTerceraEdad} onChange={setRequiereTerceraEdad} />
      <CampoEstado id="tipo-cisterna" etiqueta="Requiere cisterna" checked={requiereCisterna} onChange={setRequiereCisterna} />
      <FieldDescription>Solo puede existir un tipo activo por cada combinación de tercera edad y cisterna en esta junta.</FieldDescription>
    </FormDrawer>
  )
}


// ---------- Tarifa ----------

/**
 * Alta y corrección de una tarifa. Al corregir (`item`) el tipo no cambia; se pueden ajustar monto, inicio y fin de vigencia.
 * Si la tarifa ya tiene cargos emitidos el servidor solo permite cerrar su vigencia y responde con el motivo: el formulario
 * lo muestra y conserva lo escrito.
 */
export function TarifaDrawer({
  open,
  onOpenChange,
  tipos,
  tipoInicialId,
  item = null,
  onGuardar,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  tipos: TipoTarifa[]
  tipoInicialId: string
  item?: Tarifa | null
  onGuardar: (tarifa: TarifaFormulario) => void | Promise<void>
}) {
  const [tipoId, setTipoId] = React.useState(item?.tipoId ?? tipoInicialId)
  const [monto, setMonto] = React.useState(item ? String(item.monto) : "")
  const [desde, setDesde] = React.useState(item?.desde ?? hoyLocal())
  const [hasta, setHasta] = React.useState(item?.hasta ?? "")

  const montoValido = Number.isFinite(aNumero(monto)) && aNumero(monto) > 0
  const rangoValido = hasta === "" || hasta >= desde
  const cambio = !item || aNumero(monto) !== item.monto || desde !== item.desde || hasta !== (item.hasta ?? "")

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={item ? "Corregir tarifa" : "Nueva tarifa"}
      descripcion={item ? "Corrige el monto o las fechas de este precio. Si ya tiene cargos emitidos, solo se podrá cerrar su vigencia." : "Registra un nuevo precio mensual para un tipo de tarifa."}
      etiquetaGuardar={item ? "Guardar cambios" : "Crear tarifa"}
      valido={tipoId !== "" && montoValido && desde !== "" && rangoValido && cambio}
      onSubmit={() => onGuardar({ tipoId, monto: aNumero(monto), desde, hasta: hasta === "" ? null : hasta })}
    >
      <Field>
        <FieldLabel htmlFor="tarifa-tipo">Tipo de tarifa *</FieldLabel>
        <Select value={tipoId} onValueChange={setTipoId} disabled={Boolean(item)}>
          <SelectTrigger id="tarifa-tipo">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {tipos.map((t) => (
              <SelectItem key={t.id} value={t.id}>
                {t.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="tarifa-monto">Monto mensual *</FieldLabel>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>L</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput
            id="tarifa-monto"
            inputMode="decimal"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
          />
        </InputGroup>
      </Field>
      <Field>
        <FieldLabel htmlFor="tarifa-desde">Vigente desde *</FieldLabel>
        <CampoFecha id="tarifa-desde" required value={desde} onChange={setDesde} />
        {!item && (
          <FieldDescription>
            La tarifa vigente actual se cerrará el día anterior a esta fecha.
          </FieldDescription>
        )}
      </Field>
      {item && (
        <Field>
          <FieldLabel htmlFor="tarifa-hasta">Vigente hasta</FieldLabel>
          <CampoFecha id="tarifa-hasta" value={hasta} aria-invalid={!rangoValido} onChange={setHasta} />
          <FieldDescription>
            {rangoValido ? "Déjalo vacío si la tarifa no tiene fecha final." : "La fecha final no puede ser anterior al inicio."}
          </FieldDescription>
        </Field>
      )}
    </FormDrawer>
  )
}
