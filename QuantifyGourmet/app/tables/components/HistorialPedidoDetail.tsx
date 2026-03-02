"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Armchair,
  Package,
  Bike,
  Clock,
  User,
  Phone,
  MapPin,
  CreditCard,
  CheckCircle2,
  Ban,
  Flame,
  ChefHat,
  Calendar,
  Receipt,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import {
  ESTADO_CONFIG,
  TIPO_CONFIG,
  type PedidoHistorialCompleto,
  type PedidoHistorialItem,
} from "@/app/tables/types/historial";

interface HistorialPedidoDetailProps {
  pedido: PedidoHistorialCompleto | null;
  isOpen: boolean;
  onClose: () => void;
}

function formatHora(fecha: string): string {
  return new Date(fecha).toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatFechaHora(fecha: string): string {
  return new Date(fecha).toLocaleString("es-PE", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMonto(monto: number): string {
  return `S/${monto.toFixed(2)}`;
}

function TipoIcon({
  tipo,
  className,
}: {
  tipo: "MESA" | "LLEVAR" | "DELIVERY";
  className?: string;
}) {
  switch (tipo) {
    case "MESA":
      return <Armchair className={className} />;
    case "LLEVAR":
      return <Package className={className} />;
    case "DELIVERY":
      return <Bike className={className} />;
    default:
      return <Package className={className} />;
  }
}

// Item de pedido
function ItemRow({ item, index }: { item: PedidoHistorialItem; index: number }) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 py-3",
        item.anulado && "opacity-50"
      )}
    >
      <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-medium shrink-0">
        {index + 1}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p
              className={cn(
                "font-medium text-sm",
                item.anulado && "line-through"
              )}
            >
              {item.cantidad}x {item.productoNombre}
            </p>
            {item.notas && (
              <p className="text-xs text-muted-foreground mt-0.5">
                Nota: {item.notas}
              </p>
            )}
            {item.anulado && (
              <Badge variant="destructive" className="mt-1 text-[10px]">
                Anulado
              </Badge>
            )}
          </div>
          <div className="text-right shrink-0">
            <p
              className={cn(
                "font-medium text-sm",
                item.anulado && "line-through text-muted-foreground"
              )}
            >
              {formatMonto(item.subtotal)}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatMonto(item.precioUnitario)} c/u
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-1.5">
          <Badge variant="outline" className="text-[10px] h-5">
            <ChefHat className="w-3 h-3 mr-1" />
            {item.estadoCocina}
          </Badge>
        </div>
      </div>
    </div>
  );
}

