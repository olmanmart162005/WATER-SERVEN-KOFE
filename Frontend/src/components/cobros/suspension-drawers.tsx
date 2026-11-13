import * as React from "react"
import { PlugZapIcon } from "lucide-react"
import { avisarExito } from "@/lib/avisar"

import { CampoEstado, FormDrawer } from "@/components/catalogo-drawers"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { useAccionJunta } from "@/hooks/use-modulo"
import { api, jsonBody } from "@/lib/api"
import { almacenDemo, demoOps } from "@/lib/demo/fuentes"
import { reconexionSchema, type Moroso, type Reconexion } from "@/lib/modulos/contratos"
import { avisarDemo } from "@/lib/modulos/fuente"
import { lempiras } from "@/lib/modulos/formato"

/** Suspensión del servicio: exige llegar al umbral de meses de la junta, salvo que se fuerce. */
export function SuspenderDrawer({ open, onOpenChange, moroso, esDemo }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  moroso: Moroso
  esDemo: boolean
}) {
  const ejecutar = useAccionJunta(almacenDemo)
  const [motivo, setMotivo] = React.useState("")
  const [forzar, setForzar] = React.useState(false)
  const candidata = moroso.candidataSuspension
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={`Suspender la conexión ${moroso.codigo}`}
      descripcion={`${moroso.nombreCompleto} · ${moroso.sector}`}
      etiquetaGuardar="Suspender el servicio"
      valido={candidata || forzar}
      onSubmit={async () => {
        await ejecutar({
          esDemo,
          real: (base) => api(`${base}/conexiones/${moroso.conexionId}/suspension`, {
            method: "POST", body: jsonBody({ motivo: motivo.trim() || undefined, forzar }),
          }),
          demo: (estado) => demoOps!.suspender(estado, moroso.conexionId, motivo.trim() || null, forzar),
        })
        if (esDemo) avisarDemo()
        else avisarExito("Conexión suspendida")
      }}
    >
      <dl className="flex flex-col gap-2 rounded-lg border p-4 text-sm">
        <div className="flex justify-between"><dt>Meses adeudados</dt><dd className="tabular-nums">{moroso.mesesAdeudados} de {moroso.umbralMeses} del umbral</dd></div>
        <div className="flex justify-between"><dt>Deuda en mensualidades</dt><dd className="tabular-nums">{lempiras(moroso.deudaMensualidades)}</dd></div>
        <div className="flex justify-between font-medium"><dt>Deuda total</dt><dd className="tabular-nums">{lempiras(moroso.deudaTotal)}</dd></div>
      </dl>
      <Field>
        <FieldLabel htmlFor="motivo-suspension">Motivo (opcional)</FieldLabel>
        <Textarea id="motivo-suspension" value={motivo} maxLength={200} onChange={(e) => setMotivo(e.target.value)} placeholder={`Por defecto: mora de ${moroso.mesesAdeudados} meses`} />
        <FieldDescription>Queda registrado en la bitácora junto con quién suspendió.</FieldDescription>
      </Field>
      {!candidata && (
        <>
          <p role="note" className="rounded-md border border-warning/50 p-3 text-sm">
            Esta conexión no llega al umbral de {moroso.umbralMeses} meses. Para suspenderla hay que forzar la suspensión.
          </p>
          <CampoEstado id="forzar-suspension" etiqueta="Forzar la suspensión" checked={forzar} onChange={setForzar} />
        </>
      )}
    </FormDrawer>
  )
}

/** Reconexión: crea una sola vez el cargo de reconexión y reconecta solo sin mora ni saldo pendiente de reconexión. */
export function ReconectarDrawer({ open, onOpenChange, conexion, esDemo }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  conexion: { conexionId: number; codigo: string; nombre: string }
  esDemo: boolean
}) {
  const ejecutar = useAccionJunta(almacenDemo)
  const [resultado, setResultado] = React.useState<Reconexion | null>(null)
  const [ocupado, setOcupado] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const enviando = React.useRef(false)

  async function intentar() {
    if (enviando.current) return
    enviando.current = true
    setOcupado(true)
    setError(null)
    try {
      const respuesta = await ejecutar({
        esDemo,
        real: async (base) => reconexionSchema.parse(await api(`${base}/conexiones/${conexion.conexionId}/reconexion`, { method: "POST" })),
        demo: (estado) => demoOps!.reconectar(estado, conexion.conexionId),
      })
      setResultado(respuesta)
      if (respuesta.reconectada) {
        if (esDemo) avisarDemo()
        else avisarExito("Conexión reconectada")
        onOpenChange(false)
      }
    } catch (razon) {
      setError((razon as Error).message)
    } finally {
      enviando.current = false
      setOcupado(false)
    }
  }

  return (
    <Drawer open={open} onOpenChange={(valor) => { if (!enviando.current) onOpenChange(valor) }} direction="right">
      <DrawerContent className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-md">
        <DrawerHeader>
          <DrawerTitle>Reconectar la conexión {conexion.codigo}</DrawerTitle>
          <DrawerDescription>{conexion.nombre}</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4" aria-busy={ocupado}>
          <p className="text-sm text-muted-foreground">
            Se reconecta solo si no quedan mensualidades vencidas y el cargo de reconexión está pagado.
            Si la junta cobra reconexión, el cargo se crea una sola vez al intentarlo.
          </p>
          {resultado && !resultado.reconectada && (
            <div role="alert" className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-4 text-sm">
              <p className="font-medium">Todavía no se puede reconectar.</p>
              <dl className="flex flex-col gap-1">
                <div className="flex justify-between"><dt>Mensualidades vencidas</dt><dd className="tabular-nums">{resultado.mensualidadesAdeudadas} ({lempiras(resultado.deudaMensualidades)})</dd></div>
                <div className="flex justify-between"><dt>Saldo de la reconexión</dt><dd className="tabular-nums">{lempiras(resultado.saldoReconexion)}</dd></div>
              </dl>
              <p className="text-muted-foreground">Registrá el pago en caja y volvé a intentarlo.</p>
            </div>
          )}
          {error && <p role="alert" className="text-destructive">{error}</p>}
        </div>
        <DrawerFooter className="flex-row justify-between border-t">
          <Button type="button" variant="outline" disabled={ocupado} onClick={() => onOpenChange(false)}>Cerrar</Button>
          <Button type="button" disabled={ocupado} onClick={() => void intentar()}><PlugZapIcon /> {ocupado ? "Reconectando…" : "Reconectar"}</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
