import { Outlet, useLocation } from "react-router"

import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

const TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/roles-y-permisos": "Roles y permisos",
  "/abonados": "Abonados y conexiones",
  "/catalogos": "Catálogos",
  "/calendario": "Calendario de distribución",
  "/mi-perfil": "Mi perfil",
  "/bitacora": "Bitácora",
  "/usuarios": "Usuarios",
  "/preferencias": "Preferencias de diseño",
}

export default function AppLayout() {
  const { pathname } = useLocation()

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader
          title={
            TITLES[pathname] ??
            (pathname.startsWith("/abonados") ? "Abonados y conexiones" : "")
          }
        />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <Outlet />
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