export function HistorialPedidoDetail({
  pedido,
  isOpen,
  onClose,
}: HistorialPedidoDetailProps) {
  if (!pedido) return null;

  const estadoConfig = ESTADO_CONFIG[pedido.estado];
  const tipoConfig = TIPO_CONFIG[pedido.tipo];
  const isAnulado = pedido.estado === "ANULADO";

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className={cn(
              "fixed right-0 top-0 bottom-0 w-full sm:w-[480px] z-[60]",
              "bg-background shadow-2xl",
              "flex flex-col"
            )}
          >
            {/* Header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b bg-card shrink-0">
              <Button variant="ghost" size="icon" onClick={onClose} className="h-9 w-9 -ml-1">
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="flex-1 min-w-0">
                <h2 className="font-semibold text-base truncate">{pedido.codigo}</h2>
                <p className="text-xs text-muted-foreground">
                  {formatFechaHora(pedido.horaCreacion)}
                </p>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] h-6 px-2 gap-1 shrink-0",
                  estadoConfig.bgColor,
                  estadoConfig.color,
                  estadoConfig.borderColor
                )}
              >
                {pedido.estado === "PENDIENTE" && <Clock className="w-3 h-3" />}
                {pedido.estado === "EN_PREPARACION" && <Flame className="w-3 h-3" />}
                {pedido.estado === "ENTREGADO" && <CheckCircle2 className="w-3 h-3" />}
                {pedido.estado === "PAGADO" && <CreditCard className="w-3 h-3" />}
                {pedido.estado === "ANULADO" && <Ban className="w-3 h-3" />}
                {estadoConfig.label}
              </Badge>
            </div>

            <ScrollArea className="flex-1">
              <div className="p-4 space-y-6">
                {/* Info General */}
                <div className="bg-muted/50 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "p-2 rounded-lg",
                        tipoConfig.color.replace("text", "bg").replace("600", "100")
                      )}
                    >
                      <TipoIcon tipo={pedido.tipo} className={cn("w-5 h-5", tipoConfig.color)} />
                    </div>
                    <div>
                      <p className="font-medium">{tipoConfig.label}</p>
                      {pedido.tipo === "MESA" && pedido.mesaNumero && (
                        <p className="text-sm text-muted-foreground">
                          Mesa {pedido.mesaNumero}
                        </p>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {/* Cliente */}
                  {pedido.clienteNombre && (
                    <div className="flex items-center gap-2 text-sm">
                      <User className="w-4 h-4 text-muted-foreground shrink-0" />
                      <span>{pedido.clienteNombre}</span>
                    </div>
                  )}

                  {pedido.clienteTelefono && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                      <span>{pedido.clienteTelefono}</span>
                    </div>
                  )}

                  {pedido.clienteDireccion && (
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="w-4 h-4 text-muted-foreground shrink-0" />
                      <span>{pedido.clienteDireccion}</span>
                    </div>
                  )}

                  {/* Mozo */}
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary">
                      {pedido.mozoIniciales}
                    </div>
                    <span className="text-muted-foreground">Atendido por</span>
                    <span className="font-medium">{pedido.mozoNombre}</span>
                  </div>

                  {/* Tiempos */}
                  <Separator />

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">Creación</p>
                      <p className="font-medium">{formatHora(pedido.horaCreacion)}</p>
                    </div>
                    {pedido.horaEntrega && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-0.5">Entrega</p>
                        <p className="font-medium">{formatHora(pedido.horaEntrega)}</p>
                      </div>
                    )}
                    {pedido.tiempoPreparacionMinutos && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-0.5">
                          Tiempo de preparación
                        </p>
                        <p className="font-medium">{pedido.tiempoPreparacionMinutos} min</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Notas */}
                {pedido.notas && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <AlertCircle className="w-4 h-4 text-amber-600" />
                      <p className="text-sm font-medium text-amber-800">Notas del pedido</p>
                    </div>
                    <p className="text-sm text-amber-700">{pedido.notas}</p>
                  </div>
                )}

                {/* Motivo anulación */}
                {isAnulado && pedido.motivoAnulacion && (
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Ban className="w-4 h-4 text-rose-600" />
                      <p className="text-sm font-medium text-rose-800">Motivo de anulación</p>
                    </div>
                    <p className="text-sm text-rose-700">{pedido.motivoAnulacion}</p>
                  </div>
                )}

                {/* Items */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold flex items-center gap-2">
                      <Receipt className="w-4 h-4" />
                      Items ({pedido.items.filter((i) => !i.anulado).length})
                    </h3>
                    <Badge variant="outline" className="text-[10px]">
                      {pedido.itemsEntregados}/{pedido.totalItems} entregados
                    </Badge>
                  </div>

                  <div className="bg-card border rounded-xl divide-y">
                    {pedido.items.map((item, index) => (
                      <ItemRow key={item.id} item={item} index={index} />
                    ))}
                  </div>
                </div>

                {/* Totales */}
                <div className="bg-muted/50 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatMonto(pedido.subtotal)}</span>
                  </div>
                  {pedido.descuento > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Descuento</span>
                      <span className="text-amber-600">-{formatMonto(pedido.descuento)}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between">
                    <span className="font-semibold">Total</span>
                    <span
                      className={cn(
                        "font-bold text-lg",
                        isAnulado && "line-through text-muted-foreground"
                      )}
                    >
                      {formatMonto(pedido.total)}
                    </span>
                  </div>
                  {pedido.metodoPago && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2">
                      <CreditCard className="w-4 h-4" />
                      <span>Pagado con {pedido.metodoPago}</span>
                    </div>
                  )}
                </div>
              </div>
            </ScrollArea>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
