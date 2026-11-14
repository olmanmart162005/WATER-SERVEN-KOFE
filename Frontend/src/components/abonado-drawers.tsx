import * as React from "react"
import { toast } from "sonner"
import { LockIcon } from "lucide-react"
import { Link } from "react-router"

import { CampoEstado, FormDrawer } from "@/components/catalogo-drawers"
import { useAuth } from "@/components/auth-provider"
import { useCatalogos } from "@/components/catalogos-provider"
import { EstadoModulo } from "@/components/modulo-estado"
import { useOperacion, useMutacionOperacion } from "@/hooks/use-abonados-api"
import { useDebounced } from "@/hooks/use-debounced"
import { ApiError } from "@/lib/api"
import { abonadoDetalleSchema, abonadoInputSchema, abonadoUpdateSchema, abonadosListaSchema, conexionInputSchema, conexionUpdateSchema, conexionSchema, reconexionSchema, suspensionSchema, ESTADO_CONEXION, type AbonadoApi, type AbonadoInput, type AbonadoUpdate, type ConexionApi, type ReconexionApi } from "@/lib/modulos/contratos-operacion"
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
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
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
  SelectGroup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import {
  TIPOS_TALONARIO,
  enmascararDni,
  enmascararTelefono,
  type Conexion,
  type Talonario,
} from "@/lib/abonados"
import { fechaCorta } from "@/lib/modulos/formato"

// Cada drawer se remonta con una `key` nueva cada vez que se abre (lo hace la página).

type DrawerBase = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// ---------- Abonado (crear / editar) ----------

type AbonadoForm = {
  primerNombre: string; segundoNombre: string; primerApellido: string; segundoApellido: string
  dni: string; telefono: string; correo: string; fechaNacimiento: string; tipoTarifaId: number
}

