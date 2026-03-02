"use client"

import { useState, useEffect, useMemo, type KeyboardEvent } from "react"
import { motion } from "framer-motion"
import { CheckCircle2, ArrowRight, Loader2, Banknote, CreditCard, Smartphone, Printer, Package, Check, Clock } from "lucide-react"
import { usePerformance } from "@/app/contexts/PerformanceContext";
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { toast } from "react-hot-toast"
import type { Order, PaymentMethod, Payment, ProcessPaymentInput } from "../types/cashier.types"

interface PaymentProcessorProps {
  order: Order | null
  onPaymentComplete: (payment: Payment) => void
  onProcessPayment: (input: ProcessPaymentInput) => Promise<Payment | null>
  onPrintSaleTicket?: (pedidoId: string, pedidoCodigo?: string) => Promise<boolean>
  onPrintOperationTicket?: (operacionPagoId: string) => Promise<boolean>
  onProcessing?: (isProcessing: boolean) => void
  onCerrarCuenta?: (pedidoId: string) => Promise<boolean>
  /** Oculta el título "Procesar Pago" cuando está embebido en un dialog */
  hideHeader?: boolean
  /** Override de clases del contenedor raíz */
  className?: string
}

type PaymentMode = "SIMPLE" | "MIXTO"
type WizardStep = "SCOPE" | "ITEMS" | "METHOD" | "SUMMARY"
type QuickMixPreset = "YAPE_EFECTIVO" | "PLIN_EFECTIVO"

interface MixedMethodRow {
  id: string
  metodoPago: PaymentMethod | ""
  monto: string
  montoRecibido: string
}

const createMixedRow = (suffix?: string): MixedMethodRow => ({
  id: `mix-${Date.now()}${suffix ? `-${suffix}` : ""}`,
  metodoPago: "",
  monto: "",
  montoRecibido: "",
})

const buildPresetMixRows = (targetTotal: number, digitalMethod: "YAPE" | "PLIN"): MixedMethodRow[] => {
  const digitalAmount = Number((targetTotal / 2).toFixed(2))
  const cashAmount = Number((targetTotal - digitalAmount).toFixed(2))

  return [
    {
      ...createMixedRow("preset-digital"),
      metodoPago: digitalMethod,
      monto: digitalAmount.toFixed(2),
    },
    {
      ...createMixedRow("preset-cash"),
      metodoPago: "EFECTIVO",
      montoRecibido: cashAmount.toFixed(2),
    },
  ]
}

const PAYMENT_METHODS = [
  { id: "EFECTIVO" as PaymentMethod, name: "Efectivo", icon: Banknote },
  { id: "YAPE" as PaymentMethod, name: "Yape", icon: Smartphone },
  { id: "PLIN" as PaymentMethod, name: "Plin", icon: Smartphone },
  { id: "PAGO_CONTRA_ENTREGA" as PaymentMethod, name: "Contra Entrega", icon: CreditCard },
]

const isTenthStep = (value: number): boolean =>
  Number.isFinite(value) && value >= 0 && Math.abs(value * 10 - Math.round(value * 10)) < 0.000001

const parseAmount = (value: string): number => {
  const parsed = Number.parseFloat(value || "0")
  return Number.isFinite(parsed) ? parsed : 0
}

const sanitizeMoneyInput = (raw: string): string => {
  const cleaned = raw.replace(/[^\d.]/g, "")
  const [integerPart, ...rest] = cleaned.split(".")
  if (rest.length === 0) return integerPart
  const decimals = rest.join("").slice(0, 2)
  return `${integerPart}.${decimals}`
}

const blockInvalidMoneyKey = (event: KeyboardEvent<HTMLInputElement>) => {
  if (["e", "E", "+", "-", ","].includes(event.key)) {
    event.preventDefault()
  }
}

