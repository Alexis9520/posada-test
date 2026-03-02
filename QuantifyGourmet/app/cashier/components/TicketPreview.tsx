"use client"

import { motion } from "framer-motion"
import { Printer, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Order } from "../types/cashier.types"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { usePerformance } from "@/app/contexts/PerformanceContext"

interface TicketPreviewProps {
  order: Order
  onPrint?: () => void
}

export function TicketPreview({ order, onPrint }: TicketPreviewProps) {
  const { isPerformanceMode } = usePerformance()

  // Wrapper condicional para motion.div
  const MotionWrapper = ({ 
    children, 
    className, 
    ...props 
  }: { 
    children: React.ReactNode
    className?: string
    [key: string]: unknown
  }) => {
    if (isPerformanceMode) {
      return <div className={className}>{children}</div>
    }
    return <motion.div className={className} {...props}>{children}</motion.div>
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header del ticket */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-primary/10 rounded-lg">
            <FileText className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h3 className="font-bold text-foreground">Pre-cuenta</h3>
            <p className="text-xs text-muted-foreground">{order.codigo}</p>
          </div>
        </div>
        {onPrint && (
          <Button variant="outline" size="sm" onClick={onPrint} className="gap-1.5">
            <Printer className="h-3.5 w-3.5" />
            Imprimir
          </Button>
        )}
      </div>

      {/* Ticket Visual */}
      <MotionWrapper
        {...(!isPerformanceMode && {
          initial: { opacity: 0, scale: 0.95 },
          animate: { opacity: 1, scale: 1 },
          transition: { type: "spring", stiffness: 300 }
        })}
        className="flex-1 overflow-auto"
      >
        <div
          className="bg-white rounded-lg shadow-inner p-5 font-mono text-xs text-foreground mx-auto max-w-[320px]"
          style={{
            backgroundImage: "radial-gradient(circle at 50% 50%, rgba(0,0,0,0.02) 0%, transparent 50%)"
          }}
        >
          {/* Header */}
          <div className="text-center border-b-2 border-dashed border-border pb-3 mb-3">
            <MotionWrapper
              className="font-bold text-sm tracking-wide"
              {...(!isPerformanceMode && {
                initial: { y: -10 },
                animate: { y: 0 }
              })}
            >
              QUANTIFY GOURMET
            </MotionWrapper>
            <p className="text-muted-foreground text-[10px]">Pollería El Sabor</p>
            <p className="text-muted-foreground text-[10px]">RUC: 20123456789</p>
            <div className="my-2 border-t border-dashed border-border" />
            <p className="font-bold text-primary">PRE-CUENTA</p>
            <p className="text-muted-foreground text-[10px]">
              {format(new Date(), "dd/MM/yyyy HH:mm", { locale: es })}
            </p>
          </div>

          {/* Info */}
          <div className="mb-3 text-muted-foreground text-[10px] space-y-0.5">
            <div className="flex justify-between">
              <span>Pedido:</span>
              <span className="font-medium text-foreground">{order.codigo}</span>
            </div>
            {order.mesaNumero && (
              <div className="flex justify-between">
                <span>Mesa:</span>
                <span className="font-medium text-foreground">{order.mesaNumero}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Mesero:</span>
              <span className="font-medium text-foreground">{order.mozoNombre}</span>
            </div>
            <div className="flex justify-between">
              <span>Tipo:</span>
              <span className="font-medium text-foreground">
                {order.tipo === "MESA" ? "Consumo en Mesa" :
                  order.tipo === "LLEVAR" ? "Para Llevar" : "Delivery"}
              </span>
            </div>
            {order.clienteNombre && (
              <div className="flex justify-between">
                <span>Cliente:</span>
                <span className="font-medium text-foreground truncate max-w-[120px]">
                  {order.clienteNombre}
                </span>
              </div>
            )}
          </div>

          {/* Items */}
          <div className="border-t-2 border-dashed border-border pt-2 mb-2">
            <div className="flex justify-between font-bold text-[10px] mb-1 text-muted-foreground">
              <span className="w-8">CANT</span>
              <span className="flex-1">DESCRIPCIÓN</span>
              <span className="w-12 text-right">TOTAL</span>
            </div>

            <div className="space-y-1">
              {order.items.map((item, idx) => (
                <MotionWrapper
                  key={item.id}
                  {...(!isPerformanceMode && {
                    initial: { opacity: 0, x: -10 },
                    animate: { opacity: 1, x: 0 },
                    transition: { delay: idx * 0.05 }
                  })}
                  className="flex justify-between text-[10px] py-0.5"
                >
                  <span className="w-8">{item.cantidad}</span>
                  <span className="flex-1 truncate pr-2">{item.productoNombre}</span>
                  <span className="w-12 text-right font-medium">
                    S/{item.subtotal.toFixed(2)}
                  </span>
                </MotionWrapper>
              ))}
            </div>
          </div>

          {/* Totales */}
          <div className="border-t-2 border-dashed border-border pt-2 mt-2">

            <MotionWrapper
              className="flex justify-between font-bold text-sm text-foreground mt-1 pt-1 border-t border-border"
              {...(!isPerformanceMode && { whileHover: { scale: 1.02 } })}
            >
              <span>TOTAL:</span>
              <span className="text-primary">S/{order.total.toFixed(2)}</span>
            </MotionWrapper>
          </div>

          {/* Footer */}
          <div className="text-center mt-4 pt-2 border-t-2 border-dashed border-border text-[10px] text-muted-foreground">
            <p>¡Gracias por su preferencia!</p>
            <p className="text-[9px] mt-1">Este documento no es un comprobante de pago</p>
            {order.notas && (
              <div className="mt-2 p-1.5 bg-amber-50 rounded text-[9px] text-amber-800">
                <span className="font-medium">Nota:</span> {order.notas}
              </div>
            )}
          </div>
        </div>
      </MotionWrapper>
    </div>
  )
}
