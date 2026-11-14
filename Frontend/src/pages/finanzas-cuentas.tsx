import * as React from "react"
import { Link } from "react-router"
import { ArrowRightIcon, BanknoteIcon, LandmarkIcon, PencilIcon, PlusIcon, PowerIcon, ScaleIcon, WalletIcon } from "lucide-react"
import { avisarError, avisarExito } from "@/lib/avisar"

import { useAuth } from "@/components/auth-provider"
import { DemoBadge } from "@/components/demo-badge"
import { Indicador } from "@/components/cobros/bloques"
import { CuentaDrawer } from "@/components/finanzas/cuenta-drawer"
import { EstadoModulo } from "@/components/modulo-estado"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { useCuentas } from "@/hooks/use-finanzas"
import { useAccionJunta } from "@/hooks/use-modulo"
import { api, jsonBody } from "@/lib/api"
import { almacenDemo, demoOpsFinanzas } from "@/lib/demo/fuentes"
import type { Cuenta } from "@/lib/modulos/contratos"
import { ETIQUETA_TIPO_CUENTA } from "@/lib/modulos/etiquetas"
import { avisarDemo } from "@/lib/modulos/fuente"
import { centavosATexto, lempiras, sumarDinero } from "@/lib/modulos/formato"

const enmascarar = (numero: string | null) => (numero ? `•••• ${numero.slice(-4)}` : "—")

export default function FinanzasCuentasPage() {
  const auth = useAuth()
  const cuentas = useCuentas()
  const ejecutar = useAccionJunta(almacenDemo)
  const [drawer, setDrawer] = React.useState<{ cuenta: Cuenta | null; clave: number } | null>(null)
  const [abierto, setAbierto] = React.useState(false)
  const [ocupada, setOcupada] = React.useState<number | null>(null)
  const puedeEditar = auth.can("finanzas.editar")
  const lista = cuentas.data ?? []
  const activas = lista.filter((c) => c.estado === "activo")
  const total = (filas: Cuenta[]) => lempiras(centavosATexto(sumarDinero(filas.map((c) => c.saldoCalculado))))
  const abrir = (cuenta: Cuenta | null) => { setDrawer((d) => ({ cuenta, clave: (d?.clave ?? 0) + 1 })); setAbierto(true) }

  async function alternar(cuenta: Cuenta) {
    if (ocupada !== null) return
    setOcupada(cuenta.cuentaId)
    try {
      const activa = cuenta.estado !== "activo"
      await ejecutar({
        esDemo: cuentas.esDemo,
        real: (base) => api(`${base}/cuentas-bancarias/${cuenta.cuentaId}/estado`, { method: "PATCH", body: jsonBody({ activa }) }),
        demo: (estado) => demoOpsFinanzas!.estadoCuenta(estado, cuenta.cuentaId, activa),
      })
      if (cuentas.esDemo) avisarDemo()
      else avisarExito(activa ? "Cuenta activada" : "Cuenta desactivada")
    } catch (razon) {
      avisarError("No se pudo cambiar el estado de la cuenta", razon)
    } finally {
      setOcupada(null)
    }
  }

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-muted-foreground">Cuentas de banco y cajas donde la junta recibe y custodia su dinero. El saldo se calcula desde el libro de movimientos.</p>
        <div className="flex flex-wrap items-center gap-2">
          {cuentas.esDemo && <DemoBadge />}
          <Button variant="outline" asChild><Link to="/finanzas/saldos"><ScaleIcon /> Conciliar saldos</Link></Button>
          {puedeEditar && <Button onClick={() => abrir(null)}><PlusIcon /> Nueva cuenta</Button>}
        </div>
      </div>

      <EstadoModulo origen={cuentas.origen} error={cuentas.error} nombre="las cuentas" onReintentar={cuentas.reload}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Indicador titulo="Saldo total" valor={total(activas)} detalle={`${activas.length} cuentas activas`} icono={WalletIcon} />
          <Indicador titulo="En cuentas bancarias" valor={total(activas.filter((c) => c.tipo !== "caja"))} detalle={`${activas.filter((c) => c.tipo !== "caja").length} cuentas`} icono={LandmarkIcon} />
          <Indicador titulo="En caja" valor={total(activas.filter((c) => c.tipo === "caja"))} detalle={`${activas.filter((c) => c.tipo === "caja").length} cajas`} icono={BanknoteIcon} />
          <Indicador titulo="Inactivas" valor={String(lista.length - activas.length)} detalle="No reciben movimientos nuevos" icono={PowerIcon} />
        </div>

        {lista.length === 0 ? (
          <p className="text-muted-foreground">Todavía no hay cuentas registradas en esta junta.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Cuentas de la junta">
            {lista.map((c) => (
              <li key={c.cuentaId}>
                <Card className={c.estado === "inactivo" ? "opacity-70" : ""}>
                  <CardHeader>
                    <CardDescription>{c.banco ?? "Efectivo en la junta"}</CardDescription>
                    <CardTitle>{c.alias ?? ETIQUETA_TIPO_CUENTA[c.tipo]}</CardTitle>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">{ETIQUETA_TIPO_CUENTA[c.tipo]}</Badge>
                      {c.estado === "inactivo" && <Badge variant="secondary">Inactiva</Badge>}
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2">
                    {c.tipo !== "caja" && <p className="font-mono text-sm text-muted-foreground">Cuenta {enmascarar(c.numeroCuenta)}</p>}
                    <p className="text-sm text-muted-foreground">Saldo en libros</p>
                    <p className="text-3xl font-semibold tabular-nums">{lempiras(c.saldoCalculado)}</p>
                  </CardContent>
                  <CardFooter className="justify-between gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/finanzas/movimientos?cuentaId=${c.cuentaId}`}>Movimientos <ArrowRightIcon /></Link>
                    </Button>
                    {puedeEditar && (
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="size-8" onClick={() => abrir(c)}><PencilIcon /><span className="sr-only">Editar la cuenta {c.alias ?? c.cuentaId}</span></Button>
                        <Button variant="ghost" size="icon" className="size-8" disabled={ocupada !== null} onClick={() => void alternar(c)}>
                          <PowerIcon /><span className="sr-only">{c.estado === "activo" ? "Desactivar" : "Activar"} la cuenta {c.alias ?? c.cuentaId}</span>
                        </Button>
                      </div>
                    )}
                  </CardFooter>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </EstadoModulo>

      {drawer && <CuentaDrawer key={drawer.clave} open={abierto} onOpenChange={setAbierto} cuenta={drawer.cuenta} esDemo={cuentas.esDemo} />}
    </div>
  )
}
