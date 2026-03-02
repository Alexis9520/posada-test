"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Utensils, MoreVertical, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { usePerformance } from "@/app/contexts/PerformanceContext"
import type { Order } from "../types/cashier.types"
import { CancelOrderDialog } from "./CancelOrderDialog"

interface OrderDetailViewProps {
    order: Order | null
    onCancelOrder?: (reason: string) => Promise<boolean> | boolean
    onEditOrder?: (data: {
        clienteNombre?: string
        clienteTelefono?: string
        clienteDireccion?: string
        notas?: string
    }) => Promise<boolean> | boolean
}

export function OrderDetailView({ order, onCancelOrder }: OrderDetailViewProps) {
    const [isCancelOpen, setIsCancelOpen] = useState(false)
    const { isPerformanceMode } = usePerformance()

    // Conditional wrapper for performance mode
    const MotionWrapper = isPerformanceMode ? "div" : motion.div
    const motionItemProps = isPerformanceMode
        ? {}
        : {
            initial: { opacity: 0, x: -10 },
            animate: { opacity: 1, x: 0 },
        }

    if (!order) {
        return (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center text-muted-foreground bg-card rounded-3xl border border-border/50 shadow-sm relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative z-10">
                    <div className="w-20 h-20 rounded-full bg-secondary/50 flex items-center justify-center mx-auto mb-4 border border-border group-hover:scale-110 transition-transform duration-300">
                        <Utensils className="h-8 w-8 text-muted-foreground/50" />
                    </div>
                    <h3 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70 mb-2">
                        Sin Pedido Seleccionado
                    </h3>
                    <p className="text-sm text-muted-foreground max-w-[200px] mx-auto leading-relaxed">
                        Selecciona una mesa o pedido de la lista para ver los detalles y procesar el pago.
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="h-full flex flex-col bg-card rounded-3xl border border-border/50 shadow-sm overflow-hidden relative">
            {/* Background Decorative Elements */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />

            {/* Header */}
            <div className="p-6 pb-2 relative z-10">
                <div className="flex items-start justify-between mb-1">
                    <div className="flex items-center gap-3">
                        <h2 className="text-3xl font-extrabold text-foreground tracking-tight">
                            {order.tipo === "MESA" ? `Mesa ${order.mesaNumero || "?"}` : order.tipo}
                        </h2>
                        <Badge
                            variant="secondary"
                            className="bg-green-100 text-green-700 hover:bg-green-200 border-green-200 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider"
                        >
                            Ocupada
                        </Badge>
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button size="icon" variant="ghost" className="h-10 w-10 rounded-full bg-orange-50 text-primary hover:bg-orange-100 hover:text-primary transition-colors">
                                <MoreVertical className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem
                                className="text-red-600 focus:text-red-600"
                                onClick={() => setIsCancelOpen(true)}
                            >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Anular Pedido
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
                <p className="text-muted-foreground font-medium text-sm flex items-center gap-2">
                    Mozo: <span className="text-foreground">{order.mozoNombre}</span>
                </p>
            </div>

            {/* Product List Header */}
            <div className="px-6 py-3 grid grid-cols-12 gap-4 text-[10px] font-bold text-muted-foreground uppercase tracking-wider border-b border-dashed border-border/60">
                <div className="col-span-6 pl-1">Producto</div>
                <div className="col-span-3 text-center">Cant.</div>
                <div className="col-span-3 text-right pr-1">Precio</div>
            </div>

            {/* Product List */}
            <ScrollArea className="flex-1 px-6 -mr-3 pr-3">
                <div className="py-2 space-y-1">
                    {order.items.map((item) => (
                        <MotionWrapper
                            key={item.id}
                            {...motionItemProps}
                            className="group grid grid-cols-12 gap-4 py-3 items-center border-b border-border/30 last:border-0 hover:bg-secondary/30 rounded-lg px-1 transition-colors relative"
                        >
                            <div className="col-span-6">
                                <p className="font-bold text-sm text-foreground leading-tight">{item.productoNombre}</p>
                                {item.notas && (
                                    <p className="text-[11px] text-muted-foreground leading-tight mt-0.5 line-clamp-1 group-hover:line-clamp-none transition-all">
                                        {item.notas}
                                    </p>
                                )}
                            </div>
                            <div className="col-span-3 text-center">
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-secondary/50 text-xs font-bold text-foreground mx-auto">
                                    {item.cantidad}
                                </span>
                            </div>
                            <div className="col-span-3 text-right">
                                <p className="font-bold text-sm text-foreground">S/ {item.subtotal.toFixed(2)}</p>
                            </div>
                        </MotionWrapper>
                    ))}
                </div>
            </ScrollArea>

            {/* Footer / Totals */}
            <div className="p-6 pt-2 bg-gradient-to-t from-card via-card to-transparent mt-auto relative z-10">
                {(() => {
                    const pendingTotal = order.items.reduce((sum, item) => sum + (item.subtotalPendiente ?? item.subtotal), 0)
                    const hasPartialPayment = pendingTotal < order.total - 0.005
                    return (
                        <div className="space-y-1.5 mb-6 border-t border-dashed border-border/60 pt-4">
                            <div className="flex justify-between items-end text-sm text-muted-foreground font-medium">
                                <span>Subtotal</span>
                                <span className="text-foreground font-bold">S/ {order.subtotal.toFixed(2)}</span>
                            </div>
                            {hasPartialPayment && (
                                <div className="flex justify-between items-end text-sm text-muted-foreground font-medium">
                                    <span>Ya cobrado</span>
                                    <span className="text-green-600 font-bold">- S/ {(order.total - pendingTotal).toFixed(2)}</span>
                                </div>
                            )}

                            <div className="flex justify-between items-end mt-4 pt-2">
                                <div className="flex flex-col">
                                    <span className="text-lg font-extrabold text-foreground tracking-tight">Total a</span>
                                    <span className="text-lg font-extrabold text-foreground tracking-tight">
                                        {hasPartialPayment ? "Pagar (restante)" : "Pagar"}
                                    </span>
                                </div>
                                <div className="text-right">
                                    <span className="block text-3xl font-black text-primary tracking-tighter shadow-primary-glow">
                                        S/ {pendingTotal.toFixed(2)}
                                    </span>
                                    {hasPartialPayment && (
                                        <span className="text-xs text-muted-foreground line-through">
                                            S/ {order.total.toFixed(2)}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    )
                })()}

            </div>

            <CancelOrderDialog
                isOpen={isCancelOpen}
                onClose={() => setIsCancelOpen(false)}
                onConfirm={(reason) => onCancelOrder?.(reason) ?? false}
                orderCode={order.codigo || order.id.slice(-4)}
            />
        </div>
    )
}
