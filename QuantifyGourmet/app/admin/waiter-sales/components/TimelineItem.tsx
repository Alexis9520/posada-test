"use client"

import { motion } from "framer-motion"
import {
  ChevronDown,
  ChevronUp,
  Store,
  ShoppingBag,
  Bike,
  Clock,
  CreditCard,
  Banknote,
  Smartphone,
  AlertCircle,
  Hash
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { PedidoKardex } from "../types/waiter.types"

interface TimelineItemProps {
  pedido: PedidoKardex
  isExpanded: boolean
  onToggle: () => void
  index: number
}

const tipoConfig = {
  MESA: { icon: Store, label: "Mesa", color: "bg-primary/10 text-primary border-primary/20" },
  LLEVAR: { icon: ShoppingBag, label: "Llevar", color: "bg-secondary text-secondary-foreground border-border" },
  DELIVERY: { icon: Bike, label: "Delivery", color: "bg-muted text-foreground border-border" },
}

const metodoIcons: Record<string, React.ElementType> = {
  EFECTIVO: Banknote,
  TARJETA_DEBITO: CreditCard,
  TARJETA_CREDITO: CreditCard,
  YAPE: Smartphone,
  PLIN: Smartphone,
  TRANSFERENCIA: CreditCard,
  PAGO_CONTRA_ENTREGA: CreditCard,
  SIN_PAGO: AlertCircle,
}

export function TimelineItem({ pedido, isExpanded, onToggle, index }: TimelineItemProps) {
  const tipo = tipoConfig[pedido.tipo]
  const TipoIcon = tipo.icon
  const MetodoIcon = metodoIcons[pedido.metodoPago] || CreditCard

  const hora = new Date(pedido.horaCreacion).toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
      className={cn(
        "overflow-hidden rounded-2xl border transition-all duration-300 group",
        isExpanded
          ? "border-primary/50 bg-card shadow-lg ring-1 ring-primary/20"
          : "border-border/60 bg-card/60 hover:border-primary/30 hover:bg-card hover:shadow-md"
      )}
    >
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-4 p-5 text-left"
      >
        <div className="flex h-14 min-w-[74px] flex-col items-center justify-center rounded-xl border border-border/50 bg-secondary/50 transition-colors group-hover:bg-secondary">
          <span className="text-base font-bold text-foreground">{hora}</span>
          {(pedido.duracionMinutos || 0) > 0 && (
            <span className="flex items-center gap-0.5 text-[11px] text-muted-foreground">
              <Clock className="h-3 w-3" />
              {pedido.duracionMinutos}m
            </span>
          )}
        </div>

        <div className={cn("rounded-xl p-3 transition-colors", tipo.color)}>
          <TipoIcon className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-primary/5 px-2 py-0.5 font-mono text-sm font-bold text-primary">
              {pedido.codigo}
            </span>
            {pedido.mesaNumero && (
              <Badge variant="outline" className="bg-background/50 text-xs font-semibold">
                {pedido.mesaNumero}
              </Badge>
            )}
            <Badge className={cn("border text-xs font-semibold", tipo.color)}>{tipo.label}</Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {pedido.clienteNombre && (
              <span className="max-w-[160px] truncate font-medium text-foreground/80">
                {pedido.clienteNombre}
              </span>
            )}
            <span className="flex items-center gap-1 rounded bg-secondary/30 px-2 py-1">
              <MetodoIcon className="h-3 w-3" />
              {pedido.metodoPago.replace("TARJETA_", "")}
            </span>
            <span className="rounded bg-secondary/20 px-2 py-1">{pedido.items.length} items</span>
          </div>
        </div>

        <div className="hidden min-w-[110px] text-right sm:block">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Total</p>
          <p className="text-xl font-bold text-foreground">S/ {pedido.total.toFixed(2)}</p>
        </div>

        <div className={cn(
          "flex h-9 w-9 items-center justify-center rounded-full transition-colors",
          isExpanded ? "bg-primary/10 text-primary" : "text-muted-foreground group-hover:bg-secondary"
        )}>
          {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        </div>
      </button>

      {isExpanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="border-t border-border bg-gradient-to-b from-secondary/10 to-transparent px-5 py-5"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <MetaPill label="Subtotal" value={`S/ ${pedido.subtotal.toFixed(2)}`} />
              <MetaPill label="Descuento" value={`S/ ${pedido.descuento.toFixed(2)}`} />
              <MetaPill label="Items" value={pedido.items.length.toString()} />
              <MetaPill label="Pago" value={pedido.metodoPago.replace("TARJETA_", "")} />
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground opacity-70">
              <Hash className="h-3 w-3" /> Detalle de Consumo
            </div>

            <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
              {pedido.items.map((item) => (
                <div key={item.id} className="grid grid-cols-[1fr_auto] gap-3 border-b border-border/50 p-4 text-base last:border-b-0 hover:bg-secondary/20 transition-colors">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex min-w-[36px] items-center justify-center rounded-md bg-secondary px-2 py-1 text-xs font-bold text-muted-foreground">
                        {item.cantidad}x
                      </span>
                      <span className="font-semibold text-foreground">{item.productoNombre}</span>
                    </div>

                    <div className="pl-11">
                      {item.notas && (
                        <span className="text-xs text-warning-foreground bg-warning/20 px-1.5 py-0.5 rounded w-fit mt-1 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" /> {item.notas}
                        </span>
                      )}
                    </div>
                  </div>

                  <span className="text-right text-base font-semibold text-foreground/90">S/ {item.subtotal.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>

          {pedido.itemsAnulados && pedido.itemsAnulados.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4"
            >
              <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-destructive">
                <AlertCircle className="h-3.5 w-3.5" />
                Items Anulados
              </p>
              {pedido.itemsAnulados.map((item) => (
                <div key={item.itemId} className="mb-2 flex items-center justify-between rounded bg-destructive/10 p-2 text-sm text-destructive/80 last:mb-0">
                  <span>{item.productoNombre} (x{item.cantidad})</span>
                  <span className="font-mono font-medium">- S/ {item.monto.toFixed(2)}</span>
                </div>
              ))}
            </motion.div>
          )}

          <div className="mt-4 space-y-2 border-t border-border/50 pt-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>S/ {pedido.subtotal.toFixed(2)}</span>
            </div>

            <div className="mt-2 flex justify-between border-t border-dashed border-border/50 pt-2 text-lg font-bold text-primary">
              <span>Total Final</span>
              <span>S/ {pedido.total.toFixed(2)}</span>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}

function MetaPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="truncate text-sm font-semibold text-foreground">{value}</p>
    </div>
  )
}