export function PaymentProcessor({ order, onPaymentComplete, onProcessPayment, onPrintSaleTicket, onPrintOperationTicket, onProcessing, onCerrarCuenta, hideHeader = false, className }: PaymentProcessorProps) {
  const { isPerformanceMode } = usePerformance();
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("SIMPLE")
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>("EFECTIVO")
  const [receivedAmount, setReceivedAmount] = useState("")
  const [mixedRows, setMixedRows] = useState<MixedMethodRow[]>([createMixedRow()])
  const [isProcessing, setIsProcessing] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [paymentResult, setPaymentResult] = useState<Payment | null>(null)
  const [processedOrder, setProcessedOrder] = useState<Order | null>(null)

  // Estados para pago por items
  const [paymentScope, setPaymentScope] = useState<"COMPLETO" | "ITEMS">("COMPLETO")
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>({})
  const [wizardStep, setWizardStep] = useState<WizardStep>("SCOPE")
  
  // Estado para pago adelantar
  const [isAdelantado, setIsAdelantado] = useState(false)
  const [cuentaCerrada, setCuentaCerrada] = useState(false)

  // Resetear selección de items cuando cambia el pedido
  useEffect(() => {
    setSelectedItems({})
    setPaymentScope("COMPLETO")
    setPaymentMode("SIMPLE")
    setSelectedMethod("EFECTIVO")
    setReceivedAmount("")
    setMixedRows([createMixedRow()])
    setWizardStep("SCOPE")
    setIsAdelantado(false)
    setCuentaCerrada(false)
  }, [order?.id])

  useEffect(() => {
    onProcessing?.(isProcessing)
  }, [isProcessing, onProcessing])

  // useMemo debe ir ANTES de cualquier early return
  const selectedItemsTotal = useMemo(() => {
    if (!order) return 0
    return Object.entries(selectedItems).reduce((sum, [itemId, qty]) => {
      const item = order.items.find((i) => i.id === itemId)
      if (!item) return sum
      return sum + item.productoPrecio * qty
    }, 0)
  }, [selectedItems, order])

  // Saldo pendiente: suma de subtotalPendiente de cada item (descuenta lo ya cobrado en pagos parciales previos)
  const pendingTotal = useMemo(() => {
    if (!order) return 0
    return order.items.reduce((sum, item) => sum + (item.subtotalPendiente ?? item.subtotal), 0)
  }, [order])

  const hasSelectedItems = Object.keys(selectedItems).length > 0

  // Calcular targetTotal (monto objetivo según scope)
  const targetTotal = useMemo(() => {
    if (!order) return 0
    return paymentScope === "ITEMS" ? selectedItemsTotal : pendingTotal
  }, [order, paymentScope, selectedItemsTotal, pendingTotal])

  // Actualizar monto recibido cuando cambia el total objetivo
  useEffect(() => {
    if (order && targetTotal > 0 && selectedMethod !== "EFECTIVO") {
      setReceivedAmount(targetTotal.toFixed(2))
    }
  }, [order, selectedMethod, targetTotal])

  // Resetear monto recibido cuando cambia el scope de pago
  useEffect(() => {
    if (order && targetTotal > 0) {
      setReceivedAmount(targetTotal.toFixed(2))
    }
  }, [paymentScope, selectedItems, order, targetTotal])

  const numericReceived = parseAmount(receivedAmount)
  const isValidSimpleAmount = receivedAmount.trim().length > 0 && isTenthStep(numericReceived)
  const simpleChange = Math.max(0, numericReceived - targetTotal)

  const quickAmounts = Array.from(
    new Set([
      targetTotal,
      Math.ceil(targetTotal),
      Math.ceil(targetTotal / 5) * 5,
      Math.ceil(targetTotal / 10) * 10,
      Math.ceil(targetTotal / 20) * 20,
      Math.ceil(targetTotal / 50) * 50,
      Math.ceil(targetTotal / 100) * 100,
    ])
  )
    .filter((amount) => Number.isFinite(amount) && amount >= targetTotal)
    .sort((a, b) => a - b)
    .slice(0, 6)

  const usedMethods = mixedRows
    .map((row) => row.metodoPago)
    .filter((method): method is PaymentMethod => Boolean(method))

  const isYapeEfectivoPreset =
    mixedRows.length === 2 &&
    usedMethods.includes("YAPE") &&
    usedMethods.includes("EFECTIVO")

  const isPlinEfectivoPreset =
    mixedRows.length === 2 &&
    usedMethods.includes("PLIN") &&
    usedMethods.includes("EFECTIVO")

  const nonCashTotal = mixedRows.reduce((sum, row) => {
    if (row.metodoPago === "EFECTIVO") return sum
    return sum + parseAmount(row.monto)
  }, 0)

  const efectivoRow = mixedRows.find((row) => row.metodoPago === "EFECTIVO")
  const efectivoMonto = efectivoRow ? Math.max(0, targetTotal - nonCashTotal) : 0
  const efectivoRecibido = efectivoRow ? parseAmount(efectivoRow.montoRecibido || efectivoMonto.toFixed(2)) : 0
  const mixedTotal = nonCashTotal + efectivoMonto
  const mixedDifference = targetTotal - mixedTotal
  const mixedProgress = Math.min(100, Math.max(0, (mixedTotal / targetTotal) * 100 || 0))
  const mixedChange = efectivoRow ? Math.max(0, efectivoRecibido - efectivoMonto) : 0

  useEffect(() => {
    setMixedRows((prev) =>
      prev.map((row) => {
        if (row.metodoPago !== "EFECTIVO") return row
        if (row.montoRecibido.trim().length > 0) return row
        return { ...row, montoRecibido: efectivoMonto.toFixed(2) }
      })
    )
  }, [efectivoMonto])

  // Early return después de todos los hooks
  if (!order) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center text-muted-foreground bg-card rounded-3xl border border-border/50 shadow-sm">
        <div className="w-16 h-16 rounded-full bg-secondary/50 flex items-center justify-center mb-4">
          <CreditCard className="h-8 w-8 opacity-30" />
        </div>
        <p>Selecciona un pedido para procesar el pago</p>
      </div>
    )
  }

  const rowErrors = mixedRows.map((row) => {
    if (!row.metodoPago) return "Selecciona metodo"
    if (row.metodoPago === "EFECTIVO") {
      if (!(efectivoMonto > 0)) return "No queda saldo para efectivo"
      if (!isTenthStep(efectivoMonto)) return "Monto en efectivo fuera de 0.10"
      const recibido = parseAmount(row.montoRecibido || efectivoMonto.toFixed(2))
      if (!isTenthStep(recibido)) return "Recibido en pasos de 0.10"
      if (recibido < efectivoMonto) return "Recibido debe ser >= monto efectivo"
      return null
    }

    const monto = parseAmount(row.monto)
    if (!(monto > 0)) return "Ingresa monto"
    if (!isTenthStep(monto)) return "Solo pasos de 0.10"
    return null
  })

  const hasDuplicateMethods = new Set(usedMethods).size !== usedMethods.length
  const isMixedValid =
    mixedRows.length > 0 &&
    !hasDuplicateMethods &&
    rowErrors.every((error) => !error) &&
    Math.abs(mixedDifference) < 0.005

  const isSimpleReady = Boolean(selectedMethod) && (
    selectedMethod !== "EFECTIVO" || (isValidSimpleAmount && numericReceived >= targetTotal)
  )
  const canProceedFromMethod = paymentMode === "SIMPLE" ? isSimpleReady : isMixedValid
  const selectedItemsCount = Object.values(selectedItems).reduce((acc, qty) => acc + qty, 0)
  const remainingAfterPayment = Math.max(0, pendingTotal - targetTotal)

  const wizardSteps: { id: WizardStep; label: string }[] = paymentScope === "ITEMS"
    ? [
        { id: "SCOPE", label: "Modo" },
        { id: "ITEMS", label: "Items" },
        { id: "METHOD", label: "Pago" },
        { id: "SUMMARY", label: "Resumen" },
      ]
    : [
        { id: "SCOPE", label: "Modo" },
        { id: "METHOD", label: "Pago rapido" },
      ]

  const currentStepIndex = Math.max(
    0,
    wizardSteps.findIndex((step) => step.id === wizardStep)
  )

  const updateMixedRow = (id: string, patch: Partial<MixedMethodRow>) => {
    setMixedRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row
        const next = { ...row, ...patch }

        if (next.metodoPago === "EFECTIVO") {
          const nextMonto = patch.monto ?? row.monto
          if ((patch.montoRecibido ?? next.montoRecibido).trim().length === 0) {
            next.montoRecibido = nextMonto
          }
        } else if (patch.metodoPago && patch.metodoPago !== "EFECTIVO") {
          next.montoRecibido = ""
        }

        return next
      })
    )
  }

  const applyQuickMixPreset = (preset: QuickMixPreset) => {
    if (targetTotal <= 0) {
      toast.error("No hay monto pendiente para pago mixto")
      return
    }

    if (preset === "PLIN_EFECTIVO") {
      setMixedRows(buildPresetMixRows(targetTotal, "PLIN"))
      return
    }

    setMixedRows(buildPresetMixRows(targetTotal, "YAPE"))
  }

  // Funciones para pago por items
  const updateItemQuantity = (itemId: string, quantity: number) => {
    setSelectedItems((prev) => {
      const item = order?.items.find((i) => i.id === itemId)
      if (!item) return prev

      const maxQty = item.cantidadPendiente ?? item.cantidad
      const newQty = Math.max(0, Math.min(quantity, maxQty))

      if (newQty === 0) {
        const next = { ...prev }
        delete next[itemId]
        return next
      }
      return { ...prev, [itemId]: newQty }
    })
  }

  const toggleItem = (itemId: string) => {
    const item = order?.items.find((i) => i.id === itemId)
    if (!item) return

    const maxQty = item.cantidadPendiente ?? item.cantidad
    const currentQty = selectedItems[itemId] ?? 0

    if (currentQty > 0) {
      updateItemQuantity(itemId, 0)
    } else {
      updateItemQuantity(itemId, maxQty)
    }
  }

  // Helper para obtener el estado visual del item
  const getItemEstadoVisual = (item: Order["items"][0]) => {
    const cantidadPagada = item.cantidadPagada || 0
    const cantidadPendientePago = item.cantidadPendiente || item.cantidad
    const isEntregado = item.estadoCocina === "ENTREGADO"

    if (cantidadPendientePago <= 0) return "PAGADO_COMPLETO"
    if (cantidadPagada > 0) return "PARCIAL"
    if (isEntregado) return "ENTREGADO_SIN_PAGAR"
    return "PENDIENTE_ENTREGA"
  }

  // Configuración visual según estado
  const getItemConfig = (estado: ReturnType<typeof getItemEstadoVisual>) => {
    switch (estado) {
      case "PENDIENTE_ENTREGA":
        return {
          borderColor: "border-amber-300 dark:border-amber-800",
          bgColor: "bg-amber-50 dark:bg-amber-950/30",
          iconColor: "text-amber-600 dark:text-amber-400",
          estadoTexto: "⏳ En cocina",
          estadoBadge: "text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50 border-amber-200 dark:border-amber-800",
          descripcion: "Pendiente de entrega",
          opacity: "opacity-75",
        }
      case "ENTREGADO_SIN_PAGAR":
        return {
          borderColor: "border-emerald-300 dark:border-emerald-800",
          bgColor: "bg-emerald-50/50 dark:bg-emerald-950/20",
          iconColor: "text-emerald-600 dark:text-emerald-400",
          estadoTexto: "✓ Entregado",
          estadoBadge: "text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/50 border-emerald-200 dark:border-emerald-800",
          descripcion: "Listo para cobrar",
          opacity: "opacity-100",
        }
      case "PARCIAL":
        return {
          borderColor: "border-blue-300 dark:border-blue-800",
          bgColor: "bg-blue-50 dark:bg-blue-950/30",
          iconColor: "text-blue-600 dark:text-blue-400",
          estadoTexto: "💰 Parcial",
          estadoBadge: "text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/50 border-blue-200 dark:border-blue-800",
          descripcion: "Parcialmente pagado",
          opacity: "opacity-100",
        }
      case "PAGADO_COMPLETO":
        return {
          borderColor: "border-border",
          bgColor: "bg-muted/50 dark:bg-muted/30",
          iconColor: "text-muted-foreground",
          estadoTexto: "✓✓ Pagado",
          estadoBadge: "text-muted-foreground bg-muted border-border",
          descripcion: "Completamente pagado",
          opacity: "opacity-50",
        }
    }
  }

  const selectScope = (scope: "COMPLETO" | "ITEMS") => {
    setPaymentScope(scope)
    if (scope === "COMPLETO") {
      setPaymentMode("SIMPLE")
      setSelectedItems({})
      setWizardStep("METHOD")
      return
    }
    setPaymentMode("SIMPLE")
    setWizardStep("ITEMS")
  }

  const handleBackStep = () => {
    if (wizardStep === "SUMMARY") {
      setWizardStep("METHOD")
      return
    }
    if (wizardStep === "METHOD") {
      setWizardStep(paymentScope === "ITEMS" ? "ITEMS" : "SCOPE")
      return
    }
    if (wizardStep === "ITEMS") {
      setWizardStep("SCOPE")
    }
  }

  const handlePrimaryStepAction = async () => {
    if (wizardStep === "ITEMS") {
      if (!hasSelectedItems) {
      toast.error("Selecciona al menos un item para cobrar")
      return
    }

    if (paymentMode === "SIMPLE" && !selectedMethod) return
    if (paymentMode === "SIMPLE" && selectedMethod === "EFECTIVO" && (!isValidSimpleAmount || numericReceived < targetTotal)) return
    if (paymentMode === "MIXTO" && !isMixedValid) return

    let payload: ProcessPaymentInput

    if (paymentScope === "ITEMS") {
      // Pago parcial por items
      const items = Object.entries(selectedItems)
        .filter(([, qty]) => qty > 0)
        .map(([itemId, qty]) => ({
          pedidoDetalleId: itemId,
          cantidad: qty,
        }))

      if (paymentMode === "SIMPLE") {
        payload = {
          tipo: "PARCIAL",
          orderId: order.id,
          items,
          propina: 0,
          metodoPago: selectedMethod!,
          montoRecibido: selectedMethod === "EFECTIVO" ? numericReceived : undefined,
        }
      } else {
        payload = {
          tipo: "PARCIAL",
          orderId: order.id,
          items,
          propina: 0,
          metodosPago: mixedRows
            .filter((row) => row.metodoPago)
            .map((row) => ({
              metodoPago: row.metodoPago as PaymentMethod,
              monto: row.metodoPago === "EFECTIVO" ? efectivoMonto : parseAmount(row.monto),
              montoRecibido: row.metodoPago === "EFECTIVO"
                ? parseAmount(row.montoRecibido || efectivoMonto.toFixed(2))
                : undefined,
            })),
        }
      }
    } else {
      // Pago completo - verificar si es pago adelantar
      if (isAdelantado) {
        // Pago adelantar - no libera la mesa
        payload = paymentMode === "SIMPLE"
          ? {
              tipo: "PAGO_ADELANTADO",
              orderId: order.id,
              metodoPago: selectedMethod!,
              montoRecibido: selectedMethod === "EFECTIVO" ? numericReceived : undefined,
            }
          : {
              tipo: "PAGO_ADELANTADO_MIXTO",
              orderId: order.id,
              metodosPago: mixedRows.map((row) => ({
                metodoPago: row.metodoPago as PaymentMethod,
                monto: row.metodoPago === "EFECTIVO" ? efectivoMonto : parseAmount(row.monto),
                montoRecibido: row.metodoPago === "EFECTIVO"
                  ? parseAmount(row.montoRecibido || efectivoMonto.toFixed(2))
                  : undefined,
              })),
            }
      } else {
        // Pago completo normal
        payload = paymentMode === "SIMPLE"
          ? {
              tipo: "SIMPLE",
              orderId: order.id,
              metodoPago: selectedMethod!,
              montoRecibido: selectedMethod === "EFECTIVO" ? numericReceived : undefined,
            }
            : {
              tipo: "MIXTO",
              orderId: order.id,
              propina: 0,
              metodosPago: mixedRows.map((row) => ({
                metodoPago: row.metodoPago as PaymentMethod,
                monto: row.metodoPago === "EFECTIVO" ? efectivoMonto : parseAmount(row.monto),
                montoRecibido: row.metodoPago === "EFECTIVO"
                  ? parseAmount(row.montoRecibido || efectivoMonto.toFixed(2))
                  : undefined,
              })),
            }
      }
    }
      setWizardStep("METHOD")
      return
    }

    if (wizardStep === "METHOD") {
      if (!canProceedFromMethod) return
      if (paymentScope === "ITEMS") {
        setWizardStep("SUMMARY")
        return
      }
      await handleProcess()
      return
    }

    if (wizardStep === "SUMMARY") {
      if (!canProceedFromMethod || !hasSelectedItems) return
      await handleProcess()
    }
  }

  const handleProcess = async () => {
    // Validaciones según el modo de pago
    if (paymentScope === "ITEMS" && !hasSelectedItems) {
      toast.error("Selecciona al menos un item para cobrar")
      return
    }

    if (paymentMode === "SIMPLE" && !selectedMethod) return
    if (paymentMode === "SIMPLE" && selectedMethod === "EFECTIVO" && (!isValidSimpleAmount || numericReceived < targetTotal)) return
    if (paymentMode === "MIXTO" && !isMixedValid) return

    let payload: ProcessPaymentInput

    if (paymentScope === "ITEMS") {
      // Pago parcial por items
      const items = Object.entries(selectedItems)
        .filter(([, qty]) => qty > 0)
        .map(([itemId, qty]) => ({
          pedidoDetalleId: itemId,
          cantidad: qty,
        }))

      if (paymentMode === "SIMPLE") {
        payload = {
          tipo: "PARCIAL",
          orderId: order.id,
          items,
          propina: 0,
          metodoPago: selectedMethod!,
          montoRecibido: selectedMethod === "EFECTIVO" ? numericReceived : undefined,
        }
      } else {
        payload = {
          tipo: "PARCIAL",
          orderId: order.id,
          items,
          propina: 0,
          metodosPago: mixedRows
            .filter((row) => row.metodoPago)
            .map((row) => ({
              metodoPago: row.metodoPago as PaymentMethod,
              monto: row.metodoPago === "EFECTIVO" ? efectivoMonto : parseAmount(row.monto),
              montoRecibido: row.metodoPago === "EFECTIVO"
                ? parseAmount(row.montoRecibido || efectivoMonto.toFixed(2))
                : undefined,
            })),
        }
      }
    } else {
      // Pago completo (comportamiento original)
      payload = paymentMode === "SIMPLE"
        ? {
            tipo: "SIMPLE",
            orderId: order.id,
            metodoPago: selectedMethod!,
            montoRecibido: selectedMethod === "EFECTIVO" ? numericReceived : undefined,
          }
        : {
            tipo: "MIXTO",
            orderId: order.id,
            propina: 0,
            metodosPago: mixedRows.map((row) => ({
              metodoPago: row.metodoPago as PaymentMethod,
              monto: row.metodoPago === "EFECTIVO" ? efectivoMonto : parseAmount(row.monto),
              montoRecibido: row.metodoPago === "EFECTIVO"
                ? parseAmount(row.montoRecibido || efectivoMonto.toFixed(2))
                : undefined,
            })),
          }
    }

    setIsProcessing(true)
    const orderSnapshot = order

    const payment = await onProcessPayment(payload)
    setIsProcessing(false)

    if (!payment) return

    toast.success("Pago procesado correctamente")
    setPaymentResult(payment)
    setProcessedOrder(orderSnapshot)
    setShowSuccess(true)
  }

  const handleFinish = () => {
    if (paymentResult) onPaymentComplete(paymentResult)
    setShowSuccess(false)
    setPaymentMode("SIMPLE")
    setPaymentScope("COMPLETO")
    setSelectedMethod("EFECTIVO")
    setReceivedAmount("")
    setSelectedItems({})
    setMixedRows([createMixedRow()])
    setWizardStep("SCOPE")
    setPaymentResult(null)
    setProcessedOrder(null)
  }

  const handlePrintTicket = async () => {
    const ticketOrder = processedOrder ?? order
    if (!ticketOrder || !paymentResult) return

    if (paymentScope === "ITEMS") {
      if (paymentResult.operacionPagoId && onPrintOperationTicket) {
        await onPrintOperationTicket(paymentResult.operacionPagoId)
        return
      }

      toast.error("No se encontró comprobante parcial para este pago")
      return
    }

    await onPrintSaleTicket?.(ticketOrder.id, ticketOrder.codigo)
  }

  const ContainerWrapper = isPerformanceMode ? "div" : motion.div;
  const IconWrapper = isPerformanceMode ? "div" : motion.div;

  if (showSuccess && paymentResult) {
    const ticketOrder = processedOrder ?? order

    return (
      <div className="h-full bg-card rounded-3xl border border-border/50 shadow-sm p-8 flex flex-col items-center justify-center text-center">
        <IconWrapper
          {...(!isPerformanceMode && { initial: { scale: 0, rotate: -180 } })}
          {...(!isPerformanceMode && { animate: { scale: 1, rotate: 0 } })}
          className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mb-6"
        >
          <CheckCircle2 className="h-12 w-12 text-green-600 dark:text-green-400" />
        </IconWrapper>

        <h2 className="text-2xl font-bold text-foreground mb-2">
          {isAdelantado ? "Pago Adelantado Registrado" : "Pago Exitoso"}
        </h2>
        <p className="text-muted-foreground mb-8">
          {isAdelantado 
            ? "El cliente pagó por adelantado. La mesa sigue ocupada." 
            : "Pago registrado correctamente"}
        </p>

        <ContainerWrapper
          {...(!isPerformanceMode && { initial: { opacity: 0, y: 10 } })}
          {...(!isPerformanceMode && { animate: { opacity: 1, y: 0 } })}
          className="mb-8 p-4 rounded-xl bg-secondary/50 border border-border w-full max-w-xs"
        >
          <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Monto Cobrado</p>
          <p className="text-3xl font-black text-foreground">S/ {(paymentResult.montoRecibido ?? paymentResult.monto).toFixed(2)}</p>
          {paymentResult.vuelto && paymentResult.vuelto > 0 && (
            <p className="text-sm text-green-600 dark:text-green-400 font-medium mt-1">Vuelto: S/ {paymentResult.vuelto.toFixed(2)}</p>
          )}
          {paymentResult.esPagoMixto && <p className="text-xs text-muted-foreground mt-2">Pago mixto registrado</p>}
        </ContainerWrapper>

        <Button onClick={handleFinish} className="w-full h-14 text-lg bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl">
          {isAdelantado && !cuentaCerrada ? "Seguir en Mesa" : "Continuar"}
        </Button>
        
        {isAdelantado && !cuentaCerrada && onCerrarCuenta && (
          <Button
            variant="outline"
            onClick={async () => {
              if (!order) return
              const success = await onCerrarCuenta(order.id)
              if (success) {
                setCuentaCerrada(true)
              }
            }}
            className="w-full h-12 mt-4 rounded-xl border-2 border-amber-300 hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/50 font-semibold text-amber-700 dark:text-amber-300"
          >
            <Clock className="h-4 w-4 mr-2" />
            Cerrar Cuenta (Liberar Mesa)
          </Button>
        )}
        
        {cuentaCerrada && (
          <p className="text-sm text-green-600 dark:text-green-400 mt-2 text-center">
            ✓ Cuenta cerrada - Mesa liberada
          </p>
        )}
        
        <Button
          variant="outline"
          onClick={() => { void handlePrintTicket() }}
          disabled={!ticketOrder}
          className="w-full h-12 mt-4 rounded-xl border-2 border-primary/30 hover:border-primary hover:bg-primary/5 font-semibold"
        >
          <Printer className="h-4 w-4 mr-2" />
          Imprimir Ticket 80mm
        </Button>
      </div>
    )
  }

  return (
    <div className={cn("h-full flex flex-col bg-card rounded-3xl border border-border/50 shadow-sm overflow-hidden", className)}>
      {!hideHeader && (
        <div className="p-4 pb-3 border-b border-border/30">
          <h2 className="text-lg font-bold text-foreground">Procesar Pago</h2>
        </div>
      )}
      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin px-4 sm:px-6">
        <div className="space-y-4 py-4">
          <div className="rounded-2xl border border-border/60 bg-secondary/20 p-3">
            <p className="text-[11px] font-semibold text-muted-foreground mb-2">
              Paso {currentStepIndex + 1} de {wizardSteps.length}
            </p>
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-thin">
              {wizardSteps.map((step, index) => {
                const isActive = index === currentStepIndex
                const isDone = index < currentStepIndex
                return (
                  <div
                    key={step.id}
                    className={cn(
                      "shrink-0 px-3 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider border transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground border-primary"
                        : isDone
                          ? "bg-primary/10 text-primary border-primary/30"
                          : "bg-card text-muted-foreground border-border"
                    )}
                  >
                    {index + 1}. {step.label}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-4 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">
              {paymentScope === "ITEMS" && hasSelectedItems ? "Total Seleccionado" : "Total a Cobrar"}
            </p>
            <p className="text-4xl font-black text-primary">S/ {targetTotal.toFixed(2)}</p>
            {paymentScope === "ITEMS" && (
              <p className="text-xs text-muted-foreground mt-1">
                {hasSelectedItems ? `${selectedItemsCount} items seleccionados` : "Selecciona items para cobrar"}
              </p>
            )}
          </div>

          {wizardStep === "SCOPE" && (
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Elige modo de cobro</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAdelantado(false)
                    selectScope("COMPLETO")
                  }}
                  className="rounded-2xl border-2 border-primary/30 bg-card p-4 text-left hover:border-primary hover:bg-primary/5 transition-colors"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                      <Banknote className="h-5 w-5" />
                    </div>
                    <p className="font-bold text-foreground">Cobrar todo (rapido)</p>
                  </div>
                  <p className="text-sm text-muted-foreground">Paga y libera la mesa inmediatamente.</p>
                </button>

                <button
                  type="button"
                  onClick={() => selectScope("ITEMS")}
                  className="rounded-2xl border-2 border-border bg-card p-4 text-left hover:border-primary hover:bg-primary/5 transition-colors"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-secondary text-foreground flex items-center justify-center">
                      <Package className="h-5 w-5" />
                    </div>
                    <p className="font-bold text-foreground">Cobrar por items (guiado)</p>
                  </div>
                  <p className="text-sm text-muted-foreground">Selecciona productos, metodo y confirma con resumen.</p>
                </button>

                {order.tipo === "MESA" && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsAdelantado(true)
                      setPaymentScope("COMPLETO")
                      setWizardStep("METHOD")
                    }}
                    className="rounded-2xl border-2 border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-4 text-left hover:border-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors sm:col-span-2"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                        <Clock className="h-5 w-5" />
                      </div>
                      <p className="font-bold text-amber-700 dark:text-amber-300">Pago Adelantado</p>
                    </div>
                    <p className="text-sm text-amber-600 dark:text-amber-400">El cliente paga por adelantado pero la mesa sigue ocupada.</p>
                  </button>
                )}
              </div>
            </div>
          )}

          {wizardStep === "ITEMS" && (
            <div className="space-y-3">
              {(() => {
                const entregables = order.items.filter((item) => {
                  const estado = getItemEstadoVisual(item)
                  return estado !== "PAGADO_COMPLETO" && estado !== "PENDIENTE_ENTREGA"
                })
                const todosSeleccionados =
                  entregables.length > 0 && entregables.every((item) => (selectedItems[item.id] || 0) > 0)
                const algunosSeleccionados = entregables.some((item) => (selectedItems[item.id] || 0) > 0)

                const toggleTodos = () => {
                  if (todosSeleccionados) {
                    const nuevos = { ...selectedItems }
                    entregables.forEach((item) => delete nuevos[item.id])
                    setSelectedItems(nuevos)
                  } else {
                    const nuevos = { ...selectedItems }
                    entregables.forEach((item) => {
                      nuevos[item.id] = item.cantidadPendiente ?? item.cantidad
                    })
                    setSelectedItems(nuevos)
                  }
                }

                return (
                  <button
                    type="button"
                    onClick={toggleTodos}
                    className={cn(
                      "w-full flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all",
                      todosSeleccionados
                        ? "border-primary bg-primary/10 text-primary"
                        : algunosSeleccionados
                          ? "border-primary/50 bg-primary/5 text-primary/70"
                          : "border-border bg-secondary/30 text-muted-foreground hover:border-primary/50"
                    )}
                  >
                    <div
                      className={cn(
                        "w-5 h-5 rounded border-2 flex items-center justify-center transition-colors",
                        todosSeleccionados
                          ? "bg-primary border-primary"
                          : algunosSeleccionados
                            ? "bg-primary/50 border-primary/50"
                            : "border-muted-foreground"
                      )}
                    >
                      {(todosSeleccionados || algunosSeleccionados) && <Check className="w-3.5 h-3.5 text-white" />}
                    </div>
                    <span className="font-semibold text-sm">
                      {todosSeleccionados ? "Deseleccionar todos" : `Seleccionar todos los entregados (${entregables.length})`}
                    </span>
                  </button>
                )
              })()}

              <div className="space-y-2 max-h-72 overflow-y-auto">
                {order.items.map((item) => {
                  const selectedQty = selectedItems[item.id] ?? 0
                  const maxQty = item.cantidadPendiente ?? item.cantidad
                  const isSelected = selectedQty > 0
                  const estadoVisual = getItemEstadoVisual(item)
                  const config = getItemConfig(estadoVisual)
                  const isDisabled = maxQty <= 0 || estadoVisual === "PAGADO_COMPLETO" || estadoVisual === "PENDIENTE_ENTREGA"

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "rounded-xl border-2 p-3 transition-all",
                        isDisabled
                          ? cn(config.borderColor, config.bgColor, config.opacity)
                          : isSelected
                            ? "border-primary bg-primary/5"
                            : "border-border bg-card hover:border-primary/50"
                      )}
                    >
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-3">
                          {!isDisabled && (
                            <button
                              type="button"
                              onClick={() => toggleItem(item.id)}
                              className={cn(
                                "w-7 h-7 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors",
                                isSelected ? "bg-primary border-primary" : "border-border hover:border-primary/50"
                              )}
                            >
                              {isSelected && <Check className="w-4 h-4 text-white" />}
                            </button>
                          )}
                          {isDisabled && (
                            <div className="w-7 h-7 rounded-lg border-2 border-muted bg-muted/50 flex items-center justify-center shrink-0">
                              {estadoVisual === "PAGADO_COMPLETO" && <Check className="w-4 h-4 text-muted-foreground" />}
                            </div>
                          )}

                          <div
                            className={cn(
                              "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
                              estadoVisual === "PAGADO_COMPLETO"
                                ? "bg-muted"
                                : estadoVisual === "PARCIAL"
                                  ? "bg-blue-500"
                                  : estadoVisual === "ENTREGADO_SIN_PAGAR"
                                    ? "bg-emerald-500"
                                    : "bg-amber-100"
                            )}
                          >
                            {estadoVisual === "PAGADO_COMPLETO" ? (
                              <Check className="w-5 h-5 text-muted-foreground" />
                            ) : estadoVisual === "PARCIAL" ? (
                              <span className="text-sm font-bold text-white">
                                {Math.round(((item.cantidadPagada || 0) / item.cantidad) * 100)}%
                              </span>
                            ) : estadoVisual === "ENTREGADO_SIN_PAGAR" ? (
                              <Check className="w-5 h-5 text-white" />
                            ) : (
                              <Clock className="w-5 h-5 text-amber-600" />
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between gap-2">
                              <p className={cn("font-semibold text-sm", estadoVisual === "PAGADO_COMPLETO" && "line-through text-muted-foreground")}>
                                {item.productoNombre}
                              </p>
                              <span className={cn("font-bold text-sm shrink-0", estadoVisual === "PAGADO_COMPLETO" ? "text-muted-foreground" : "text-foreground")}>
                                S/ {item.subtotal.toFixed(2)}
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-1 mt-1">
                              <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded border", config.estadoBadge)}>
                                {config.estadoTexto}
                              </span>
                              {estadoVisual === "PARCIAL" && (
                                <span className="text-[10px] text-blue-600 dark:text-blue-400">
                                  {item.cantidadPagada} pag / {maxQty} pend
                                </span>
                              )}
                            </div>

                            {estadoVisual === "PARCIAL" && (
                              <div className="mt-2">
                                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                                  <div className="h-full bg-blue-500 rounded-full" style={{ width: `${((item.cantidadPagada || 0) / item.cantidad) * 100}%` }} />
                                </div>
                              </div>
                            )}

                            {item.notas && <p className="text-[10px] text-muted-foreground mt-1 italic">&quot;{item.notas}&quot;</p>}
                          </div>
                        </div>

                        {!isDisabled && isSelected && (
                          <div className="flex items-center justify-end">
                            <div className="flex items-center gap-2 bg-secondary/50 rounded-xl p-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  updateItemQuantity(item.id, selectedQty - 1)
                                }}
                                className="w-11 h-11 rounded-lg bg-card hover:bg-muted shadow-sm flex items-center justify-center text-foreground text-xl font-bold"
                              >
                                -
                              </button>
                              <span className="w-10 text-center text-lg font-black">{selectedQty}</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  updateItemQuantity(item.id, selectedQty + 1)
                                }}
                                disabled={selectedQty >= maxQty}
                                className="w-11 h-11 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm flex items-center justify-center text-xl font-bold disabled:opacity-50"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {wizardStep === "METHOD" && (
            <>
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Metodo de pago</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMode("SIMPLE")}
                    className={cn(
                      "h-12 rounded-xl text-sm font-bold transition-all",
                      paymentMode === "SIMPLE" ? "bg-primary text-primary-foreground" : "bg-secondary/40 text-muted-foreground hover:bg-secondary"
                    )}
                  >
                    Unico
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (paymentMode !== "MIXTO") {
                        applyQuickMixPreset("YAPE_EFECTIVO")
                      }
                      setPaymentMode("MIXTO")
                    }}
                    className={cn(
                      "h-12 rounded-xl text-sm font-bold transition-all",
                      paymentMode === "MIXTO" ? "bg-primary text-primary-foreground" : "bg-secondary/40 text-muted-foreground hover:bg-secondary"
                    )}
                  >
                    Mixto
                  </button>
                </div>
              </div>

              {paymentMode === "SIMPLE" ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {PAYMENT_METHODS.map((method) => {
                      const Icon = method.icon
                      const isSelected = selectedMethod === method.id
                      return (
                        <button
                          key={method.id}
                          onClick={() => setSelectedMethod(method.id)}
                          className={cn(
                            "flex flex-col items-center justify-center gap-2 p-4 rounded-2xl transition-all duration-200 border-2",
                            isSelected
                              ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20"
                              : "bg-card text-muted-foreground border-transparent hover:bg-secondary/50"
                          )}
                        >
                          <Icon className={cn("h-6 w-6", isSelected ? "text-white" : "text-foreground")} />
                          <span className="text-xs font-bold">{method.name}</span>
                        </button>
                      )
                    })}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-bold text-muted-foreground uppercase tracking-widest pl-1">Monto Recibido</Label>
                    <div className="relative group">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xl group-focus-within:text-primary transition-colors">
                        S/
                      </span>
                      <Input
                        type="text"
                        inputMode="decimal"
                        pattern="^\\d+(\\.\\d{0,2})?$"
                        value={receivedAmount}
                        onKeyDown={blockInvalidMoneyKey}
                        onChange={(e) => setReceivedAmount(sanitizeMoneyInput(e.target.value))}
                        onBlur={() => {
                          if (selectedMethod === "EFECTIVO" && isValidSimpleAmount) {
                            setReceivedAmount(numericReceived.toFixed(2))
                          }
                        }}
                        className="pl-12 h-16 text-3xl font-black rounded-2xl border-2 border-border/50 focus:border-primary/50 focus:ring-4 focus:ring-primary/10 bg-background transition-all"
                        placeholder="0.00"
                      />
                    </div>
                    {selectedMethod === "EFECTIVO" && receivedAmount && !isValidSimpleAmount && (
                      <p className="text-xs text-destructive font-medium pl-1">Usa montos en pasos de 0.10 (ej: 15.10, 15.20, 16.00).</p>
                    )}

                    {selectedMethod === "EFECTIVO" && (
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        {quickAmounts.map((amount) => {
                          const formattedAmount = amount.toFixed(2)
                          return (
                            <Button
                              key={formattedAmount}
                              type="button"
                              variant="outline"
                              className="h-9 rounded-xl text-xs font-semibold border-border/70"
                              onClick={() => setReceivedAmount(formattedAmount)}
                            >
                              S/ {formattedAmount}
                            </Button>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  <div className="bg-secondary/30 rounded-2xl border-2 border-dashed border-secondary p-4 flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">Vuelto:</span>
                    <span className={cn("text-2xl font-bold font-mono", simpleChange > 0 ? "text-green-600 dark:text-green-400" : "text-muted-foreground")}>
                      S/ {simpleChange.toFixed(2)}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl border border-border/60 p-4 bg-secondary/20 space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-muted-foreground">
                      <span>Progreso de asignacion</span>
                      <span>{mixedProgress.toFixed(0)}%</span>
                    </div>
                    <div className="h-3 rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn("h-full transition-all", Math.abs(mixedDifference) < 0.005 ? "bg-green-500" : "bg-primary")}
                        style={{ width: `${mixedProgress}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="rounded-xl bg-card p-2 border border-border/60">
                        <p className="text-muted-foreground">Total</p>
                        <p className="font-bold">S/ {targetTotal.toFixed(2)}</p>
                      </div>
                      <div className="rounded-xl bg-card p-2 border border-border/60">
                        <p className="text-muted-foreground">Asignado</p>
                        <p className="font-bold">S/ {mixedTotal.toFixed(2)}</p>
                      </div>
                      <div className="rounded-xl bg-card p-2 border border-border/60">
                        <p className="text-muted-foreground">Diferencia</p>
                        <p className={cn("font-bold", Math.abs(mixedDifference) < 0.005 ? "text-green-600" : "text-destructive")}>
                          S/ {mixedDifference.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Combinaciones rapidas</p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Button
                        type="button"
                        variant={isYapeEfectivoPreset ? "default" : "outline"}
                        className="h-11 rounded-xl"
                        onClick={() => applyQuickMixPreset("YAPE_EFECTIVO")}
                      >
                        Yape + Efectivo (50/50)
                      </Button>
                      <Button
                        type="button"
                        variant={isPlinEfectivoPreset ? "default" : "outline"}
                        className="h-11 rounded-xl"
                        onClick={() => applyQuickMixPreset("PLIN_EFECTIVO")}
                      >
                        Plin + Efectivo (50/50)
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {mixedRows.map((row, index) => (
                      <div key={row.id} className="rounded-2xl border border-border/60 bg-card p-4 space-y-3">
                        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Linea {index + 1}</p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="h-11 rounded-xl border border-border bg-secondary/20 px-3 flex items-center text-sm font-semibold">
                            {PAYMENT_METHODS.find((method) => method.id === row.metodoPago)?.name || "Metodo"}
                          </div>

                          {row.metodoPago === "EFECTIVO" ? (
                            <Input
                              type="text"
                              inputMode="decimal"
                              pattern="^\\d+(\\.\\d{0,2})?$"
                              placeholder="Recibido"
                              value={row.montoRecibido}
                              onKeyDown={blockInvalidMoneyKey}
                              onChange={(e) => updateMixedRow(row.id, { montoRecibido: sanitizeMoneyInput(e.target.value) })}
                              onBlur={() => {
                                const cleaned = row.montoRecibido.trim()
                                if (cleaned.length === 0) {
                                  updateMixedRow(row.id, { montoRecibido: efectivoMonto.toFixed(2) })
                                  return
                                }
                                const recibido = parseAmount(row.montoRecibido)
                                if (recibido > 0 && isTenthStep(recibido)) {
                                  updateMixedRow(row.id, { montoRecibido: recibido.toFixed(2) })
                                }
                              }}
                            />
                          ) : (
                            <Input
                              type="text"
                              inputMode="decimal"
                              pattern="^\\d+(\\.\\d{0,2})?$"
                              placeholder="Monto"
                              value={row.monto}
                              onKeyDown={blockInvalidMoneyKey}
                              onChange={(e) => updateMixedRow(row.id, { monto: sanitizeMoneyInput(e.target.value) })}
                              onBlur={() => {
                                const amount = parseAmount(row.monto)
                                if (amount > 0 && isTenthStep(amount)) {
                                  updateMixedRow(row.id, { monto: amount.toFixed(2) })
                                }
                              }}
                            />
                          )}
                        </div>

                        {rowErrors[index] && <p className="text-xs text-destructive font-medium">{rowErrors[index]}</p>}
                      </div>
                    ))}

                    {hasDuplicateMethods && <p className="text-xs text-destructive font-medium">No se permite repetir metodos de pago.</p>}
                  </div>

                  <div className="rounded-2xl border border-border/60 bg-secondary/20 p-3 text-sm flex items-center justify-between">
                    <span className="text-muted-foreground">Vuelto estimado (efectivo):</span>
                    <span className="font-bold text-green-600">S/ {mixedChange.toFixed(2)}</span>
                  </div>
                </>
              )}
            </>
          )}

          {wizardStep === "SUMMARY" && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-border/60 bg-card p-4">
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">Resumen de cobro</p>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Modo</span>
                    <span className="font-semibold">{paymentScope === "ITEMS" ? "Por items" : "Todo"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Items a cobrar</span>
                    <span className="font-semibold">{selectedItemsCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Metodo</span>
                    <span className="font-semibold">{paymentMode === "SIMPLE" ? "Unico" : "Mixto"}</span>
                  </div>
                  <div className="flex items-center justify-between text-base pt-2 border-t border-dashed border-border/60">
                    <span className="font-semibold text-foreground">Total a cobrar</span>
                    <span className="font-black text-primary">S/ {targetTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Saldo pendiente luego</span>
                    <span className={cn("font-semibold", remainingAfterPayment > 0 ? "text-amber-600" : "text-green-600")}>S/ {remainingAfterPayment.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {paymentMode === "SIMPLE" ? (
                <div className="rounded-2xl border border-border/60 bg-secondary/20 p-4 text-sm space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Metodo seleccionado</span>
                    <span className="font-semibold">
                      {PAYMENT_METHODS.find((method) => method.id === selectedMethod)?.name || "-"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Monto recibido</span>
                    <span className="font-semibold">S/ {numericReceived.toFixed(2)}</span>
                  </div>
                  {selectedMethod === "EFECTIVO" && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Vuelto</span>
                      <span className="font-semibold text-green-600">S/ {simpleChange.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-border/60 bg-secondary/20 p-4 text-sm space-y-2">
                  {mixedRows
                    .filter((row) => row.metodoPago)
                    .map((row) => (
                      <div key={row.id} className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                          {PAYMENT_METHODS.find((method) => method.id === row.metodoPago)?.name || row.metodoPago}
                        </span>
                        <span className="font-semibold">
                          S/ {(row.metodoPago === "EFECTIVO" ? efectivoMonto : parseAmount(row.monto)).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  <div className="flex items-center justify-between pt-2 border-t border-dashed border-border/60">
                    <span className="font-semibold text-foreground">Total asignado</span>
                    <span className="font-semibold">S/ {mixedTotal.toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 px-4 sm:px-6 py-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] border-t border-border/30 bg-card/95 backdrop-blur-sm">
        {wizardStep === "SCOPE" ? (
          <p className="text-center text-sm text-muted-foreground">Selecciona un modo para continuar</p>
        ) : (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleBackStep}
              disabled={isProcessing}
              className="h-12 min-w-24 rounded-xl"
            >
              Atras
            </Button>
            <Button
              onClick={handlePrimaryStepAction}
              disabled={
                isProcessing ||
                (wizardStep === "ITEMS" && !hasSelectedItems) ||
                ((wizardStep === "METHOD" || wizardStep === "SUMMARY") && !canProceedFromMethod) ||
                (wizardStep === "SUMMARY" && paymentScope === "ITEMS" && !hasSelectedItems)
              }
              className="flex-1 h-12 rounded-xl text-sm sm:text-base font-bold bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {isProcessing ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : wizardStep === "ITEMS" ? (
                <span className="flex items-center gap-2">
                  Continuar a pago <ArrowRight className="h-4 w-4" />
                </span>
              ) : wizardStep === "METHOD" && paymentScope === "ITEMS" ? (
                <span className="flex items-center gap-2">
                  Ir al resumen <ArrowRight className="h-4 w-4" />
                </span>
              ) : wizardStep === "SUMMARY" ? (
                <span className="flex items-center gap-2">
                  Confirmar S/ {targetTotal.toFixed(2)} <ArrowRight className="h-4 w-4" />
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Cobrar S/ {targetTotal.toFixed(2)} <ArrowRight className="h-4 w-4" />
                </span>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