export function AbonadoDrawer({ open, onOpenChange, item, onGuardar }: DrawerBase & {
  item: AbonadoApi | null
  onGuardar: (input: AbonadoInput | AbonadoUpdate) => Promise<unknown>
}) {
  const { tipos } = useCatalogos()
  const [form, setForm] = React.useState<AbonadoForm>(() => ({
    primerNombre: item?.primerNombre ?? "", segundoNombre: item?.segundoNombre ?? "",
    primerApellido: item?.primerApellido ?? "", segundoApellido: item?.segundoApellido ?? "",
    dni: "", telefono: item?.telefono ?? "", correo: item?.correo ?? "",
    fechaNacimiento: item?.fechaNacimiento ?? "", tipoTarifaId: item?.tipoTarifaId ?? 0,
  }))
  const set = <K extends keyof AbonadoForm>(campo: K, value: AbonadoForm[K]) => setForm(f => ({ ...f, [campo]: value }))
  const input = {
    ...form, segundoNombre: form.segundoNombre.trim() || null, segundoApellido: form.segundoApellido.trim() || null,
    dni: item&&!form.dni.trim()?undefined:form.dni.trim(), telefono: form.telefono.trim() || null, correo: form.correo.trim(),
    fechaNacimiento: form.fechaNacimiento || null,
  }
  const validacion = (item?abonadoUpdateSchema:abonadoInputSchema).safeParse(input)
  const errores = new Map(validacion.success ? [] : validacion.error.issues.map(issue => [String(issue.path[0]), issue.message]))
  const campos = [
    ["primerNombre", "Primer nombre *", 150], ["segundoNombre", "Segundo nombre", 150],
    ["primerApellido", "Primer apellido *", 150], ["segundoApellido", "Segundo apellido", 150],
    ["dni", item?"DNI (corregir)":"DNI *", 13], ["telefono", "Teléfono", 20], ["correo", "Correo *", 120],
  ] as const
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={item ? "Editar abonado" : "Nuevo abonado"}

      descripcion="Datos personales del abonado."
      etiquetaGuardar={item ? "Guardar cambios" : "Guardar abonado"}

      valido={validacion.success}
      onSubmit={() => onGuardar((item?abonadoUpdateSchema:abonadoInputSchema).parse(input))}
    >
      {campos.map(([campo, etiqueta, max]) => (
        <Field key={campo} data-invalid={Boolean(form[campo] && errores.has(campo))}>
          <FieldLabel htmlFor={`ab-${campo}`}>{etiqueta}</FieldLabel>
          {campo === "dni" || campo === "telefono" ? (
            <InputGroup>
              <InputGroupAddon>
                <LockIcon />
              </InputGroupAddon>
              <InputGroupInput
                id={`ab-${campo}`}
                inputMode={campo === "dni" ? "numeric" : "tel"}
                maxLength={max}
                required={campo==='dni'&&!item}
                pattern={campo==='dni'?'[0-9]{13}':undefined}

                value={form[campo]}
                onChange={e => set(campo, e.target.value)}
                aria-invalid={Boolean(form[campo] && errores.has(campo))}
              />
            </InputGroup>
          ) : <Input
            id={`ab-${campo}`}
            autoFocus={campo === "primerNombre"}
            type={campo === "correo" ? "email" : "text"}

            maxLength={max}
            required={campo === "primerNombre" || campo === "primerApellido" || campo==='correo'}

            value={form[campo]}
            onChange={e => set(campo, e.target.value)}
            aria-invalid={Boolean(form[campo] && errores.has(campo))}
          />}
          {form[campo] && errores.has(campo) && <FieldDescription>{errores.get(campo)}</FieldDescription>}
        </Field>
      ))}
      {item&&<FieldDescription>DNI actual: {item.dni}. Dejá DNI vacío para conservarlo o escribí 13 dígitos para corregirlo.</FieldDescription>}
      <Field>
        <FieldLabel htmlFor="ab-nacimiento">Fecha de nacimiento</FieldLabel>
        <Input
          id="ab-nacimiento"
          type="date"
          value={form.fechaNacimiento}
          onChange={e => set("fechaNacimiento", e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="ab-tipo">Tipo de tarifa *</FieldLabel>
        <Select
          value={form.tipoTarifaId ? String(form.tipoTarifaId) : ""}
          onValueChange={value => set("tipoTarifaId", Number(value))}
        >
          <SelectTrigger id="ab-tipo">
            <SelectValue placeholder="Selecciona un tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {tipos.filter(t => t.activo || Number(t.id) === item?.tipoTarifaId).map(t => <SelectItem key={t.id} value={t.id}>{t.nombre}</SelectItem>)}
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      {item && <FieldDescription>Tercera edad: {item.terceraEdad === null ? "Sin fecha de nacimiento" : item.terceraEdad ? "Sí" : "No"}. Se calcula desde la fecha de nacimiento.</FieldDescription>}
    </FormDrawer>
  )
}

export function AbonadoDetalleDrawer({ open, onOpenChange, abonadoId }: DrawerBase & { abonadoId: number }) {
  const auth = useAuth()
  const detalle = useOperacion("abonados.ver", `/abonados/${abonadoId}`, abonadoDetalleSchema)
  const abonado = detalle.data
  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="right">
      <DrawerContent
        className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-md"
      >
        <DrawerHeader>
          <DrawerTitle>Ficha del abonado</DrawerTitle>
          <DrawerDescription>Información registrada del abonado.</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
          <EstadoModulo origen={detalle.origen} error={detalle.error} nombre="el abonado" onReintentar={detalle.reload}>
            {abonado && <>
              <dl className="flex flex-col gap-3 text-sm">
                {[
                  ["Nombre", abonado.nombreCompleto], ["Estado", abonado.estado === "activo" ? "Activo" : "Inactivo"],
                  ["Tercera edad", abonado.terceraEdad === null ? "Sin fecha de nacimiento" : abonado.terceraEdad ? "Sí" : "No"],
                  ["DNI", enmascararDni(abonado.dni ?? "")], ["Teléfono", enmascararTelefono(abonado.telefono ?? "")],
                  ["Correo", abonado.correo ?? "—"], ["Ficha creada", fechaCorta(abonado.fechaRegistro.slice(0, 10))],
                ].map(([k, v]) => <div key={k} className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>)}
              </dl>
              <Separator />
              <p className="text-sm font-medium">Conexiones</p>
              {abonado.conexiones.length === 0 ? <p className="text-sm text-muted-foreground">Sin conexiones registradas.</p> : (
                <ul className="flex flex-col gap-2 text-sm">{abonado.conexiones.map(c => (
                  <li key={c.conexionId} className="flex items-center justify-between gap-2">
                    <Button variant="link" className="h-auto p-0 font-semibold" asChild>
                      <Link to={`/abonados/conexiones/${encodeURIComponent(c.codigo)}?junta=${auth.juntaId}`}>{c.codigo}</Link>
                    </Button>
                    <Badge variant="outline">{c.estado}</Badge>
                  </li>
                ))}</ul>
              )}
            </>}
          </EstadoModulo>
        </div>
        <DrawerFooter className="border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cerrar</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
// ---------- Conexión (crear / editar) ----------

export function ConexionDrawer({ open, onOpenChange, item = null }: DrawerBase & { item?: ConexionApi | null }) {
  const auth = useAuth()
  const catalogos = useCatalogos()
  const mutar = useMutacionOperacion()
  const [busqueda, setBusqueda] = React.useState("")
  const search = useDebounced(busqueda.trim(), 300)
  const abonados = useOperacion("abonados.ver", item ? null : "/abonados", abonadosListaSchema, { estado: "activo", search: search || undefined, limit: 20 })
  const abonadoActual = useOperacion("abonados.ver", item ? `/abonados/${item.abonadoId}` : null, abonadoDetalleSchema)
  const [form, setForm] = React.useState(() => ({
    abonadoId: item?.abonadoId ?? 0, sectorId: item?.sectorId ?? 0, calleId: item?.calleId ?? 0,
    codigo: item?.codigo ?? "", direccion: item?.direccion ?? "", tieneCisterna: item?.tieneCisterna ?? false,
    requisitosCompletos: item?.requisitosCompletos ?? false, observaciones: item?.observaciones ?? "",
    tipoTarifaId: item?.tipoTarifaId ?? 0, bloque: item?.bloque ?? "", numeroCasa: item?.numeroCasa ?? "",
  }))
  const set = <K extends keyof typeof form>(campo: K, value: (typeof form)[K]) => setForm(f => ({ ...f, [campo]: value }))
  const input = {
    ...form, calleId: form.calleId || null, tipoTarifaId: form.tipoTarifaId || null,
    observaciones: form.observaciones.trim() || null, bloque: form.bloque.trim() || null, numeroCasa: form.numeroCasa.trim() || null
  }
  const valido = conexionInputSchema.safeParse(input).success && !catalogos.loading && !catalogos.error && auth.can(item ? "conexiones.editar" : "conexiones.crear")
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={item ? `Editar conexión ${item.codigo}` : "Nueva conexión"}

      descripcion={item ? "Un cambio de tipo de tarifa solo afecta a los cargos que se generen desde ahora." : "La conexión quedará en trámite."}

      etiquetaGuardar={item ? "Guardar cambios" : "Crear conexión"}
      valido={valido}
      onSubmit={async () => {
        const validado = conexionInputSchema.parse(input)
        if (item) {
          const cambios = Object.fromEntries(Object.entries(validado).filter(([key, value]) => key !== "abonadoId" && key !== "codigo" && value !== item[key as keyof ConexionApi]))
          if (!Object.keys(cambios).length) return
          await mutar(`/conexiones/${item.conexionId}`, "PATCH", conexionUpdateSchema.parse(cambios), conexionSchema)
        } else await mutar("/conexiones", "POST", validado, conexionSchema)
        toast.success(item ? "Conexión actualizada" : "Conexión registrada")
      }}
    >
      {!item && <Field>
        <FieldLabel htmlFor="cx-buscar">Buscar abonado</FieldLabel>
        <Input id="cx-buscar" autoFocus value={busqueda} onChange={e => setBusqueda(e.target.value)} />
      </Field>}
      <Field>
        <FieldLabel htmlFor="cx-abonado">Abonado *</FieldLabel>
        {item ? <Input id="cx-abonado" readOnly value={abonadoActual.data?.nombreCompleto ?? `Abonado #${item.abonadoId}`} /> : (
          <EstadoModulo
            origen={abonados.origen}
            error={abonados.error}
            nombre="los abonados"
            onReintentar={abonados.reload}
          >
            <Select
              value={form.abonadoId ? String(form.abonadoId) : ""}
              onValueChange={value => set("abonadoId", Number(value))}
            >
              <SelectTrigger id="cx-abonado">
                <SelectValue placeholder="Selecciona un abonado" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>{abonados.data?.items.map(a => <SelectItem key={a.abonadoId} value={String(a.abonadoId)}>{a.nombreCompleto}</SelectItem>)}</SelectGroup>
              </SelectContent>
            </Select>
          </EstadoModulo>
        )}
      </Field>
      <Field>
        <FieldLabel htmlFor="cx-codigo">Código *</FieldLabel>
        <Input
          id="cx-codigo"
          value={form.codigo}
          readOnly={Boolean(item)}
          maxLength={10}
          required
          onChange={e => set("codigo", e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="cx-direccion">Dirección *</FieldLabel>
        <Input
          id="cx-direccion"
          autoFocus={Boolean(item)}
          value={form.direccion}
          maxLength={200}
          required
          onChange={e => set("direccion", e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="cx-sector">Sector *</FieldLabel>
        <Select
          value={form.sectorId ? String(form.sectorId) : ""}
          onValueChange={value => setForm(f => ({ ...f, sectorId: Number(value), calleId: 0 }))}
        >
          <SelectTrigger id="cx-sector">
            <SelectValue placeholder="Selecciona un sector" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>{catalogos.sectores.filter(s => s.activo || Number(s.id) === item?.sectorId).map(s => <SelectItem key={s.id} value={s.id}>{s.nombre}</SelectItem>)}</SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="cx-calle">Calle</FieldLabel>
        <Select
          value={form.calleId ? String(form.calleId) : "ninguna"}
          disabled={!form.sectorId}
          onValueChange={value => set("calleId", value === "ninguna" ? 0 : Number(value))}
        >
          <SelectTrigger id="cx-calle">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="ninguna">Sin calle</SelectItem>{catalogos.calles.filter(c => Number(c.sectorId) === form.sectorId && (c.activa || Number(c.id) === item?.calleId)).map(c => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}</SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="cx-tipo">Tipo de tarifa</FieldLabel>
        <Select
          value={form.tipoTarifaId ? String(form.tipoTarifaId) : "ninguna"}
          onValueChange={value => set("tipoTarifaId", value === "ninguna" ? 0 : Number(value))}
        >
          <SelectTrigger id="cx-tipo">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="ninguna">Usar tarifa del abonado</SelectItem>{catalogos.tipos.filter(t => t.activo || Number(t.id) === item?.tipoTarifaId).map(t => <SelectItem key={t.id} value={t.id}>{t.nombre}</SelectItem>)}</SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      <CampoEstado
        id="cx-cisterna"
        etiqueta="Tiene cisterna"
        checked={form.tieneCisterna}
        onChange={value => set("tieneCisterna", value)}
      />
      <CampoEstado
        id="cx-requisitos"
        etiqueta="Requisitos completos"
        checked={form.requisitosCompletos}
        onChange={value => set("requisitosCompletos", value)}
      />
      <Field>
        <FieldLabel htmlFor="cx-bloque">Bloque</FieldLabel>
        <Input id="cx-bloque" maxLength={30} value={form.bloque} onChange={e => set("bloque", e.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="cx-casa">Número de casa</FieldLabel>
        <Input
          id="cx-casa"
          maxLength={20}
          value={form.numeroCasa}
          onChange={e => set("numeroCasa", e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="cx-obs">Observaciones</FieldLabel>
        <Textarea
          id="cx-obs"
          maxLength={300}
          value={form.observaciones}
          onChange={e => set("observaciones", e.target.value)}
        />
      </Field>
      {catalogos.error && <>
        <p role="alert">{catalogos.error}</p>
        <Button type="button" variant="outline" onClick={catalogos.reload}>Reintentar catálogos</Button></>}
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

// ---------- Editar conexión y acciones de estado ----------

export function ConexionEditarDrawer(props: DrawerBase & { conexion: ConexionApi }) {
  return <ConexionDrawer open={props.open} onOpenChange={props.onOpenChange} item={props.conexion} />
}

export type AccionConexion = "activar" | "suspension" | "reconexion" | "cancelar"
const CONFIRMACION = {
  activar: ["Activar conexión", "Confirmar activación"], suspension: ["Suspender conexión", "Confirmar suspensión"],
  reconexion: ["Reconectar conexión", "Confirmar reconexión"], cancelar: ["Cancelar conexión", "Confirmar cancelación"],
} as const

export function CambiarEstadoDrawer({ open, onOpenChange, conexion, accion, onResultado }: DrawerBase & {
  conexion: ConexionApi; accion: AccionConexion; onResultado: (resultado: ReconexionApi) => void
}) {
  const auth = useAuth()
  const mutar = useMutacionOperacion()
  const [motivo, setMotivo] = React.useState("")
  const [ofrecerForzado, setOfrecerForzado] = React.useState(false)
  const [forzar, setForzar] = React.useState(false)
  const permiso = accion === "suspension" || accion === "reconexion" ? "cobros.suspender" : "conexiones.estado"
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={`${CONFIRMACION[accion][0]} ${conexion.codigo}`}

      descripcion="El cambio queda registrado por el servidor."

      etiquetaGuardar={accion === "suspension" && forzar ? "Confirmar suspensión forzada" : CONFIRMACION[accion][1]}

      valido={auth.can(permiso) && (!ofrecerForzado || forzar)}
      onSubmit={async () => {
        const path = `/conexiones/${conexion.conexionId}/${accion}`
        try {
          if (accion === "reconexion") {
            const resultado = await mutar(path, "POST", {}, reconexionSchema)
            onResultado(resultado)
            if (resultado.reconectada) toast.success("Conexión reconectada")
          } else if (accion === "suspension") {
            await mutar(path, "POST", { motivo: motivo.trim() || undefined, forzar }, suspensionSchema)
            toast.success("Conexión suspendida")
          } else {
            await mutar(path, "POST", accion === "activar" ? {} : { motivo: motivo.trim() || undefined }, conexionSchema)
            toast.success(accion === "activar" ? "Conexión activada" : "Conexión cancelada")
          }
        } catch (error) {
          if (accion === "suspension" && error instanceof ApiError && error.status === 409 && /junta suspende desde/i.test(error.message)) setOfrecerForzado(true)
          throw error
        }
      }}
    >
      <FieldDescription>Estado actual: {ESTADO_CONEXION[conexion.estado]}</FieldDescription>
      {(accion === "suspension" || accion === "cancelar") && <Field>
        <FieldLabel htmlFor="ce-motivo">Motivo</FieldLabel>
        <Textarea id="ce-motivo" maxLength={200} value={motivo} onChange={e => setMotivo(e.target.value)} />
      </Field>}
      {accion === "cancelar" && <FieldDescription>La cancelación es definitiva.</FieldDescription>}
      {accion === "reconexion" && <FieldDescription>El servidor comprobará la deuda y el cargo de reconexión antes de restablecer el servicio.</FieldDescription>}
      {ofrecerForzado && <CampoEstado
        id="ce-forzar"
        etiqueta="Confirmo suspender sin alcanzar el umbral de mora"
        checked={forzar}
        onChange={setForzar}
      />}
    </FormDrawer>
  )
}
