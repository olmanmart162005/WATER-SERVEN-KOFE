import { BrowserRouter, Route, Routes } from "react-router"

import { BitacoraProvider } from "@/components/bitacora-provider"
import { AbonadosProvider } from "@/components/abonados-provider"
import { CatalogosProvider } from "@/components/catalogos-provider"
import { RolesProvider } from "@/components/roles-provider"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import AppLayout from "@/layouts/app-layout"
import ConexionPage from "@/pages/conexion"
import AbonadosPage from "@/pages/abonados"
import CatalogosPage from "@/pages/catalogos"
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
import SignupPage from "@/pages/signup"
import UsuariosPage from "@/pages/usuarios"

export default function App() {
  return (
    <ThemeProvider>
      <TooltipProvider>
        <RolesProvider>
        <CatalogosProvider>
        <BitacoraProvider>
        <AbonadosProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="abonados" element={<AbonadosPage />} />
              <Route path="abonados/conexiones/:codigo" element={<ConexionPage />} />
              <Route path="catalogos" element={<CatalogosPage />} />
              <Route path="mi-perfil" element={<MiPerfilPage />} />
              <Route path="preferencias" element={<PreferencesPage />} />
              <Route path="roles-y-permisos" element={<RolesPermisosPage />} />
              <Route path="bitacora" element={<BitacoraPage />} />
              <Route path="usuarios" element={<UsuariosPage />} />
            </Route>
            <Route index element={<LandingPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="registro" element={<SignupPage />} />
            <Route path="olvide-contrasena" element={<ForgotPasswordPage />} />
            <Route path="cambiar-contrasena" element={<ChangePasswordPage />} />
            <Route path="juntas" element={<JuntasPage />} />
          </Routes>
        </BrowserRouter>
        </AbonadosProvider>
        </BitacoraProvider>
        </CatalogosProvider>
        </RolesProvider>
      </TooltipProvider>
    </ThemeProvider>
  )
}
