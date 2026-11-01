import {
  LandingFooter,
  LlamadoSection,
  PasosSection,
  PreguntasSection,
} from "@/components/landing/cierre"
import { FuncionesSection } from "@/components/landing/funciones"
import { HeroSection } from "@/components/landing/hero"
import { LandingNavbar } from "@/components/landing/navbar"

export default function LandingPage() {
  return (
    <div className="min-h-svh bg-background">
      <LandingNavbar />
      <main>
        <HeroSection />
        <FuncionesSection />
        <PasosSection />
        <PreguntasSection />
        <LlamadoSection />
      </main>
      <LandingFooter />
    </div>
  )
}
