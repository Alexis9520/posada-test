"use client"

import { motion } from "framer-motion"
import { Store, ShoppingBag, Bike, Clock3, ReceiptText } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { usePerformance } from "@/app/contexts/PerformanceContext"
import type { Order, OrderType } from "../types/cashier.types"

interface OrderCardProps {
  order: Order
  isSelected: boolean
  onClick: () => void
  index?: number
}

const typeConfig: Record<OrderType, { icon: React.ElementType }> = {
  MESA: { icon: Store },
  LLEVAR: { icon: ShoppingBag },
  DELIVERY: { icon: Bike },
}

export function OrderCard({ order, isSelected, onClick, index = 0 }: OrderCardProps) {
  const TypeIcon = typeConfig[order.tipo].icon
  const { isPerformanceMode } = usePerformance()

  const formatHour = (value?: string) => {
    if (!value) return "--:--"

    if (value.includes("T")) {
      const date = new Date(value)
      if (!Number.isNaN(date.getTime())) {
        return date.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false })
      }
    }

    return value.length >= 5 ? value.slice(0, 5) : value
  }

  const statusConfig: Record<Order["estado"], { label: string; cls: string }> = {
    ENTREGADO: { label: "Listo para cobrar", cls: "bg-green-500 text-white" },
    PENDIENTE: { label: "En proceso", cls: "bg-amber-100 text-amber-700" },
    PAGADO: { label: "Pagado", cls: "bg-blue-100 text-blue-700" },
    ANULADO: { label: "Anulado", cls: "bg-red-100 text-red-700" },
  }

  const estado = statusConfig[order.estado] ?? { label: order.estado, cls: "bg-muted text-foreground" }
  const orderTitle = order.tipo === "MESA"
    ? `Mesa ${order.mesaNumero || "-"}`
    : order.tipo === "DELIVERY"
      ? order.clienteNombre || "Delivery"
      : "Llevar"

  const MotionWrapper = isPerformanceMode ? "button" : motion.button
  const motionProps = isPerformanceMode
    ? {}
    : {
        layout: true,
        initial: { opacity: 0, scale: 0.9 },
        animate: { opacity: 1, scale: 1 },
        transition: { delay: index * 0.05, type: "spring", stiffness: 300 },
        whileHover: { scale: 1.01 },
        whileTap: { scale: 0.95 },
      }

  return (
    <MotionWrapper
      {...motionProps}
      onClick={onClick}
      className={cn(
        "w-full rounded-2xl border-2 p-4 sm:p-5 transition-all duration-300",
        "flex flex-col gap-3 min-h-[146px] text-left",
        isSelected
          ? "border-primary bg-primary/10 shadow-lg shadow-primary/10"
          : "border-transparent bg-card shadow-sm hover:shadow-md hover:border-border/80"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={cn(
              "w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors",
              isSelected ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
            )}
          >
            <TypeIcon className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <h3 className="font-bold text-foreground text-base leading-tight truncate">{orderTitle}</h3>
            <p className="text-xs text-muted-foreground mt-1 truncate">#{order.codigo}</p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 shrink-0">
          {isSelected && (
            <Badge className="bg-primary/20 text-primary hover:bg-primary/30 border-0 text-[10px] font-bold rounded-md px-2 h-5">
              Seleccionado
            </Badge>
          )}
          <Badge className={cn("border-0 text-[10px] font-semibold rounded-md px-2 h-5", estado.cls)}>
            {estado.label}
          </Badge>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-muted/70">
          <Clock3 className="h-3.5 w-3.5" />
          {formatHour(order.horaListo || order.horaCreacion)}
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-muted/70">
          <ReceiptText className="h-3.5 w-3.5" />
          {order.items.length} {order.items.length === 1 ? "item" : "items"}
        </span>
      </div>

      <div className="pt-1 border-t border-border/60">
        {(() => {
          const pendingTotal = order.items.reduce((sum, item) => sum + (item.subtotalPendiente ?? item.subtotal), 0)
          const hasPartialPayment = pendingTotal < order.total - 0.005
          return (
            <>
              <p className="text-[11px] text-muted-foreground">
                {hasPartialPayment ? "Saldo pendiente" : "Total por cobrar"}
              </p>
              <p className="text-lg sm:text-xl font-extrabold text-primary mt-0.5 leading-none">
                S/ {pendingTotal.toFixed(2)}
              </p>
              {hasPartialPayment && (
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Total original: S/ {order.total.toFixed(2)}
                </p>
              )}
            </>
          )
        })()}
      </div>
    </MotionWrapper>
  )
}
