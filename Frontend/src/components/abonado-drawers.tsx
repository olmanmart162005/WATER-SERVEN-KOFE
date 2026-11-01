import * as React from "react"
import { LockIcon } from "lucide-react"
import { Link } from "react-router"

import { CampoEstado, FormDrawer } from "@/components/catalogo-drawers"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import {
  ABONADO_VACIO,
  ESTADOS_CONEXION,
  type EstadoConexion,
  TIPOS_TALONARIO,
  enmascararDni,
  enmascararTelefono,
  type Abonado,
  type Conexion,
  type Talonario,
} from "@/lib/abonados"
import { fechaCorta, moneda, type Calle, type TipoTarifa } from "@/lib/catalogos"

// Cada drawer se remonta con una `key` nueva cada vez que se abre (lo hace la página).

type DrawerBase = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// ---------- Abonado (crear / editar) ----------

type AbonadoForm = Omit<Abonado, "id" | "fichaCreada" | "conexiones">

export function AbonadoDrawer({
  open,
  onOpenChange,
  item,
  onGuardar,
}: DrawerBase & { item: Abonado | null; onGuardar: (abonado: Abonado) => void }) {
  const [form, setForm] = React.useState<AbonadoForm>(() => {
    const { id: _id, fichaCreada: _f, conexiones: _c, ...datos } = item ?? {
      id: "",
      ...ABONADO_VACIO,
    }
    return datos
  })
  const set = <K extends keyof AbonadoForm>(campo: K, valor: AbonadoForm[K]) =>
    setForm((f) => ({ ...f, [campo]: valor }))

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={item ? "Editar abonado" : "Nuevo abonado"}
      descripcion="Datos personales del abonado."
      etiquetaGuardar={item ? "Guardar cambios" : "Guardar abonado"}
      valido={form.nombre.trim() !== ""}
      onSubmit={() =>
        onGuardar({
          ...form,
          nombre: form.nombre.trim(),
          id: item?.id ?? crypto.randomUUID(),
          fichaCreada: item?.fichaCreada ?? new Date().toISOString().slice(0, 10),
          conexiones: item?.conexiones ?? 0,
        })
      }
    >
      <Field>
        <FieldLabel htmlFor="ab-nombre">Nombre completo *</FieldLabel>
        <Input id="ab-nombre" value={form.nombre} onChange={(e) => set("nombre", e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="ab-dni">DNI</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <LockIcon />
            </InputGroupAddon>
            <InputGroupInput
              id="ab-dni"
              placeholder="0801-0000-00000"
              value={form.dni}
              onChange={(e) => set("dni", e.target.value)}
            />
          </InputGroup>
        </Field>
        <Field>
          <FieldLabel htmlFor="ab-telefono">Teléfono</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <LockIcon />
            </InputGroupAddon>
            <InputGroupInput
              id="ab-telefono"
              placeholder="0000-0000"
              value={form.telefono}
              onChange={(e) => set("telefono", e.target.value)}
            />
          </InputGroup>
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="ab-correo">Correo</FieldLabel>
        <Input
          id="ab-correo"
          type="email"
          placeholder="correo@ejemplo.hn"
          value={form.correo}
          onChange={(e) => set("correo", e.target.value)}
        />
      </Field>
      <CampoEstado
        id="ab-tercera"
        etiqueta="Tercera edad"
        checked={form.terceraEdad}
        onChange={(v) => set("terceraEdad", v)}
      />
      <CampoEstado
        id="ab-activo"
        etiqueta="Abonado activo"
        checked={form.activo}
        onChange={(v) => set("activo", v)}
      />
    </FormDrawer>
  )
}

// ---------- Detalle de solo lectura ----------

function Detalle({
  open,
  onOpenChange,
  titulo,
  descripcion,
  filas,
  children,
}: DrawerBase & {
  titulo: string
  descripcion: string
  filas: [string, React.ReactNode][]
  children?: React.ReactNode
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="right">
      <DrawerContent className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-md">
        <DrawerHeader>
          <DrawerTitle>{titulo}</DrawerTitle>
          <DrawerDescription>{descripcion}</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
          <dl className="flex flex-col gap-3 text-sm">
            {filas.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          {children}
        </div>
        <DrawerFooter className="border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

export function AbonadoDetalleDrawer({
  open,
  onOpenChange,
  abonado,
  conexiones,
  nombreTipo,
}: DrawerBase & {
  abonado: Abonado | null
  conexiones: Conexion[]
  nombreTipo: (id: string) => string
}) {
  return (
    <Detalle
      open={open}
      onOpenChange={onOpenChange}
      titulo="Ficha del abonado"
      descripcion="Información registrada del abonado."
      filas={
        abonado
          ? [
              ["Nombre", abonado.nombre],
              ["Estado", <Badge key="e" variant={abonado.activo ? "default" : "secondary"}>{abonado.activo ? "Activo" : "Inactivo"}</Badge>],
              ["Tercera edad", abonado.terceraEdad ? "Sí" : "No"],
              ["DNI", enmascararDni(abonado.dni)],
              ["Teléfono", enmascararTelefono(abonado.telefono)],
              ["Correo", abonado.correo || "—"],
              ["Ficha creada", fechaCorta(abonado.fichaCreada)],
            ]
          : []
      }
    >
      {abonado && (
        <>
          <Separator />
          <p className="text-sm font-medium">Conexiones</p>
          {conexiones.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin conexiones registradas.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-sm">
              {conexiones.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2">
                  <span>
                    <Button variant="link" className="h-auto p-0 font-semibold" asChild>
                      <Link to={`/abonados/conexiones/${c.codigo}`}>{c.codigo}</Link>
                    </Button>{" "}
                    <span className="text-muted-foreground">{nombreTipo(c.tipoId)}</span>
                  </span>
                  <Badge variant="outline">{c.estado}</Badge>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Detalle>
  )
}

// ---------- Nueva conexión ----------

export function ConexionDrawer({
  open,
  onOpenChange,
  abonados,
  calles,
  tipos,
  siguienteCodigo,
  onGuardar,
}: DrawerBase & {
  abonados: Abonado[]
  calles: Calle[]
  tipos: TipoTarifa[]
  siguienteCodigo: string
  onGuardar: (conexion: Conexion) => void
}) {
  const [abonadoId, setAbonadoId] = React.useState("")
  const [calleId, setCalleId] = React.useState("")
  const [tipoId, setTipoId] = React.useState("")

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo="Nueva conexión"
      descripcion={`Se creará con el código ${siguienteCodigo} y quedará en trámite.`}
      etiquetaGuardar="Crear conexión"
      valido={abonadoId !== "" && calleId !== "" && tipoId !== ""}
      onSubmit={() =>
        onGuardar({
          id: crypto.randomUUID(),
          codigo: siguienteCodigo,
          abonadoId,
          calleId,
          tipoId,
          estado: "En trámite",
          fechaAlta: new Date().toISOString().slice(0, 10),
          observaciones: "",
        })
      }
    >
      <Field>
        <FieldLabel htmlFor="cx-abonado">Abonado *</FieldLabel>
        <Select value={abonadoId} onValueChange={setAbonadoId}>
          <SelectTrigger id="cx-abonado">
            <SelectValue placeholder="Selecciona un abonado" />
          </SelectTrigger>
          <SelectContent>
            {abonados.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="cx-calle">Calle *</FieldLabel>
        <Select value={calleId} onValueChange={setCalleId}>
          <SelectTrigger id="cx-calle">
            <SelectValue placeholder="Selecciona una calle" />
          </SelectTrigger>
          <SelectContent>
            {calles.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="cx-tipo">Tipo de tarifa *</FieldLabel>
        <Select value={tipoId} onValueChange={setTipoId}>
          <SelectTrigger id="cx-tipo">
            <SelectValue placeholder="Selecciona un tipo" />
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
    </FormDrawer>
  )
}

// ---------- Registrar entrega de talonario ----------

export function TalonarioDrawer({
  open,
  onOpenChange,
  conexiones,
  conexionInicialId = "",
  nombreAbonado,
  onGuardar,
}: DrawerBase & {
  conexiones: Conexion[]
  conexionInicialId?: string
  nombreAbonado: (conexion: Conexion) => string
  onGuardar: (talonario: Omit<Talonario, "id">) => void
}) {
  const [conexionId, setConexionId] = React.useState(conexionInicialId)
  const [anio, setAnio] = React.useState(String(new Date().getFullYear()))
  const [tipo, setTipo] = React.useState<"Entrega" | "Reposición">("Entrega")
  const [fecha, setFecha] = React.useState(() => new Date().toISOString().slice(0, 10))
  const [observaciones, setObservaciones] = React.useState("")

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo="Registrar entrega"
      descripcion="Registra la entrega o reposición de un talonario."
      etiquetaGuardar="Registrar entrega"
      valido={conexionId !== "" && /^\d{4}$/.test(anio) && fecha !== ""}
      onSubmit={() =>
        onGuardar({
          conexionId,
          anio: Number(anio),
          entrega: fecha,
          tipo,
          observaciones: observaciones.trim(),
        })
      }
    >
      <Field>
        <FieldLabel htmlFor="tal-conexion">Conexión *</FieldLabel>
        <Select value={conexionId} onValueChange={setConexionId}>
          <SelectTrigger id="tal-conexion">
            <SelectValue placeholder="Selecciona una conexión" />
          </SelectTrigger>
          <SelectContent>
            {conexiones.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.codigo} · {nombreAbonado(c)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="tal-anio">Año *</FieldLabel>
          <Input id="tal-anio" inputMode="numeric" value={anio} onChange={(e) => setAnio(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="tal-tipo">Tipo</FieldLabel>
          <Select value={tipo} onValueChange={(v) => setTipo(v as "Entrega" | "Reposición")}>
            <SelectTrigger id="tal-tipo">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIPOS_TALONARIO.filter((t) => t !== "Pendiente").map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="tal-fecha">Fecha de entrega *</FieldLabel>
        <Input id="tal-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="tal-obs">Observaciones</FieldLabel>
        <Textarea id="tal-obs" value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
      </Field>
    </FormDrawer>
  )
}

// ---------- Editar conexión ----------

export function ConexionEditarDrawer({
  open,
  onOpenChange,
  conexion,
  calles,
  tipos,
  onGuardar,
}: DrawerBase & {
  conexion: Conexion
  calles: Calle[]
  tipos: TipoTarifa[]
  onGuardar: (conexion: Conexion) => void
}) {
  const [calleId, setCalleId] = React.useState(conexion.calleId)
  const [tipoId, setTipoId] = React.useState(conexion.tipoId)
  const [observaciones, setObservaciones] = React.useState(conexion.observaciones)

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={`Editar conexión ${conexion.codigo}`}
      descripcion="Un cambio de tipo de tarifa solo afecta a los cargos que se generen desde ahora."
      etiquetaGuardar="Guardar cambios"
      valido={calleId !== "" && tipoId !== ""}
      onSubmit={() =>
        onGuardar({ ...conexion, calleId, tipoId, observaciones: observaciones.trim() })
      }
    >
      <Field>
        <FieldLabel htmlFor="ed-calle">Calle *</FieldLabel>
        <Select value={calleId} onValueChange={setCalleId}>
          <SelectTrigger id="ed-calle">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {calles.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="ed-tipo">Tipo de tarifa *</FieldLabel>
        <Select value={tipoId} onValueChange={setTipoId}>
          <SelectTrigger id="ed-tipo">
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
        <FieldLabel htmlFor="ed-obs">Observaciones</FieldLabel>
        <Textarea
          id="ed-obs"
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
        />
      </Field>
    </FormDrawer>
  )
}

// ---------- Cambiar estado ----------

export function CambiarEstadoDrawer({
  open,
  onOpenChange,
  conexion,
  costoReconexion,
  onGuardar,
}: DrawerBase & {
  conexion: Conexion
  /** costo de reconexión de los parámetros de la junta (0 = no se cobra) */
  costoReconexion: number
  onGuardar: (cambio: {
    a: EstadoConexion
    motivo: string
    cargo?: { concepto: string; monto: number }
  }) => void
}) {
  // "En trámite" es el estado inicial: no se puede volver a él
  const destinos = ESTADOS_CONEXION.filter(
    (e) => e !== conexion.estado && e !== "En trámite"
  )
  const [destino, setDestino] = React.useState<EstadoConexion | "">("")
  const [motivo, setMotivo] = React.useState("")
  const [generarCargo, setGenerarCargo] = React.useState(true)

  const esReconexion =
    conexion.estado === "Suspendida" && destino === "Activa" && costoReconexion > 0

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={`Cambiar estado de ${conexion.codigo}`}
      descripcion="El cambio queda registrado en el historial de estados."
      etiquetaGuardar="Cambiar estado"
      valido={destino !== "" && motivo.trim() !== ""}
      onSubmit={() =>
        destino !== "" &&
        onGuardar({
          a: destino,
          motivo: motivo.trim(),
          cargo:
            esReconexion && generarCargo
              ? { concepto: "Reconexión", monto: costoReconexion }
              : undefined,
        })
      }
    >
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Estado actual</span>
        <Badge variant="outline">{conexion.estado}</Badge>
      </div>
      <Field>
        <FieldLabel htmlFor="ce-destino">Nuevo estado *</FieldLabel>
        <Select value={destino} onValueChange={(v) => setDestino(v as EstadoConexion)}>
          <SelectTrigger id="ce-destino">
            <SelectValue placeholder="Selecciona el nuevo estado" />
          </SelectTrigger>
          <SelectContent>
            {destinos.map((e) => (
              <SelectItem key={e} value={e}>
                {e}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="ce-motivo">Motivo *</FieldLabel>
        <Textarea id="ce-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
      </Field>
      {esReconexion && (
        <CampoEstado
          id="ce-cargo"
          etiqueta={`Generar cargo de reconexión (${moneda(costoReconexion)})`}
          checked={generarCargo}
          onChange={setGenerarCargo}
        />
      )}
    </FormDrawer>
  )
}
