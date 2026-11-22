import * as React from "react"
import { ClockIcon, EyeIcon, PlusIcon, SearchIcon, SearchXIcon } from "lucide-react"
import { Link, useNavigate, useSearchParams } from "react-router"

import { useAuth } from "@/components/auth-provider"
import { AccionesFila } from "@/components/acciones-fila"
import { filaClicable } from "@/lib/fila-clicable"
import { FranjaResumen } from "@/components/cobros/bloques"
import { AvisoEjemplo } from "@/components/conciliacion/tabla-auxiliar"
import { ReportesConciliacion } from "@/components/conciliacion/reportes"
import { EstadoVacio } from "@/components/estado-vacio"
import { BandaFiltros } from "@/components/tabla/banda-filtros"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { fechaCorta, moneda } from "@/lib/catalogos"
import { ETIQUETA_ESTADO, HISTORIAL, ULTIMO_MES_CERRADO, VARIANTE_ESTADO } from "@/lib/conciliacion-mock"

const fechaHora = (iso: string) => `${fechaCorta(iso.slice(0, 10))} ${iso.slice(11, 16)}`

/**
 * Conciliación (propuesta con datos de ejemplo). Un módulo propio con tres partes: el historial de conciliaciones ya
 * generadas, el asistente «Nueva conciliación» (paso a paso) y los reportes. La conciliación es una fotografía de un
 * periodo: no se anula, se vuelve a generar y la anterior queda «reemplazada».
 */
