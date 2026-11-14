import { motion, type Variants } from "motion/react"
import * as React from "react"
import { useNavigate } from "react-router"

import { LaserFlow } from "@/components/landing/laser-flow"

import { Badge } from "@/components/ui/badge"
import { ShimmerButton } from "@/components/ui/shimmer-button"

const container: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.15, delayChildren: 0.1 } },
}
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
}
const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: "easeOut" } },
}

const ALT =
  "Dashboard de una junta: abonados, conexiones morosas, pagos recibidos y reporte de morosidad"

/** Funde los cuatro bordes del haz para que el canvas nunca se vea recortado. */
const FADE: React.CSSProperties = {
  maskImage:
    "linear-gradient(to bottom, transparent 96px, black 200px, black calc(100% - 140px), transparent), linear-gradient(to right, transparent, black 12%, black 88%, transparent)",
  WebkitMaskImage:
    "linear-gradient(to bottom, transparent 96px, black 200px, black calc(100% - 140px), transparent), linear-gradient(to right, transparent, black 12%, black 88%, transparent)",
  maskComposite: "intersect",
  WebkitMaskComposite: "source-in",
}

/** Color primario y modo (claro/oscuro) vigentes; se actualiza al cambiar preset o tema. */
function useAccent() {
  const read = () => {
    const root = document.documentElement
    return {
      color: getComputedStyle(root).getPropertyValue("--primary").trim() || "#3847ff",
      dark: root.classList.contains("dark"),
    }
  }
  const [accent, setAccent] = React.useState(read)
  React.useEffect(() => {
    const update = () =>
      setAccent((prev) => {
        const next = read()
        return next.color === prev.color && next.dark === prev.dark ? prev : next
      })
    update()
    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-preset", "style"],
    })
    return () => observer.disconnect()
  }, [])
  return accent
}

export function HeroSection() {
  const navigate = useNavigate()
  const frameRef = React.useRef<HTMLDivElement>(null)
  const { color, dark } = useAccent()
  return (
    <motion.section
      id="inicio"
      variants={container}
      initial="hidden"
      animate="visible"
      className="relative mx-auto max-w-7xl px-6 pt-36"
    >
      <div
        className="pointer-events-none absolute top-0 -bottom-28 left-1/2 z-0 w-screen -translate-x-1/2"
        style={FADE}
      >
        <LaserFlow
          surfaceRef={frameRef}
          dpr={1}
          beamPosition={0.5}
          color={color}
          theme={dark ? "dark" : "light"}
          intensity={dark ? 1.25 : 1.4}
          fog={dark ? 0.12 : 0.1}
          dust={dark ? 1.4 : 0.8}
          beamWidth={1}
          flare={1.3}
          spread={1.4}
        />
      </div>
      <motion.div className="relative z-10 flex items-center justify-center" variants={fadeUp}>
        <Badge variant="outline" className="h-auto bg-background/70 px-4 py-2 text-sm font-medium backdrop-blur-sm">
          Gestión de juntas de agua
        </Badge>
      </motion.div>

      <div className="relative z-10 mt-8 text-center">
        <motion.h1 className="text-4xl font-bold tracking-tight sm:text-6xl [text-shadow:0_0_14px_var(--background),0_0_28px_var(--background),0_0_44px_var(--background)]" variants={fadeUp}>
          Administra tu junta de agua en un solo lugar
        </motion.h1>
        <motion.p
          className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-foreground/80 [text-shadow:0_0_14px_var(--background),0_0_28px_var(--background),0_0_44px_var(--background)]"
          variants={fadeUp}
        >
          Abonados, conexiones, cobros y pagos, morosidad, asambleas, finanzas y
          reportes, con roles y permisos para cada integrante de la directiva.
        </motion.p>
      </div>

      <motion.div className="relative z-10 my-6 mb-12 flex items-center justify-center" variants={fadeUp}>
        <ShimmerButton onClick={() => navigate("/registro")}>Crear cuenta</ShimmerButton>
      </motion.div>

      <motion.figure variants={scaleIn} className="relative z-10">
        <div
          ref={frameRef}
          className="relative overflow-hidden rounded-xl border bg-card shadow-2xl"
        >
          <img
            src="/landing/dashboard-light.png"
            alt={ALT}
            width={2160}
            height={1350}
            className="block w-full dark:hidden"
          />
          <img
            src="/landing/dashboard-dark.png"
            alt={ALT}
            width={2160}
            height={1350}
            className="hidden w-full dark:block"
          />
        </div>
        <figcaption className="mt-3 text-center text-sm text-muted-foreground">
          El panel de una junta, con sus indicadores y el reporte de morosidad.
        </figcaption>
      </motion.figure>
    </motion.section>
  )
}
