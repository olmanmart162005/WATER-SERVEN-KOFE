import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import { DataTable } from "@/components/data-table"
import { SectionCards } from "@/components/section-cards"
import { useAuth } from "@/components/auth-provider"
import { EstadoModulo } from "@/components/modulo-estado"
import { useModuloJunta } from "@/hooks/use-modulo"
import { dashboardRespuestaSchema } from "@/lib/modulos/contratos"

export default function DashboardPage() {
  const auth = useAuth()
  // Sin selector de mes: el servidor usa el mes actual de la junta (fn_hoy).
  const dashboard = useModuloJunta({ permiso: "cobros.ver", sub: "/dashboard", schema: dashboardRespuestaSchema })
  return (
    <EstadoModulo origen={dashboard.origen} error={dashboard.error} nombre="el dashboard" onReintentar={dashboard.reload}>
      {dashboard.data && <>
        <SectionCards indicadores={dashboard.data.indicadores} />
        <div className="px-4 lg:px-6">
          <ChartAreaInteractive mes={dashboard.data.mes} pagos={dashboard.data.pagosPorDia} />
        </div>
        <DataTable data={dashboard.data.morosos} puedeSuspender={auth.can("cobros.suspender")} />
      </>}
    </EstadoModulo>
  )
}