export default function ConciliacionPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const vista = params.get("vista") === "reportes" ? "reportes" : "historial"
  const [busqueda, setBusqueda] = React.useState("")
  const [estado, setEstado] = React.useState("todas")
  const visibles = HISTORIAL.filter((c) => (estado === "todas" || c.estado === estado) && c.periodo.toLowerCase().includes(busqueda.trim().toLowerCase()))
  const vigentes = HISTORIAL.filter((c) => c.estado !== "reemplazada")
  const ultima = HISTORIAL[0]!
  const diferencia = vigentes.reduce((a, c) => a + c.diferencia, 0)
  const porRevisar = HISTORIAL.filter((c) => c.estado === "desactualizada").length

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 pt-1">
          <h1 className="text-2xl font-semibold tracking-tight">Conciliación</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Cada mes, la junta comprueba que lo registrado en el libro coincide con el dinero real de sus cuentas y deja una fotografía del periodo. Aquí están todas, y desde aquí se genera la siguiente.
          </p>
        </div>
        {auth.can("finanzas.editar") && <Button asChild><Link to="/finanzas/conciliacion/nueva"><PlusIcon /> Nueva conciliación</Link></Button>}
      </div>
      <AvisoEjemplo />

      <Tabs value={vista} onValueChange={(v) => setParams(v === "reportes" ? { vista: "reportes" } : {})}>
        <TabsList>
          <TabsTrigger value="historial">Historial</TabsTrigger>
          <TabsTrigger value="reportes">Reportes</TabsTrigger>
        </TabsList>
      </Tabs>

      {vista === "reportes" ? <ReportesConciliacion /> : (
        <>
          <FranjaResumen
            etiqueta="Estado de las conciliaciones"
            cifras={[
              { titulo: "Último cierre", valor: ultima.periodo, detalle: `Generado el ${fechaHora(ultima.generadoEn)}` },
              { titulo: "Meses conciliados", valor: `${ULTIMO_MES_CERRADO} de ${ULTIMO_MES_CERRADO}`, detalle: "De enero a octubre, sin huecos" },
              { titulo: "Diferencias acumuladas", valor: moneda(diferencia), detalle: "Entre el libro y el saldo real", alerta: diferencia !== 0 },
              { titulo: "Por revisar", valor: String(porRevisar), detalle: porRevisar ? "Conciliación desactualizada" : "Todo al día", alerta: porRevisar > 0 },
            ]}
          />
          <BandaFiltros etiqueta="Filtrar conciliaciones">
            <InputGroup className="min-w-48 flex-1 bg-background sm:max-w-xs">
              <InputGroupAddon><SearchIcon aria-hidden="true" /></InputGroupAddon>
              <InputGroupInput aria-label="Buscar conciliación por periodo" placeholder="Buscar por mes, por ejemplo «julio»" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </InputGroup>
            <label htmlFor="estado-conciliacion" className="text-xs text-muted-foreground">Estado</label>
            <Select value={estado} onValueChange={setEstado}>
              <SelectTrigger id="estado-conciliacion" className="w-48 bg-background"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas</SelectItem><SelectItem value="vigente">Vigentes</SelectItem>
                <SelectItem value="desactualizada">Desactualizadas</SelectItem><SelectItem value="reemplazada">Reemplazadas</SelectItem>
              </SelectContent>
            </Select>
          </BandaFiltros>

          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">Conciliaciones <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{visibles.length}</span></div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Periodo</TableHead><TableHead className="hidden md:table-cell">Cuentas</TableHead>
                  <TableHead className="text-right">Debe</TableHead><TableHead className="text-right">Haber</TableHead><TableHead className="text-right">Saldo final</TableHead>
                  <TableHead className="hidden text-right lg:table-cell">Diferencia</TableHead><TableHead>Estado</TableHead><TableHead className="hidden xl:table-cell">Generada</TableHead><TableHead className="w-8"><span className="sr-only">Abrir</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibles.length === 0 ? (
                  <TableRow className="hover:bg-transparent"><TableCell colSpan={9} className="p-0 whitespace-normal">
                    <EstadoVacio icono={SearchXIcon} titulo="Ninguna conciliación coincide" descripcion="Prueba con otro mes o quita el filtro de estado." accion={<Button variant="outline" onClick={() => { setBusqueda(""); setEstado("todas") }}>Limpiar filtros</Button>} />
                  </TableCell></TableRow>
                ) : visibles.map((c) => (
                  <TableRow key={c.id} {...filaClicable(() => navigate(`/finanzas/conciliacion/${c.id}`))}>
                    <TableCell>
                      <p className="font-medium">{c.periodo}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">{fechaCorta(c.desde)} al {fechaCorta(c.hasta)}</p>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{c.cuentas}</TableCell>
                    <TableCell className="text-right tabular-nums">{moneda(c.totalDebe)}</TableCell>
                    <TableCell className="text-right tabular-nums">{moneda(c.totalHaber)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{moneda(c.saldoFinal)}</TableCell>
                    <TableCell className={`hidden text-right tabular-nums lg:table-cell ${c.diferencia !== 0 ? "font-medium text-destructive" : "text-muted-foreground"}`}>{c.diferencia === 0 ? "Cuadra" : moneda(c.diferencia)}</TableCell>
                    <TableCell className="whitespace-normal">
                      <Badge variant={VARIANTE_ESTADO[c.estado]}>{ETIQUETA_ESTADO[c.estado]}</Badge>
                      {c.nota && <p className="mt-1 max-w-56 text-xs text-muted-foreground">{c.nota}</p>}
                    </TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground xl:table-cell"><span className="flex items-center gap-1"><ClockIcon className="size-3" aria-hidden="true" />{fechaHora(c.generadoEn)}</span><span>{c.generadoPor}</span></TableCell>
                    <TableCell><AccionesFila nombre={`la conciliación de ${c.periodo}`} acciones={[{ etiqueta: "Ver conciliación", icono: EyeIcon, onSelect: () => navigate(`/finanzas/conciliacion/${c.id}`) }]} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">Debe incluye los saldos iniciales de las cuentas; Haber son los egresos. Saldo final = Debe − Haber. Una conciliación no se anula: si algo cambia, se vuelve a generar y la anterior queda «reemplazada».</p>
        </>
      )}
    </div>
  )
}
