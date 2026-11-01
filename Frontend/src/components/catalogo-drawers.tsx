import * as React from "react"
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
  onSubmit: () => void
  ancho?: "md" | "3xl"
  children: React.ReactNode
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="right">
      <DrawerContent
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
          onSubmit={(e) => {
            e.preventDefault()
            if (valido) {
              onSubmit()
              onOpenChange(false)
            }
          }}
        >
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <FieldGroup>{children}</FieldGroup>
          </div>
          <DrawerFooter className="flex-row justify-between border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!valido}>
              <CheckIcon /> {etiquetaGuardar}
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

export const aNumero = (texto: string) => Number.parseFloat(texto.replace(",", "."))

// Cada drawer se remonta con una `key` nueva cada vez que se abre (lo hace la página),
// así el formulario siempre parte de los datos correctos y conserva la animación de cierre.

// ---------- Sector ----------

export function SectorDrawer({
  open,
  onOpenChange,
  item,
  onGuardar,
}: DrawerBase<Sector> & { onGuardar: (sector: Sector) => void }) {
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
        <Input id="sector-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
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
}: DrawerBase<Calle> & { sectores: Sector[]; onGuardar: (calle: Calle) => void }) {
  const [nombre, setNombre] = React.useState(item?.nombre ?? "")
  const [sectorId, setSectorId] = React.useState(item?.sectorId ?? SIN_SECTOR)
  const [activa, setActiva] = React.useState(item?.activa ?? true)

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={item ? "Editar calle" : "Nueva calle"}
      descripcion="Cada calle puede pertenecer a un sector."
      etiquetaGuardar={item ? "Guardar cambios" : "Crear calle"}
      valido={nombre.trim() !== ""}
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
        <Input id="calle-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="calle-sector">Sector</FieldLabel>
        <Select value={sectorId} onValueChange={setSectorId}>
          <SelectTrigger id="calle-sector">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SIN_SECTOR}>Sin sector</SelectItem>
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
}: DrawerBase<TipoTarifa> & { onGuardar: (resultado: NuevoTipo) => void }) {
  const [nombre, setNombre] = React.useState(item?.nombre ?? "")
  const [descripcion, setDescripcion] = React.useState(item?.descripcion ?? "")
  const [activo, setActivo] = React.useState(item?.activo ?? true)
  const [monto, setMonto] = React.useState("")
  const [desde, setDesde] = React.useState(() => new Date().toISOString().slice(0, 10))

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
        onGuardar({
          tipo: {
            id,
            conexiones: item?.conexiones ?? 0,
            nombre: nombre.trim(),
            descripcion: descripcion.trim(),
            activo,
          },
          tarifaInicial: esNuevo
            ? { id: crypto.randomUUID(), tipoId: id, monto: aNumero(monto), desde, hasta: null }
            : null,
        })
      }}
    >
      <Field>
        <FieldLabel htmlFor="tipo-nombre">Nombre *</FieldLabel>
        <Input id="tipo-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="tipo-descripcion">Descripción</FieldLabel>
        <Textarea
          id="tipo-descripcion"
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
            <Input
              id="tipo-desde"
              type="date"
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
            />
          </Field>
        </>
      )}
      <CampoEstado id="tipo-activo" etiqueta="Tipo activo" checked={activo} onChange={setActivo} />
    </FormDrawer>
  )
}


// ---------- Tarifa ----------

export function TarifaDrawer({
  open,
  onOpenChange,
  tipos,
  tipoInicialId,
  onGuardar,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  tipos: TipoTarifa[]
  tipoInicialId: string
  onGuardar: (tarifa: Omit<Tarifa, "id" | "hasta">) => void
}) {
  const [tipoId, setTipoId] = React.useState(tipoInicialId)
  const [monto, setMonto] = React.useState("")
  const [desde, setDesde] = React.useState(() => new Date().toISOString().slice(0, 10))

  const montoValido = Number.isFinite(aNumero(monto)) && aNumero(monto) > 0

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo="Nueva tarifa"
      descripcion="Registra un nuevo precio mensual para un tipo de tarifa."
      etiquetaGuardar="Crear tarifa"
      valido={tipoId !== "" && montoValido && desde !== ""}
      onSubmit={() => onGuardar({ tipoId, monto: aNumero(monto), desde })}
    >
      <Field>
        <FieldLabel htmlFor="tarifa-tipo">Tipo de tarifa *</FieldLabel>
        <Select value={tipoId} onValueChange={setTipoId}>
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
        <Input
          id="tarifa-desde"
          type="date"
          value={desde}
          onChange={(e) => setDesde(e.target.value)}
        />
        <FieldDescription>
          La tarifa vigente actual se cerrará el día anterior a esta fecha.
        </FieldDescription>
      </Field>
    </FormDrawer>
  )
}

