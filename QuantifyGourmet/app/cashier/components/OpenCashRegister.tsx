"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Lock, Unlock, Wallet, TrendingUp, CalendarX, Users, Shield, ArrowRight } from "lucide-react"
import { usePerformance } from "@/app/contexts/PerformanceContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { cn } from "@/lib/utils"

interface TodaySession {
  id: string
  sedeNombre: string
  usuarioNombre: string
  estado: string
  fechaApertura: string
  fechaCierre?: string
  montoApertura: number
}

type CashMode = "LIBRE" | "RESERVADO"

interface OpenCashRegisterProps {
  onOpen: (amount: number, modo: CashMode) => void
  lastSession?: {
    totalSales: number
    difference: number
  } | null
  // Props para validación de apertura disponible (sin simultaneidad)
  canOpenToday?: boolean
  cannotOpenReason?: string | null
  todaySession?: TodaySession | null
  // Props para modo de caja
  defaultModo?: CashMode
}

const QUICK_AMOUNTS = [
  { value: 20, label: "20" },
  { value: 50, label: "50" },
  { value: 100, label: "100" },
  { value: 200, label: "200" },
  { value: 300, label: "300" },
]

export function OpenCashRegister({
  onOpen,
  lastSession,
  canOpenToday = true,
  cannotOpenReason,
  todaySession,
  defaultModo = "LIBRE",
  isAllowedToOpen = true
}: OpenCashRegisterProps & { isAllowedToOpen?: boolean }) {
  const [amount, setAmount] = useState("")
  const [isOpening, setIsOpening] = useState(false)
  const [modo, setModo] = useState<CashMode>(defaultModo)
  const { isPerformanceMode } = usePerformance()

  const ContainerWrapper = isPerformanceMode ? "div" : motion.div
  const IconWrapper = isPerformanceMode ? "div" : motion.div
  const InnerIconWrapper = isPerformanceMode ? "div" : motion.div
  const AlertWrapper = isPerformanceMode ? "div" : motion.div
  const ButtonContentWrapper = isPerformanceMode ? "div" : motion.div

  const handleOpen = async () => {
    const numAmount = parseFloat(amount)
    if (numAmount >= 0) {
      setIsOpening(true)
      await new Promise(r => setTimeout(r, 800))
      onOpen(numAmount, modo)
    }
  }

  const numericAmount = parseFloat(amount || "0")

  // Validar si se puede abrir (tiene monto)
  const canOpen = amount && numericAmount >= 0 && !isOpening

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-140px)] p-4 lg:p-8">
      <ContainerWrapper
        {...(!isPerformanceMode && { initial: { opacity: 0, scale: 0.95 }, animate: { opacity: 1, scale: 1 }, transition: { type: "spring", duration: 0.5 } })}
        className="w-full max-w-2xl"
      >
        <div className="relative">
          {/* Background Glow Effect */}
          <div className="absolute -inset-1 rounded-[2rem] bg-gradient-to-r from-primary/20 via-orange-500/10 to-primary/20 blur-2xl opacity-50" />

          <Card className="relative border-0 bg-card/40 backdrop-blur-xl shadow-2xl ring-1 ring-white/10 overflow-hidden rounded-[2rem]">
            {/* Top Decoration */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-primary/50 via-orange-500/50 to-primary/50 opacity-50" />

            <CardHeader className="text-center pb-2 pt-8 relative z-10">
              <IconWrapper
                className="mx-auto w-24 h-24 rounded-3xl bg-gradient-to-br from-card to-card/50 shadow-inner ring-1 ring-white/10 flex items-center justify-center mb-6 relative group"
                {...(!isPerformanceMode && { whileHover: { scale: 1.05 }, animate: isOpening ? { scale: [1, 1.2, 0], rotate: [0, 90], borderRadius: "50%" } : {} })}
              >
                {/* Inner Glow */}
                <div className="absolute inset-0 rounded-3xl bg-primary/5 group-hover:bg-primary/10 transition-colors" />

                <AnimatePresence mode="wait">
                  {isOpening ? (
                    <InnerIconWrapper
                      key="unlocking"
                      {...(!isPerformanceMode && { initial: { opacity: 0, scale: 0.5 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0 } })}
                    >
                      <Unlock className="h-10 w-10 text-primary drop-shadow-[0_0_15px_rgba(255,161,66,0.5)]" />
                    </InnerIconWrapper>
                  ) : (
                    <InnerIconWrapper
                      key="locked"
                      {...(!isPerformanceMode && { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } })}
                    >
                      <Lock className="h-10 w-10 text-primary/80 group-hover:text-primary transition-colors" />
                    </InnerIconWrapper>
                  )}
                </AnimatePresence>
              </IconWrapper>

              <div className="space-y-2">
                <CardTitle className="text-3xl lg:text-4xl font-display font-bold text-foreground tracking-tight">
                  <span className="text-primary">Caja</span> Cerrada
                </CardTitle>
                <CardDescription className="text-muted-foreground text-lg">
                  {isAllowedToOpen ? "Configura tu sesión de trabajo" : "Esperando apertura por administrador"}
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="p-6 lg:p-8 space-y-8 relative z-10">
              {/* Alerta: No tienes permisos para abrir */}
              {!isAllowedToOpen && (
                <AlertWrapper
                  {...(!isPerformanceMode && { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 } })}
                >
                  <Alert className="bg-blue-50/50 border-blue-200">
                    <Shield className="h-5 w-5 text-blue-600" />
                    <AlertTitle className="text-blue-800 ml-2">Modo Observador</AlertTitle>
                    <AlertDescription className="text-blue-700 ml-2">
                      No tienes permisos para abrir la caja. Por favor, espera a que un administrador o cajero inicie el turno.
                    </AlertDescription>
                  </Alert>
                </AlertWrapper>
              )}

              {/* Alerta: No se puede abrir caja ahora (si tiene permisos) */}
              {isAllowedToOpen && !canOpenToday && (
                <AlertWrapper
                  {...(!isPerformanceMode && { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" } })}
                  className="overflow-hidden"
                >
                    <Alert variant="destructive" className="border-amber-500/30 bg-amber-500/10 backdrop-blur-md">
                      <CalendarX className="h-5 w-5 text-amber-500" />
                      <AlertTitle className="text-amber-600 font-bold ml-2">Caja no disponible</AlertTitle>
                      <AlertDescription className="text-amber-600/90 ml-2">
                        {cannotOpenReason || "Ya existe una caja abierta para esta sede."}
                      </AlertDescription>
                    </Alert>

                  {todaySession && (
                    <div className="mt-4 p-4 rounded-xl bg-card/50 border border-white/5 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                        <TrendingUp className="w-4 h-4" /> Resumen de sesión actual
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 rounded-lg bg-background/50">
                          <p className="text-xs text-muted-foreground">Estado</p>
                          <p className={cn("font-bold", todaySession.estado === 'ABIERTA' ? 'text-emerald-500' : 'text-blue-500')}>
                            {todaySession.estado}
                          </p>
                        </div>
                        <div className="p-3 rounded-lg bg-background/50">
                          <p className="text-xs text-muted-foreground">Responsable</p>
                          <p className="font-medium truncate">{todaySession.usuarioNombre}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </AlertWrapper>
              )}

              {/* Controles Principales (Solo si tiene permisos) */}
              {isAllowedToOpen && canOpenToday && (
                <div className="grid gap-6">
                  {/* Selector de Modo */}
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider ml-1">
                      Modo de Caja
                    </Label>
                    <Select value={modo} onValueChange={(v) => setModo(v as CashMode)}>
                      <SelectTrigger className="h-12 bg-background/50 border-white/10 focus:ring-primary/20">
                        {modo === "LIBRE" ? <Users className="w-4 h-4 mr-2 text-emerald-500" /> : <Shield className="w-4 h-4 mr-2 text-amber-500" />}
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="LIBRE">
                          <span className="font-medium">Modo Libre</span> <span className="text-muted-foreground text-xs ml-2">(Todos cobran)</span>
                        </SelectItem>
                        <SelectItem value="RESERVADO">
                          <span className="font-medium">Modo Reservado</span> <span className="text-muted-foreground text-xs ml-2">(Privado)</span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Input de Monto Principal */}
                  <div className="space-y-4">
                    <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-gradient-to-b from-background/80 to-background/40 border border-white/5 ring-1 ring-primary/10 shadow-inner">
                      <Label className="text-sm font-medium text-muted-foreground mb-2">Monto inicial en caja</Label>
                      <div className="relative flex items-center justify-center">
                        <span className="text-4xl font-light text-muted-foreground/50 mr-2">S/</span>
                        <Input
                          type="number"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          className="h-auto border-0 bg-transparent p-0 text-6xl font-bold text-center w-full max-w-[300px] focus-visible:ring-0 placeholder:text-muted-foreground/20"
                          placeholder="0.00"
                          autoFocus
                          onKeyDown={(e) => e.key === "Enter" && canOpen && handleOpen()}
                        />
                      </div>
                      <div className="h-1 w-24 bg-primary/20 rounded-full mt-2" />
                    </div>

                    {/* Quick Amounts Chips */}
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {QUICK_AMOUNTS.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => setAmount(opt.value.toString())}
                          className={cn(
                            "px-4 py-2 rounded-full text-sm font-medium transition-all border",
                            numericAmount === opt.value
                              ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/25 scale-105"
                              : "bg-background/50 text-muted-foreground border-white/10 hover:bg-background hover:border-primary/30 hover:text-foreground"
                          )}
                        >
                          S/ {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Botón de Acción */}
                  <Button
                    onClick={handleOpen}
                    disabled={!canOpen}
                    className="w-full h-16 text-lg font-bold rounded-xl shadow-xl shadow-primary/20 hover:shadow-primary/40 transition-all bg-gradient-to-r from-primary to-orange-600 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed group relative overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 rounded-xl" />
                    <AnimatePresence mode="wait">
                      {isOpening ? (
                        <ButtonContentWrapper
                          key="opening"
                          {...(!isPerformanceMode && { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -20 } })}
                          className="flex items-center gap-3 relative z-10"
                        >
                          <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Iniciando turno...</span>
                        </ButtonContentWrapper>
                      ) : (
                        <ButtonContentWrapper
                          key="idle"
                          {...(!isPerformanceMode && { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -20 } })}
                          className="flex items-center gap-3 relative z-10"
                        >
                          <Wallet className="w-5 h-5" />
                          <span>Abrir Caja</span>
                          <ArrowRight className="w-5 h-5 opacity-50 group-hover:translate-x-1 transition-transform" />
                        </ButtonContentWrapper>
                      )}
                    </AnimatePresence>
                  </Button>
                </div>
              )}

              {/* Info última sesión */}
              {lastSession && (
                <div className="pt-4 border-t border-white/5">
                  <div className="flex items-center justify-between text-sm text-muted-foreground px-2">
                    <span className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 opacity-70" /> Último cierre
                    </span>
                    <span className="flex items-center gap-2">
                      <span className={cn("font-medium", lastSession.difference >= 0 ? "text-emerald-500" : "text-rose-500")}>
                        {lastSession.difference >= 0 ? "+" : ""}S/ {lastSession.difference.toFixed(2)}
                      </span>
                      <span className="opacity-30">|</span>
                      <span>Total: S/ {lastSession.totalSales.toFixed(2)}</span>
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <p className="text-center text-xs text-muted-foreground/50 mt-6">
          Sistema de Control de Caja v2.0 • QuantifyGourmet
        </p>
      </ContainerWrapper>
    </div>
  )
}
