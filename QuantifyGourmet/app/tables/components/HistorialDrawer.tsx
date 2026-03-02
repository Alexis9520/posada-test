"use client";

import React, { memo, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ShoppingBag,
  Bike,
  Clock,
  User,
  History,
  Search,
  Package,
  MapPin,
  Phone,
  CheckCircle2,
  Ban,
  RefreshCw,
  CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { PedidoHistorial } from "@/hooks/usePedidosHistorial";
import { cn } from "@/lib/utils";

interface HistorialDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  historialLlevar: PedidoHistorial[];
  historialDelivery: PedidoHistorial[];
  loading?: boolean;
  onRefresh?: () => void;
  onSelectPedido?: (pedido: PedidoHistorial) => void;
}

function formatHora(horaCreacion: string): string {
  try {
    const date = new Date(horaCreacion);
    return date.toLocaleTimeString("es-PE", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "--:--";
  }
}

function getEstadoConfig(estado: string) {
  switch (estado) {
    case "PAGADO":
      return {
        label: "Pagado",
        className: "bg-emerald-100 text-emerald-700 border-emerald-200",
        icon: <CheckCircle2 className="w-3 h-3" />,
      };
    case "ANULADO":
      return {
        label: "Anulado",
        className: "bg-rose-100 text-rose-700 border-rose-200",
        icon: <Ban className="w-3 h-3" />,
      };
    default:
      return {
        label: estado,
        className: "bg-muted text-muted-foreground border-border",
        icon: <Package className="w-3 h-3" />,
      };
  }
}

const HistorialCard = memo(function HistorialCard({
  pedido,
  onClick,
}: {
  pedido: PedidoHistorial;
  onClick?: () => void;
}) {
  const totalItems = pedido.items.reduce((acc, item) => acc + item.cantidad, 0);
  const estadoConfig = getEstadoConfig(pedido.estado);
  const isAnulado = pedido.estado === "ANULADO";

  return (
    <div
      className={cn(
        "p-3 rounded-xl border transition-all",
        onClick && "cursor-pointer hover:shadow-sm hover:border-primary/20",
        isAnulado
          ? "bg-rose-50/40 border-rose-100"
          : "bg-card border-border"
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-2">
        {/* Left: info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold text-sm">{pedido.codigo}</span>
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] h-5 px-1.5 gap-1",
                estadoConfig.className
              )}
            >
              {estadoConfig.icon}
              {estadoConfig.label}
            </Badge>
          </div>

          {pedido.clienteNombre && (
            <div className="flex items-center gap-1.5 mt-1 text-muted-foreground">
              <User className="w-3 h-3 shrink-0" />
              <span className="text-xs truncate">{pedido.clienteNombre}</span>
            </div>
          )}

          {pedido.tipo === "DELIVERY" && pedido.clienteDireccion && (
            <div className="flex items-center gap-1.5 mt-0.5 text-muted-foreground">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="text-xs truncate">{pedido.clienteDireccion}</span>
            </div>
          )}

          {pedido.clienteTelefono && (
            <div className="flex items-center gap-1.5 mt-0.5 text-muted-foreground">
              <Phone className="w-3 h-3 shrink-0" />
              <span className="text-xs">{pedido.clienteTelefono}</span>
            </div>
          )}

          <div className="flex items-center gap-1.5 mt-1 text-muted-foreground">
            <Clock className="w-3 h-3 shrink-0" />
            <span className="text-xs">{formatHora(pedido.horaCreacion)}</span>
            {pedido.mozoNombre && (
              <span className="text-[10px] text-muted-foreground/70 truncate">
                · {pedido.mozoNombre}
              </span>
            )}
          </div>

          {pedido.metodoPago && !isAnulado && (
            <div className="flex items-center gap-1.5 mt-0.5 text-muted-foreground">
              <CreditCard className="w-3 h-3 shrink-0" />
              <span className="text-xs capitalize">
                {pedido.metodoPago.replace(/_/g, " ").toLowerCase()}
              </span>
            </div>
          )}
        </div>

        {/* Right: total & items */}
        <div className="text-right shrink-0">
          <span
            className={cn(
              "font-bold text-sm",
              isAnulado && "line-through text-muted-foreground"
            )}
          >
            S/{pedido.total.toFixed(2)}
          </span>
          <div className="flex items-center justify-end gap-1 mt-1 text-muted-foreground">
            <Package className="w-3 h-3" />
            <span className="text-xs">{totalItems} ítems</span>
          </div>
          {pedido.descuento > 0 && (
            <div className="text-[10px] text-amber-600 mt-0.5">
              -S/{pedido.descuento.toFixed(2)} dto.
            </div>
          )}
        </div>
      </div>

      {/* Items list (collapsed) */}
      {pedido.items.length > 0 && (
        <div className="mt-2 pt-2 border-t border-border/50">
          <p className="text-[10px] text-muted-foreground line-clamp-2">
            {pedido.items
              .map((i) => `${i.cantidad}x ${i.productoNombre}`)
              .join(", ")}
          </p>
        </div>
      )}

      {pedido.notas && (
        <p className="mt-1.5 text-[10px] text-muted-foreground/70 italic line-clamp-2">
          {isAnulado ? "Motivo: " : ""}&ldquo;{pedido.notas}&rdquo;
        </p>
      )}
    </div>
  );
});

function SummaryFooter({
  llevar,
  delivery,
}: {
  llevar: PedidoHistorial[];
  delivery: PedidoHistorial[];
}) {
  const safeLlevar = llevar || [];
  const safeDelivery = delivery || [];
  const sumLlevar = safeLlevar
    .filter((p) => p.estado !== "ANULADO")
    .reduce((a, p) => a + p.total, 0);
  const sumDelivery = safeDelivery
    .filter((p) => p.estado !== "ANULADO")
    .reduce((a, p) => a + p.total, 0);
  const totalPedidos = safeLlevar.length + safeDelivery.length;
  const anulados = safeLlevar.filter((p) => p.estado === "ANULADO").length +
    safeDelivery.filter((p) => p.estado === "ANULADO").length;

  return (
    <div className="p-3 border-t bg-muted/30 flex-shrink-0 space-y-1.5">
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Para Llevar:</span>
          <span className="font-semibold text-emerald-700">
            S/{sumLlevar.toFixed(2)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Delivery:</span>
          <span className="font-semibold text-blue-700">
            S/{sumDelivery.toFixed(2)}
          </span>
        </div>
      </div>
      <Separator className="my-1" />
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">
          Total ({totalPedidos} pedidos{anulados > 0 ? `, ${anulados} anulados` : ""}):
        </span>
        <span className="font-bold text-primary">
          S/{(sumLlevar + sumDelivery).toFixed(2)}
        </span>
      </div>
    </div>
  );
}

function HistorialDrawerComponent({
  isOpen,
  onClose,
  historialLlevar,
  historialDelivery,
  loading,
  onRefresh,
  onSelectPedido,
}: HistorialDrawerProps) {
  const [activeTab, setActiveTab] = useState<"llevar" | "delivery">("llevar");
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const filterFn = (p: PedidoHistorial) => {
      if (!q) return true;
      return (
        p.codigo.toLowerCase().includes(q) ||
        (p.clienteNombre ?? "").toLowerCase().includes(q) ||
        (p.clienteTelefono ?? "").includes(q)
      );
    };
    return {
      llevar: (historialLlevar || []).filter(filterFn),
      delivery: (historialDelivery || []).filter(filterFn),
    };
  }, [historialLlevar, historialDelivery, searchQuery]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 z-40"
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-[340px] bg-card border-l border-border shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b flex-shrink-0">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-primary" />
                <div>
                  <h2 className="font-semibold text-sm">Historial del Día</h2>
                  <p className="text-[10px] text-muted-foreground">
                    Pedidos completados y anulados
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {onRefresh && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={onRefresh}
                    disabled={loading}
                    title="Actualizar historial"
                  >
                    <RefreshCw
                      className={cn("w-3.5 h-3.5", loading && "animate-spin")}
                    />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={onClose}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Search */}
            <div className="px-3 py-2 border-b flex-shrink-0">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Código, cliente o teléfono..."
                  className="pl-8 h-8 text-xs"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Tabs */}
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as "llevar" | "delivery")}
              className="flex-1 flex flex-col overflow-hidden"
            >
              <TabsList className="w-full rounded-none border-b bg-muted/50 p-0 h-11 flex-shrink-0">
                <TabsTrigger
                  value="llevar"
                  className="flex-1 rounded-none data-[state=active]:bg-card gap-1.5 text-xs"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Para Llevar
                  {(historialLlevar || []).length > 0 && (
                    <Badge
                      variant="secondary"
                      className="h-4 px-1 text-[10px] min-w-[16px]"
                    >
                      {(historialLlevar || []).length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger
                  value="delivery"
                  className="flex-1 rounded-none data-[state=active]:bg-card gap-1.5 text-xs"
                >
                  <Bike className="w-3.5 h-3.5" />
                  Delivery
                  {(historialDelivery || []).length > 0 && (
                    <Badge
                      variant="secondary"
                      className="h-4 px-1 text-[10px] min-w-[16px]"
                    >
                      {(historialDelivery || []).length}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              {/* Content */}
              <div className="flex-1 overflow-hidden">
                {/* Para Llevar */}
                <TabsContent value="llevar" className="h-full m-0">
                  <ScrollArea className="h-full">
                    <div className="p-3 space-y-2">
                      {loading ? (
                        <div className="flex flex-col items-center justify-center h-40 text-muted-foreground gap-2">
                          <RefreshCw className="w-6 h-6 animate-spin opacity-50" />
                          <span className="text-sm">Cargando historial...</span>
                        </div>
                      ) : filtered.llevar.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-40 text-muted-foreground gap-2">
                          <ShoppingBag className="w-10 h-10 opacity-30" />
                          <span className="text-sm">
                            {searchQuery
                              ? "Sin resultados"
                              : "Sin pedidos para llevar hoy"}
                          </span>
                        </div>
                      ) : (
                        filtered.llevar.map((pedido) => (
                          <HistorialCard
                            key={pedido.id}
                            pedido={pedido}
                            onClick={
                              onSelectPedido
                                ? () => onSelectPedido(pedido)
                                : undefined
                            }
                          />
                        ))
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>

                {/* Delivery */}
                <TabsContent value="delivery" className="h-full m-0">
                  <ScrollArea className="h-full">
                    <div className="p-3 space-y-2">
                      {loading ? (
                        <div className="flex flex-col items-center justify-center h-40 text-muted-foreground gap-2">
                          <RefreshCw className="w-6 h-6 animate-spin opacity-50" />
                          <span className="text-sm">Cargando historial...</span>
                        </div>
                      ) : filtered.delivery.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-40 text-muted-foreground gap-2">
                          <Bike className="w-10 h-10 opacity-30" />
                          <span className="text-sm">
                            {searchQuery
                              ? "Sin resultados"
                              : "Sin pedidos delivery hoy"}
                          </span>
                        </div>
                      ) : (
                        filtered.delivery.map((pedido) => (
                          <HistorialCard
                            key={pedido.id}
                            pedido={pedido}
                            onClick={
                              onSelectPedido
                                ? () => onSelectPedido(pedido)
                                : undefined
                            }
                          />
                        ))
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>
              </div>
            </Tabs>

            {/* Footer with totals */}
            <SummaryFooter
              llevar={historialLlevar}
              delivery={historialDelivery}
            />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export const HistorialDrawer = memo(HistorialDrawerComponent);
HistorialDrawer.displayName = "HistorialDrawer";
