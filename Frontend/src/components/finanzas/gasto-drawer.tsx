import * as React from "react"
import { avisarExito } from "@/lib/avisar"

import { FormDrawer } from "@/components/catalogo-drawers"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useCategorias, useCuentas } from "@/hooks/use-finanzas"
import { useAccionJunta } from "@/hooks/use-modulo"
import { api, jsonBody } from "@/lib/api"
import { almacenDemo, demoOpsFinanzas } from "@/lib/demo/fuentes"
import { avisarDemo } from "@/lib/modulos/fuente"
import { aCentavos, aDinero } from "@/lib/modulos/formato"
import { hoyLocal } from "@/lib/operaciones-api"

/** Registro de un gasto: solo con categorías de egreso y cuentas activas. Los ingresos nacen de los pagos. */
export function GastoDrawer({ open, onOpenChange, esDemo }: { open: boolean; onOpenChange: (open: boolean) => void; esDemo: boolean }) {
  const ejecutar = useAccionJunta(almacenDemo)
  const [hoy] = React.useState(hoyLocal)
  const categorias = useCategorias("egreso", "activo")
  const cuentas = useCuentas("activo")
  const [categoriaId, setCategoriaId] = React.useState("")
  const [cuentaId, setCuentaId] = React.useState("")
  const [fecha, setFecha] = React.useState(hoy)
  const [monto, setMonto] = React.useState("")
  const [descripcion, setDescripcion] = React.useState("")
  const [comprobante, setComprobante] = React.useState("")
  const montoTexto = aDinero(monto)
  const valido = categoriaId !== "" && cuentaId !== "" && montoTexto !== null && aCentavos(montoTexto) > 0 && fecha !== "" && fecha <= hoy && descripcion.trim() !== ""
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo="Registrar gasto"
      descripcion="Salida de dinero de una cuenta o caja de la junta."
      etiquetaGuardar="Registrar gasto"
      valido={valido}
      onSubmit={async () => {
        await ejecutar({
          esDemo,
          real: (base) => api(`${base}/movimientos`, {
            method: "POST",
            body: jsonBody({ categoriaId: Number(categoriaId), cuentaId: Number(cuentaId), fecha, monto: montoTexto, descripcion: descripcion.trim(), comprobanteRef: comprobante.trim() || undefined }),
          }),
          demo: (estado) => demoOpsFinanzas!.registrarGasto(estado, {
            categoriaId: Number(categoriaId), cuentaId: Number(cuentaId), fecha, monto: montoTexto!, descripcion, comprobanteRef: comprobante,
          }),
        })
        if (esDemo) avisarDemo()
        else avisarExito("Gasto registrado")
      }}
    >
      <Field>
        <FieldLabel htmlFor="categoria-gasto">Categoría</FieldLabel>
        <Select value={categoriaId} onValueChange={setCategoriaId}>
          <SelectTrigger id="categoria-gasto"><SelectValue placeholder="Elegí una categoría" /></SelectTrigger>
          <SelectContent>{categorias.data?.map((c) => <SelectItem key={c.categoriaId} value={String(c.categoriaId)}>{c.nombre}</SelectItem>)}</SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="cuenta-gasto">Cuenta de donde sale</FieldLabel>
        <Select value={cuentaId} onValueChange={setCuentaId}>
          <SelectTrigger id="cuenta-gasto"><SelectValue placeholder="Elegí una cuenta" /></SelectTrigger>
          <SelectContent>{cuentas.data?.map((c) => <SelectItem key={c.cuentaId} value={String(c.cuentaId)}>{c.alias ?? c.banco ?? "Caja"}</SelectItem>)}</SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="monto-gasto">Monto</FieldLabel>
        <Input id="monto-gasto" inputMode="decimal" placeholder="0.00" value={monto} onChange={(e) => setMonto(e.target.value)} aria-invalid={monto !== "" && montoTexto === null} />
      </Field>
      <Field>
        <FieldLabel htmlFor="fecha-gasto">Fecha</FieldLabel>
        <Input id="fecha-gasto" type="date" max={hoy} value={fecha} onChange={(e) => setFecha(e.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="descripcion-gasto">Descripción</FieldLabel>
        <Textarea id="descripcion-gasto" maxLength={250} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="comprobante-gasto">Referencia del comprobante (opcional)</FieldLabel>
        <Input id="comprobante-gasto" maxLength={60} value={comprobante} onChange={(e) => setComprobante(e.target.value)} />
        <FieldDescription>Número de factura, planilla o vale.</FieldDescription>
      </Field>
    </FormDrawer>
  )
}
