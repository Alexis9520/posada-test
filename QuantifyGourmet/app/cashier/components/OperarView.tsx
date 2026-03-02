"use client"

import { useState, useEffect, useMemo } from "react"
import { motion } from "framer-motion"
import { ShoppingBag, Search, ReceiptText, X } from "lucide-react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { usePerformance } from "@/app/contexts/PerformanceContext"

import type {
  Order,
  OrderType,
  Payment,
  ProcessPaymentInput,
} from "../types/cashier.types"

// Components
import { OrderCard } from "./OrderCard"
import { OrderDetailView } from "./OrderDetailView"
import { PaymentProcessor } from "./PaymentProcessor"

interface OperarViewProps {
  orders: Order[]
  selectedOrderId: string | null
  onSelectOrder: (id: string | null) => void
  onCancelOrder: (orderId: string, reason: string) => Promise<boolean>
  onEditOrder: (
    orderId: string,
    data: {
      clienteNombre?: string
      clienteTelefono?: string
      clienteDireccion?: string
      notas?: string
    }
  ) => Promise<boolean>
  onPaymentComplete: (payment: Payment) => void
  onProcessPayment: (input: ProcessPaymentInput) => Promise<Payment | null>
  onPrintSaleTicket: (pedidoId: string, pedidoCodigo?: string) => Promise<boolean>
  onPrintOperationTicket: (operacionPagoId: string) => Promise<boolean>
  onCerrarCuenta: (pedidoId: string) => Promise<boolean>
}

const FILTERS: { id: OrderType; label: string }[] = [
  { id: "MESA", label: "Mesas" },
  { id: "DELIVERY", label: "Delivery" },
  { id: "LLEVAR", label: "Llevar" },
]

type DialogTab = "PAYMENT" | "DETAIL"

