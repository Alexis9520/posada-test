"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { usePerformance } from "@/app/contexts/PerformanceContext"
import { 
  Lock, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle2, 
  Wallet,
  Receipt,
  Coins,
  Banknote,
  ChevronRight,
  ChevronLeft,
  RotateCcw
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import type { CashSession, CloseCashData } from "../types/cashier.types"

interface CloseCashModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (data: CloseCashData) => Promise<void> | void
  session: CashSession
}

type Step = "confirm" | "count" | "arqueo-detail" | "review"

// Arqueo detallado - denominaciones
const DENOMINACIONES = {
  billetes: [
    { valor: 200, tipo: "billete" },
    { valor: 100, tipo: "billete" },
    { valor: 50, tipo: "billete" },
    { valor: 20, tipo: "billete" },
    { valor: 10, tipo: "billete" },
  ],
  monedas: [
    { valor: 5, tipo: "moneda" },
    { valor: 2, tipo: "moneda" },
    { valor: 1, tipo: "moneda" },
    { valor: 0.5, tipo: "moneda" },
    { valor: 0.2, tipo: "moneda" },
    { valor: 0.1, tipo: "moneda" },
  ],
}

export function CloseCashModal({ isOpen, onClose, onConfirm, session }: CloseCashModalProps) {
  const [step, setStep] = useState<Step>("confirm")
  const [activeTab, setActiveTab] = useState("rapido")
  
  // Montos
  const [montoCierre, setMontoCierre] = useState("")
  const [arqueoDetalle, setArqueoDetalle] = useState<Record<number, number>>({})
  const [observaciones, setObservaciones] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { isPerformanceMode } = usePerformance()

  // Wrappers condicionales
  const StepWrapper = isPerformanceMode ? "div" : motion.div
  const SpinnerWrapper = isPerformanceMode ? "div" : motion.div

  // Cálculos
  const totalEfectivo = session.totalEfectivo ?? 0
  const totalEntradas = session.totalEntradas ?? 0
  const totalSalidas = session.totalSalidas ?? 0
  const montoSistema = session.montoSistema ?? (session.montoApertura + totalEfectivo + totalEntradas - totalSalidas)
  const isBackendStateReady = session.montoSistema != null
  const numericCierre = parseFloat(montoCierre || "0")
  const arqueoTotal = Object.entries(arqueoDetalle).reduce(
    (sum, [valor, cantidad]) => sum + (parseFloat(valor) * cantidad), 
    0
  )
  const countedAmount = montoCierre ? numericCierre : arqueoTotal
  const diferencia = countedAmount - montoSistema

  const handleNext = () => {
    if (step === "confirm") {
      setStep("count")
    } else if (step === "count") {
      if (activeTab === "detallado") {
        setStep("arqueo-detail")
      } else {
        setStep("review")
      }
    } else if (step === "arqueo-detail") {
      setMontoCierre(arqueoTotal.toFixed(2))
      setStep("review")
    }
  }

  const handleBack = () => {
    if (step === "count") setStep("confirm")
    else if (step === "arqueo-detail") setStep("count")
    else if (step === "review") {
      if (activeTab === "detallado") setStep("arqueo-detail")
      else setStep("count")
    }
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    try {
      const detalleArray = Object.entries(arqueoDetalle).map(([denominacion, cantidad]) => ({
        denominacion: Number(denominacion),
        cantidad,
        subtotal: Number(denominacion) * cantidad,
      }))

      await onConfirm({
        montoCierre: countedAmount,
        montoSistema,
        diferencia,
        observaciones,
        arqueoDetalle: detalleArray.length > 0 ? detalleArray : undefined,
      })

      // Reset
      setStep("confirm")
      setMontoCierre("")
      setArqueoDetalle({})
      setObservaciones("")
      setActiveTab("rapido")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    if (!isSubmitting) {
      onClose()
      setStep("confirm")
      setMontoCierre("")
      setArqueoDetalle({})
      setObservaciones("")
      setActiveTab("rapido")
    }
  }

  const updateArqueo = (valor: number, cantidad: string) => {
    const num = parseInt(cantidad || "0")
    setArqueoDetalle(prev => ({
      ...prev,
      [valor]: num
    }))
  }

  const getDifferenceColor = (diff: number) => {
    if (diff === 0) return "text-green-600"
    if (diff > 0) return "text-blue-600"
    return "text-red-600"
  }

  const getDifferenceBg = (diff: number) => {
    if (diff === 0) return "bg-green-50 border-green-200"
    if (diff > 0) return "bg-blue-50 border-blue-200"
    return "bg-red-50 border-red-200"
  }

  // Props de animación condicionales
  const stepAnimationProps = !isPerformanceMode ? {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 }
  } : {}

  const previewAnimationProps = !isPerformanceMode ? {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 }
  } : {}

  const spinnerAnimationProps = !isPerformanceMode ? {
    animate: { rotate: 360 },
    transition: { duration: 1, repeat: Infinity, ease: "linear" }
  } : {}

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-br from-red-100 to-orange-100 rounded-xl">
              <Lock className="h-5 w-5 text-red-600" />
            </div>
            <span className="text-xl">Cierre de Caja</span>
          </DialogTitle>
          <DialogDescription>
            {step === "confirm" && "Revisa el resumen del turno antes de cerrar"}
            {step === "count" && "Ingresa el monto real contado en caja"}
            {step === "arqueo-detail" && "Arqueo detallado por denominación"}
            {step === "review" && "Verifica los datos antes de confirmar"}
          </DialogDescription>
        </DialogHeader>

        {/* Indicador de pasos */}
        <div className="flex items-center gap-2 mb-4">
          {["confirm", "count", "review"].map((s, i) => (
            <div key={s} className="flex items-center gap-2 flex-1">
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors",
                step === s ? "bg-primary text-primary-foreground" :
                ["count", "review", "arqueo-detail"].includes(step) && i < ["confirm", "count", "count", "review"].indexOf(step) 
                  ? "bg-green-100 text-green-700" 
                  : "bg-secondary text-muted-foreground"
              )}>
                {["count", "review", "arqueo-detail"].includes(step) && i < ["confirm", "count", "count", "review"].indexOf(step) ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  i + 1
                )}
              </div>
              {i < 2 && (
                <div className={cn(
                  "flex-1 h-1 rounded-full transition-colors",
                  ["count", "review", "arqueo-detail"].includes(step) && i < ["confirm", "count", "count", "review"].indexOf(step)
                    ? "bg-green-200"
                    : "bg-secondary"
                )} />
              )}
            </div>
          ))}
        </div>

        {isPerformanceMode ? (
          <div className="space-y-4">
            {/* PASO 1: CONFIRMACIÓN */}
            {step === "confirm" && (
              <div className="space-y-4">
                {/* Cards de resumen */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 bg-secondary/50 rounded-xl border border-border">
                    <div className="flex items-center gap-2 mb-1">
                      <Wallet className="h-4 w-4 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">Apertura</span>
                    </div>
                    <p className="text-xl font-bold text-foreground">
                      S/ {session.montoApertura.toFixed(2)}
                    </p>
                  </div>
                  <div className="p-4 bg-primary/5 rounded-xl border border-primary/20">
                    <div className="flex items-center gap-2 mb-1">
                      <Receipt className="h-4 w-4 text-primary" />
                      <span className="text-xs text-primary/70">Ventas</span>
                    </div>
                    <p className="text-xl font-bold text-primary">
                      S/ {session.totalVentas.toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Total esperado */}
                <div className="p-5 bg-gradient-to-br from-foreground to-foreground/90 rounded-xl text-primary-foreground">
                  <p className="text-sm opacity-80 mb-1">Efectivo esperado en caja</p>
                  <p className="text-4xl font-bold">S/ {montoSistema.toFixed(2)}</p>
                  <p className="text-xs opacity-60 mt-1">
                    Apertura + Ventas en efectivo/contra entrega + Entradas - Salidas
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Apertura</span>
                    <span className="font-medium">S/ {session.montoApertura.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Ventas efectivo + contra entrega</span>
                    <span className="font-medium text-green-700">+ S/ {totalEfectivo.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Movimientos de entrada</span>
                    <span className="font-medium text-green-700">+ S/ {totalEntradas.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Movimientos de salida</span>
                    <span className="font-medium text-red-700">- S/ {totalSalidas.toFixed(2)}</span>
                  </div>
                </div>

                {!isBackendStateReady && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                    <p className="text-xs text-amber-800">
                      Sincronizando estado de caja con backend. Espera unos segundos antes de confirmar cierre.
                    </p>
                  </div>
                )}

                {/* Alerta */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">
                      Importante
                    </p>
                    <p className="text-xs text-amber-700 mt-0.5">
                      Al cerrar la caja no podrás realizar más pagos. Asegúrate de contar 
                      todo el efectivo, incluyendo el monto de apertura.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* PASO 2: CONTEO */}
            {step === "count" && (
              <div className="space-y-4">
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="rapido">
                      <Banknote className="h-4 w-4 mr-1" />
                      Monto Total
                    </TabsTrigger>
                    <TabsTrigger value="detallado">
                      <Coins className="h-4 w-4 mr-1" />
                      Arqueo Detallado
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="rapido" className="mt-4 space-y-4">
                    <div className="space-y-2">
                      <Label className="text-base font-medium flex items-center gap-2">
                        <Wallet className="h-4 w-4 text-primary" />
                        Monto Contado en Caja
                      </Label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xl">
                          S/
                        </span>
                        <Input
                          type="number"
                          step="0.01"
                          value={montoCierre}
                          onChange={(e) => setMontoCierre(e.target.value)}
                          className="pl-12 h-16 text-2xl font-bold text-center"
                          placeholder="0.00"
                          autoFocus
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Ingresa el total de efectivo físico que tienes en caja
                      </p>
                    </div>

                    {/* Quick amounts */}
                    <div className="flex flex-wrap gap-2">
                      {[montoSistema - 100, montoSistema - 50, montoSistema, montoSistema + 50, montoSistema + 100].map((val) => (
                        <Button
                          key={val}
                          variant="outline"
                          size="sm"
                          onClick={() => setMontoCierre(Math.max(0, val).toFixed(2))}
                          className={cn(
                            "flex-1 min-w-[80px]",
                            val === montoSistema && "border-primary bg-primary/5"
                          )}
                        >
                          S/ {Math.max(0, val).toFixed(0)}
                        </Button>
                      ))}
                    </div>

                    {/* Preview de diferencia */}
                    {montoCierre && (
                      <div className={cn(
                        "rounded-xl p-4 text-center border-2",
                        getDifferenceBg(diferencia)
                      )}>
                        <p className="text-sm text-muted-foreground mb-1">Diferencia</p>
                        <div className="flex items-center justify-center gap-2">
                          {diferencia === 0 ? (
                            <CheckCircle2 className="h-6 w-6 text-green-600" />
                          ) : diferencia > 0 ? (
                            <TrendingUp className="h-6 w-6 text-blue-600" />
                          ) : (
                            <TrendingDown className="h-6 w-6 text-red-600" />
                          )}
                          <p className={cn("text-3xl font-bold", getDifferenceColor(diferencia))}>
                            {diferencia >= 0 ? "+" : "-"}S/ {Math.abs(diferencia).toFixed(2)}
                          </p>
                        </div>
                        <p className="text-sm mt-1 font-medium">
                          {diferencia === 0 ? "¡Cuadrado perfecto! 🎉" :
                           diferencia > 0 ? `Sobrante de S/ ${diferencia.toFixed(2)}` :
                           `Faltante de S/ ${Math.abs(diferencia).toFixed(2)}`}
                        </p>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="detallado" className="mt-4">
                    <div className="text-center p-8 bg-secondary/30 rounded-xl">
                      <Coins className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                      <p className="font-medium text-foreground">Arqueo Detallado</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Contaremos billetes y monedas por separado
                      </p>
                      <Button 
                        className="mt-4" 
                        onClick={() => setStep("arqueo-detail")}
                      >
                        Comenzar Arqueo
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            )}

            {/* PASO 3: ARQUEO DETALLADO */}
            {step === "arqueo-detail" && (
              <div className="space-y-4 max-h-[400px] overflow-auto pr-2">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-center gap-2">
                  <Coins className="h-4 w-4 text-amber-600" />
                  <p className="text-sm text-amber-800">
                    Ingresa la cantidad de cada denominación
                  </p>
                </div>

                {/* Billetes */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Banknote className="h-4 w-4" />
                    Billetes
                  </h4>
                  <div className="space-y-2">
                    {DENOMINACIONES.billetes.map((den) => (
                      <div key={den.valor} className="flex items-center gap-3 p-2 bg-secondary/30 rounded-lg">
                        <div className="w-20 text-right font-bold text-foreground">
                          S/ {den.valor}
                        </div>
                        <span className="text-muted-foreground">×</span>
                        <Input
                          type="number"
                          min="0"
                          value={arqueoDetalle[den.valor] || ""}
                          onChange={(e) => updateArqueo(den.valor, e.target.value)}
                          className="w-20 text-center"
                          placeholder="0"
                        />
                        <span className="text-sm text-muted-foreground flex-1 text-right">
                          = S/ {((arqueoDetalle[den.valor] || 0) * den.valor).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                {/* Monedas */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Coins className="h-4 w-4" />
                    Monedas
                  </h4>
                  <div className="space-y-2">
                    {DENOMINACIONES.monedas.map((den) => (
                      <div key={den.valor} className="flex items-center gap-3 p-2 bg-secondary/30 rounded-lg">
                        <div className="w-20 text-right font-bold text-foreground">
                          S/ {den.valor}
                        </div>
                        <span className="text-muted-foreground">×</span>
                        <Input
                          type="number"
                          min="0"
                          value={arqueoDetalle[den.valor] || ""}
                          onChange={(e) => updateArqueo(den.valor, e.target.value)}
                          className="w-20 text-center"
                          placeholder="0"
                        />
                        <span className="text-sm text-muted-foreground flex-1 text-right">
                          = S/ {((arqueoDetalle[den.valor] || 0) * den.valor).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Total arqueo */}
                <div className="p-4 bg-primary/5 rounded-xl border border-primary/20">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-foreground">Total del Arqueo</span>
                    <span className="text-2xl font-bold text-primary">
                      S/ {arqueoTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* PASO 4: REVIEW */}
            {step === "review" && (
              <div className="space-y-4">
                {/* Resumen final */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                    <span className="text-muted-foreground">Monto Apertura</span>
                    <span className="font-medium">S/ {session.montoApertura.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                    <span className="text-muted-foreground">Ventas Totales</span>
                    <span className="font-medium text-primary">+ S/ {session.totalVentas.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                    <span className="text-muted-foreground">Ventas en Efectivo + Contra entrega</span>
                    <span className="font-medium text-green-700">+ S/ {totalEfectivo.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                    <span className="text-muted-foreground">Movimientos Entrada</span>
                    <span className="font-medium text-green-700">+ S/ {totalEntradas.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                    <span className="text-muted-foreground">Movimientos Salida</span>
                    <span className="font-medium text-red-700">- S/ {totalSalidas.toFixed(2)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
                    <span className="font-medium">Efectivo Esperado (Backend)</span>
                    <span className="font-bold text-lg">S/ {montoSistema.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-primary/5 rounded-lg border border-primary/20">
                    <span className="font-medium">Total Contado (Cierre)</span>
                    <span className="font-bold text-lg text-primary">S/ {countedAmount.toFixed(2)}</span>
                  </div>
                </div>

                {/* Diferencia destacada */}
                <div className={cn(
                  "p-4 rounded-xl border-2 text-center",
                  getDifferenceBg(diferencia)
                )}>
                  <p className="text-sm text-muted-foreground mb-1">Diferencia Final</p>
                  <p className={cn("text-4xl font-bold", getDifferenceColor(diferencia))}>
                    {diferencia >= 0 ? "+" : "-"}
                    S/ {Math.abs(diferencia).toFixed(2)}
                  </p>
                  <Badge 
                    variant="outline" 
                    className={cn("mt-2", 
                      diferencia === 0 ? "border-green-300 text-green-700" :
                      diferencia > 0 ? "border-blue-300 text-blue-700" :
                      "border-red-300 text-red-700"
                    )}
                  >
                    {diferencia === 0 ? "CUADRADO" :
                     diferencia > 0 ? "SOBRANTE" : "FALTANTE"}
                  </Badge>
                </div>

                {/* Observaciones (obligatorio si hay diferencia) */}
                {diferencia !== 0 && (
                  <div className="space-y-2">
                    <Label className="text-red-500">
                      Observación <span className="text-red-500">*</span>
                      <span className="text-xs text-muted-foreground font-normal ml-1">
                        (requerido por diferencia)
                      </span>
                    </Label>
                    <textarea
                      value={observaciones}
                      onChange={(e) => setObservaciones(e.target.value)}
                      placeholder="Explica la razón de la diferencia..."
                      className="w-full min-h-[80px] p-3 rounded-md border border-input bg-background text-sm resize-none"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <motion.div className="space-y-4">
            {/* PASO 1: CONFIRMACIÓN */}
            {step === "confirm" && (
              <StepWrapper key="confirm" {...stepAnimationProps} className="space-y-4">
                {/* Cards de resumen */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 bg-secondary/50 rounded-xl border border-border">
                    <div className="flex items-center gap-2 mb-1">
                      <Wallet className="h-4 w-4 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">Apertura</span>
                    </div>
                    <p className="text-xl font-bold text-foreground">
                      S/ {session.montoApertura.toFixed(2)}
                    </p>
                  </div>
                  <div className="p-4 bg-primary/5 rounded-xl border border-primary/20">
                    <div className="flex items-center gap-2 mb-1">
                      <Receipt className="h-4 w-4 text-primary" />
                      <span className="text-xs text-primary/70">Ventas</span>
                    </div>
                    <p className="text-xl font-bold text-primary">
                      S/ {session.totalVentas.toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Total esperado */}
                <div className="p-5 bg-gradient-to-br from-foreground to-foreground/90 rounded-xl text-primary-foreground">
                  <p className="text-sm opacity-80 mb-1">Efectivo esperado en caja</p>
                  <p className="text-4xl font-bold">S/ {montoSistema.toFixed(2)}</p>
                  <p className="text-xs opacity-60 mt-1">
                    Apertura + Ventas en efectivo/contra entrega + Entradas - Salidas
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Apertura</span>
                    <span className="font-medium">S/ {session.montoApertura.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Ventas efectivo + contra entrega</span>
                    <span className="font-medium text-green-700">+ S/ {totalEfectivo.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Movimientos de entrada</span>
                    <span className="font-medium text-green-700">+ S/ {totalEntradas.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Movimientos de salida</span>
                    <span className="font-medium text-red-700">- S/ {totalSalidas.toFixed(2)}</span>
                  </div>
                </div>

                {!isBackendStateReady && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                    <p className="text-xs text-amber-800">
                      Sincronizando estado de caja con backend. Espera unos segundos antes de confirmar cierre.
                    </p>
                  </div>
                )}

                {/* Alerta */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">
                      Importante
                    </p>
                    <p className="text-xs text-amber-700 mt-0.5">
                      Al cerrar la caja no podrás realizar más pagos. Asegúrate de contar 
                      todo el efectivo, incluyendo el monto de apertura.
                    </p>
                  </div>
                </div>
              </StepWrapper>
            )}

            {/* PASO 2: CONTEO */}
            {step === "count" && (
              <StepWrapper key="count" {...stepAnimationProps} className="space-y-4">
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="rapido">
                      <Banknote className="h-4 w-4 mr-1" />
                      Monto Total
                    </TabsTrigger>
                    <TabsTrigger value="detallado">
                      <Coins className="h-4 w-4 mr-1" />
                      Arqueo Detallado
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="rapido" className="mt-4 space-y-4">
                    <div className="space-y-2">
                      <Label className="text-base font-medium flex items-center gap-2">
                        <Wallet className="h-4 w-4 text-primary" />
                        Monto Contado en Caja
                      </Label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xl">
                          S/
                        </span>
                        <Input
                          type="number"
                          step="0.01"
                          value={montoCierre}
                          onChange={(e) => setMontoCierre(e.target.value)}
                          className="pl-12 h-16 text-2xl font-bold text-center"
                          placeholder="0.00"
                          autoFocus
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Ingresa el total de efectivo físico que tienes en caja
                      </p>
                    </div>

                    {/* Quick amounts */}
                    <div className="flex flex-wrap gap-2">
                      {[montoSistema - 100, montoSistema - 50, montoSistema, montoSistema + 50, montoSistema + 100].map((val) => (
                        <Button
                          key={val}
                          variant="outline"
                          size="sm"
                          onClick={() => setMontoCierre(Math.max(0, val).toFixed(2))}
                          className={cn(
                            "flex-1 min-w-[80px]",
                            val === montoSistema && "border-primary bg-primary/5"
                          )}
                        >
                          S/ {Math.max(0, val).toFixed(0)}
                        </Button>
                      ))}
                    </div>

                    {/* Preview de diferencia */}
                    {montoCierre && (
                      <StepWrapper {...previewAnimationProps} className={cn(
                        "rounded-xl p-4 text-center border-2",
                        getDifferenceBg(diferencia)
                      )}>
                        <p className="text-sm text-muted-foreground mb-1">Diferencia</p>
                        <div className="flex items-center justify-center gap-2">
                          {diferencia === 0 ? (
                            <CheckCircle2 className="h-6 w-6 text-green-600" />
                          ) : diferencia > 0 ? (
                            <TrendingUp className="h-6 w-6 text-blue-600" />
                          ) : (
                            <TrendingDown className="h-6 w-6 text-red-600" />
                          )}
                          <p className={cn("text-3xl font-bold", getDifferenceColor(diferencia))}>
                            {diferencia >= 0 ? "+" : "-"}S/ {Math.abs(diferencia).toFixed(2)}
                          </p>
                        </div>
                        <p className="text-sm mt-1 font-medium">
                          {diferencia === 0 ? "¡Cuadrado perfecto! 🎉" :
                           diferencia > 0 ? `Sobrante de S/ ${diferencia.toFixed(2)}` :
                           `Faltante de S/ ${Math.abs(diferencia).toFixed(2)}`}
                        </p>
                      </StepWrapper>
                    )}
                  </TabsContent>

                  <TabsContent value="detallado" className="mt-4">
                    <div className="text-center p-8 bg-secondary/30 rounded-xl">
                      <Coins className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                      <p className="font-medium text-foreground">Arqueo Detallado</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Contaremos billetes y monedas por separado
                      </p>
                      <Button 
                        className="mt-4" 
                        onClick={() => setStep("arqueo-detail")}
                      >
                        Comenzar Arqueo
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>
              </StepWrapper>
            )}

            {/* PASO 3: ARQUEO DETALLADO */}
            {step === "arqueo-detail" && (
              <StepWrapper key="arqueo-detail" {...stepAnimationProps} className="space-y-4 max-h-[400px] overflow-auto pr-2">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-center gap-2">
                  <Coins className="h-4 w-4 text-amber-600" />
                  <p className="text-sm text-amber-800">
                    Ingresa la cantidad de cada denominación
                  </p>
                </div>

                {/* Billetes */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Banknote className="h-4 w-4" />
                    Billetes
                  </h4>
                  <div className="space-y-2">
                    {DENOMINACIONES.billetes.map((den) => (
                      <div key={den.valor} className="flex items-center gap-3 p-2 bg-secondary/30 rounded-lg">
                        <div className="w-20 text-right font-bold text-foreground">
                          S/ {den.valor}
                        </div>
                        <span className="text-muted-foreground">×</span>
                        <Input
                          type="number"
                          min="0"
                          value={arqueoDetalle[den.valor] || ""}
                          onChange={(e) => updateArqueo(den.valor, e.target.value)}
                          className="w-20 text-center"
                          placeholder="0"
                        />
                        <span className="text-sm text-muted-foreground flex-1 text-right">
                          = S/ {((arqueoDetalle[den.valor] || 0) * den.valor).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                {/* Monedas */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Coins className="h-4 w-4" />
                    Monedas
                  </h4>
                  <div className="space-y-2">
                    {DENOMINACIONES.monedas.map((den) => (
                      <div key={den.valor} className="flex items-center gap-3 p-2 bg-secondary/30 rounded-lg">
                        <div className="w-20 text-right font-bold text-foreground">
                          S/ {den.valor}
                        </div>
                        <span className="text-muted-foreground">×</span>
                        <Input
                          type="number"
                          min="0"
                          value={arqueoDetalle[den.valor] || ""}
                          onChange={(e) => updateArqueo(den.valor, e.target.value)}
                          className="w-20 text-center"
                          placeholder="0"
                        />
                        <span className="text-sm text-muted-foreground flex-1 text-right">
                          = S/ {((arqueoDetalle[den.valor] || 0) * den.valor).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Total arqueo */}
                <div className="p-4 bg-primary/5 rounded-xl border border-primary/20">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-foreground">Total del Arqueo</span>
                    <span className="text-2xl font-bold text-primary">
                      S/ {arqueoTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              </StepWrapper>
            )}

            {/* PASO 4: REVIEW */}
            {step === "review" && (
              <StepWrapper key="review" {...stepAnimationProps} className="space-y-4">
                {/* Resumen final */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                    <span className="text-muted-foreground">Monto Apertura</span>
                    <span className="font-medium">S/ {session.montoApertura.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                    <span className="text-muted-foreground">Ventas Totales</span>
                    <span className="font-medium text-primary">+ S/ {session.totalVentas.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                    <span className="text-muted-foreground">Ventas en Efectivo + Contra entrega</span>
                    <span className="font-medium text-green-700">+ S/ {totalEfectivo.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                    <span className="text-muted-foreground">Movimientos Entrada</span>
                    <span className="font-medium text-green-700">+ S/ {totalEntradas.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                    <span className="text-muted-foreground">Movimientos Salida</span>
                    <span className="font-medium text-red-700">- S/ {totalSalidas.toFixed(2)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
                    <span className="font-medium">Efectivo Esperado (Backend)</span>
                    <span className="font-bold text-lg">S/ {montoSistema.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-primary/5 rounded-lg border border-primary/20">
                    <span className="font-medium">Total Contado (Cierre)</span>
                    <span className="font-bold text-lg text-primary">S/ {countedAmount.toFixed(2)}</span>
                  </div>
                </div>

                {/* Diferencia destacada */}
                <div className={cn(
                  "p-4 rounded-xl border-2 text-center",
                  getDifferenceBg(diferencia)
                )}>
                  <p className="text-sm text-muted-foreground mb-1">Diferencia Final</p>
                  <p className={cn("text-4xl font-bold", getDifferenceColor(diferencia))}>
                    {diferencia >= 0 ? "+" : "-"}
                    S/ {Math.abs(diferencia).toFixed(2)}
                  </p>
                  <Badge 
                    variant="outline" 
                    className={cn("mt-2", 
                      diferencia === 0 ? "border-green-300 text-green-700" :
                      diferencia > 0 ? "border-blue-300 text-blue-700" :
                      "border-red-300 text-red-700"
                    )}
                  >
                    {diferencia === 0 ? "CUADRADO" :
                     diferencia > 0 ? "SOBRANTE" : "FALTANTE"}
                  </Badge>
                </div>

                {/* Observaciones (obligatorio si hay diferencia) */}
                {diferencia !== 0 && (
                  <div className="space-y-2">
                    <Label className="text-red-500">
                      Observación <span className="text-red-500">*</span>
                      <span className="text-xs text-muted-foreground font-normal ml-1">
                        (requerido por diferencia)
                      </span>
                    </Label>
                    <textarea
                      value={observaciones}
                      onChange={(e) => setObservaciones(e.target.value)}
                      placeholder="Explica la razón de la diferencia..."
                      className="w-full min-h-[80px] p-3 rounded-md border border-input bg-background text-sm resize-none"
                    />
                  </div>
                )}
              </StepWrapper>
            )}
          </motion.div>
        )}

        <DialogFooter className="gap-2">
          {step !== "confirm" && (
            <Button variant="outline" onClick={handleBack} disabled={isSubmitting}>
              <ChevronLeft className="h-4 w-4 mr-1" />
              Atrás
            </Button>
          )}
          
          {step === "review" ? (
            <Button
              onClick={handleSubmit}
              disabled={
                isSubmitting || 
                !isBackendStateReady ||
                (diferencia !== 0 && !observaciones.trim())
              }
              className="bg-gradient-to-r from-red-500 to-red-600 hover:opacity-90"
            >
              {isSubmitting ? (
                <SpinnerWrapper {...spinnerAnimationProps} className="mr-2">
                  <RotateCcw className="h-4 w-4" />
                </SpinnerWrapper>
              ) : (
                <Lock className="h-4 w-4 mr-2" />
              )}
              Confirmar Cierre
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              disabled={
                (step === "count" && activeTab === "rapido" && (!montoCierre || parseFloat(montoCierre) < 0)) ||
                (step === "arqueo-detail" && arqueoTotal <= 0)
              }
              className="bg-gradient-to-r from-primary to-orange-500"
            >
              Continuar
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
