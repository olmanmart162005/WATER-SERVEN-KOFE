import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import { BitacoraProvider } from "@/components/bitacora-provider"
import { AbonadosProvider } from "@/components/abonados-provider"
import { CatalogosProvider } from "@/components/catalogos-provider"
import { AuthProvider, RequireAuth, useAuth } from "@/components/auth-provider"
import { RolesProvider } from "@/components/roles-provider"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import AppLayout from "@/layouts/app-layout"
import ConexionPage from "@/pages/conexion"
import AbonadosPage from "@/pages/abonados"
import CatalogosPage from "@/pages/catalogos"
import CalendarioPage from "@/pages/calendario"
import ChangePasswordPage from "@/pages/change-password"
import ForgotPasswordPage from "@/pages/forgot-password"
import JuntasPage from "@/pages/juntas"
import LandingPage from "@/pages/landing"
import LoginPage from "@/pages/login"
import DashboardPage from "@/pages/dashboard"
import MiPerfilPage from "@/pages/mi-perfil"
import PreferencesPage from "@/pages/preferences"
import RolesPermisosPage from "@/pages/roles-permisos"
import BitacoraPage from "@/pages/bitacora"
import UsuariosPage from "@/pages/usuarios"

function ScopedAppLayout() {
  const auth = useAuth()
  return <RolesProvider><CatalogosProvider key={`${auth.identityKey}:${auth.juntaId}`}><BitacoraProvider><AbonadosProvider><AppLayout /></AbonadosProvider></BitacoraProvider></CatalogosProvider></RolesProvider>
}

export default function App() {
  return <ThemeProvider><TooltipProvider><BrowserRouter><AuthProvider>
    <Routes>
      <Route element={<RequireAuth />}>
        <Route element={<ScopedAppLayout />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route element={<RequireAuth permission="abonados.ver" />}>
            <Route path="abonados" element={<AbonadosPage />} />
            <Route path="abonados/conexiones/:codigo" element={<ConexionPage />} />
          </Route>
          <Route element={<RequireAuth permission="catalogos.ver" />}><Route path="catalogos" element={<CatalogosPage />} /></Route>
          <Route element={<RequireAuth permission="catalogos.ver" />}><Route path="calendario" element={<CalendarioPage />} /></Route>
          <Route path="mi-perfil" element={<MiPerfilPage />} />
          <Route path="preferencias" element={<PreferencesPage />} />
          <Route element={<RequireAuth permission="roles.ver" />}><Route path="roles-y-permisos" element={<RolesPermisosPage />} /></Route>
          <Route element={<RequireAuth permission="bitacora.ver" />}><Route path="bitacora" element={<BitacoraPage />} /></Route>
          <Route element={<RequireAuth permission="usuarios.ver" />}><Route path="usuarios" element={<UsuariosPage />} /></Route>
        </Route>
        <Route path="juntas" element={<JuntasPage />} />
      </Route>
      <Route index element={<LandingPage />} />
      <Route path="login" element={<LoginPage />} />
      <Route path="registro" element={<Navigate to="/login" replace state={{ registrationManaged: true }} />} />
      <Route path="olvide-contrasena" element={<ForgotPasswordPage />} />
      <Route path="cambiar-contrasena" element={<ChangePasswordPage />} />
    </Routes>
  </AuthProvider></BrowserRouter></TooltipProvider></ThemeProvider>
}