export function OperarView({
  orders,
  selectedOrderId,
  onSelectOrder,
  onCancelOrder,
  onEditOrder,
  onPaymentComplete,
  onProcessPayment,
  onPrintSaleTicket,
  onPrintOperationTicket,
  onCerrarCuenta,
}: OperarViewProps) {
  const [filter, setFilter] = useState<OrderType>("MESA")
  const [searchQuery, setSearchQuery] = useState("")
  const [lastSelectedOrder, setLastSelectedOrder] = useState<Order | null>(null)
  const [isPaymentOpen, setIsPaymentOpen] = useState(false)
  const [dialogTab, setDialogTab] = useState<DialogTab>("PAYMENT")

  const { isPerformanceMode } = usePerformance()

  // Actualizar lastSelectedOrder cuando cambia selectedOrderId
  const selectedOrder = orders.find((o) => o.id === selectedOrderId) || null

  const filteredOrders = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase()
    return orders.filter((o) => {
      const matchesFilter = o.tipo === filter
      const matchesSearch =
        normalizedSearch.length === 0 ||
        (o.mesaNumero?.toLowerCase().includes(normalizedSearch) ?? false) ||
        (o.clienteNombre?.toLowerCase().includes(normalizedSearch) ?? false) ||
        o.id.toLowerCase().includes(normalizedSearch) ||
        o.codigo.toLowerCase().includes(normalizedSearch)

      return matchesFilter && matchesSearch
    })
  }, [orders, filter, searchQuery])

  useEffect(() => {
    if (selectedOrder) setLastSelectedOrder(selectedOrder)
  }, [selectedOrder])

  // Usar el pedido seleccionado actual, o el último si el actual ya no existe
  const orderForPayment = selectedOrder || lastSelectedOrder

  const openPaymentDialog = (orderId: string) => {
    onSelectOrder(orderId)
    setDialogTab("PAYMENT")
    setIsPaymentOpen(true)
  }

  const closePaymentDialog = () => {
    setIsPaymentOpen(false)
    onSelectOrder(null)
  }

  const handleCancelOrder = async (reason: string) => {
    if (!selectedOrderId) return false
    const ok = await onCancelOrder(selectedOrderId, reason)
    if (ok) closePaymentDialog()
    return ok
  }

  const handleEditOrder = async (data: {
    clienteNombre?: string
    clienteTelefono?: string
    clienteDireccion?: string
    notas?: string
  }) => {
    if (!selectedOrderId) return false
    return onEditOrder(selectedOrderId, data)
  }

  const handlePaymentComplete = (payment: Payment) => {
    closePaymentDialog()
    onPaymentComplete(payment)
  }

  const orderTitle = orderForPayment
    ? orderForPayment.tipo === "MESA"
      ? `Mesa ${orderForPayment.mesaNumero || "-"}`
      : orderForPayment.tipo === "DELIVERY"
        ? orderForPayment.clienteNombre || "Delivery"
        : "Para Llevar"
    : ""

  const pendingTotal = orderForPayment
    ? orderForPayment.items.reduce((s, i) => s + (i.subtotalPendiente ?? i.subtotal), 0)
    : 0

  const ContainerWrapper = isPerformanceMode ? "div" : motion.div

  const ordersListContent = (
    <>
      <div className="flex gap-2 overflow-x-auto scrollbar-thin pb-1 mb-3">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              "shrink-0 px-4 h-9 text-sm font-semibold rounded-xl transition-all border",
              filter === f.id
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border hover:text-foreground"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar mesa, cliente o código..."
          className="pl-9 bg-background border-none shadow-sm rounded-xl h-10"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pb-2">
        {filteredOrders.length === 0 ? (
          <div className="h-40 flex flex-col items-center justify-center text-muted-foreground opacity-50">
            <ShoppingBag className="h-10 w-10 mb-2" />
            <p className="text-sm font-medium">No hay órdenes</p>
          </div>
        ) : (
          filteredOrders.map((order, idx) => (
            <OrderCard
              key={order.id}
              order={order}
              isSelected={selectedOrderId === order.id}
              onClick={() => openPaymentDialog(order.id)}
              index={idx}
            />
          ))
        )}
      </div>
    </>
  )

  return (
    <ContainerWrapper
      {...(!isPerformanceMode && {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -20 },
      })}
      className="h-[calc(100dvh-220px)] min-h-[560px] lg:h-[calc(100vh-200px)]"
    >
      {/* MOBILE: lista de órdenes a pantalla completa */}
      <div className="lg:hidden h-full min-h-0 bg-card rounded-3xl border border-border/50 shadow-sm overflow-hidden flex flex-col p-4">
        <h2 className="text-lg font-bold text-foreground mb-3">Órdenes Activas</h2>
        {ordersListContent}
      </div>

      {/* DESKTOP: 2 columnas — lista + detalle (pago siempre en dialog) */}
      <div className="hidden lg:grid h-full min-h-0 grid-cols-12 gap-4 sm:gap-5 lg:gap-6">
        <div className="col-span-5 xl:col-span-4 flex flex-col min-h-0">
          <h2 className="text-xl font-bold text-foreground mb-4">Órdenes Activas</h2>
          {ordersListContent}
        </div>
        <div className="col-span-7 xl:col-span-8 min-h-0">
          <OrderDetailView
            order={selectedOrder}
            onCancelOrder={handleCancelOrder}
            onEditOrder={handleEditOrder}
          />
        </div>
      </div>

      {/* Dialog full-screen de pago */}
      <DialogPrimitive.Root
        open={isPaymentOpen}
        onOpenChange={(open) => { if (!open) closePaymentDialog() }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className={cn(
              "fixed inset-0 z-50 flex flex-col bg-background focus:outline-none",
              "data-[state=open]:animate-in data-[state=closed]:animate-out",
              "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
              "data-[state=closed]:slide-out-to-bottom-4 data-[state=open]:slide-in-from-bottom-4",
            )}
          >
            <DialogPrimitive.Title className="sr-only">
              {orderTitle} — Procesar Pago
            </DialogPrimitive.Title>

            {/* Header */}
            <div className="shrink-0 flex items-center gap-3 px-4 py-3 border-b bg-card/95 backdrop-blur-sm">
              <Button
                variant="ghost"
                size="icon"
                className="rounded-xl shrink-0"
                onClick={closePaymentDialog}
              >
                <X className="h-5 w-5" />
              </Button>
              <div className="flex-1 min-w-0">
                <p className="font-extrabold text-foreground truncate leading-tight">{orderTitle}</p>
                <p className="text-xs text-muted-foreground">#{orderForPayment?.codigo}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Pendiente</p>
                <p className="text-lg font-black text-primary leading-tight">S/ {pendingTotal.toFixed(2)}</p>
              </div>
            </div>

            {/* Tabs */}
            <div className="shrink-0 flex border-b bg-card/95">
              <button
                type="button"
                onClick={() => setDialogTab("PAYMENT")}
                className={cn(
                  "flex-1 py-3 text-sm font-bold transition-colors relative",
                  dialogTab === "PAYMENT"
                    ? "text-primary after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                💳 Cobro
              </button>
              <button
                type="button"
                onClick={() => setDialogTab("DETAIL")}
                className={cn(
                  "flex-1 py-3 text-sm font-bold transition-colors relative inline-flex items-center justify-center gap-1.5",
                  dialogTab === "DETAIL"
                    ? "text-primary after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <ReceiptText className="h-4 w-4" />
                Detalle
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0">
              {dialogTab === "PAYMENT" ? (
                <PaymentProcessor
                  order={orderForPayment}
                  onPaymentComplete={handlePaymentComplete}
                  onProcessPayment={onProcessPayment}
                  onPrintSaleTicket={onPrintSaleTicket}
                  onPrintOperationTicket={onPrintOperationTicket}
                  onCerrarCuenta={onCerrarCuenta}
                  hideHeader
                  className="rounded-none border-0 shadow-none bg-background"
                />
              ) : (
                <OrderDetailView
                  order={selectedOrder}
                  onCancelOrder={handleCancelOrder}
                  onEditOrder={handleEditOrder}
                />
              )}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </ContainerWrapper>
  )
}

export default OperarView
