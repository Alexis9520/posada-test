"use client";

import React, { memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, 
  ShoppingBag, 
  Bike, 
  Clock, 
  User, 
  MapPin, 
  Phone,
  Package,
  Flame,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PedidoActivo } from "@/hooks/usePedidosActivos";
import { cn } from "@/lib/utils";

interface PedidosActivosDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  pedidosLlevar: PedidoActivo[];
  pedidosDelivery: PedidoActivo[];
  activeTab: "llevar" | "delivery";
  onTabChange: (tab: "llevar" | "delivery") => void;
  onSelectPedido?: (pedido: PedidoActivo) => void;
  loading?: boolean;
}

function formatTiempo(minutos: number): string {
  if (minutos < 60) return `${minutos}min`;
  const horas = Math.floor(minutos / 60);
  const mins = minutos % 60;
  return mins > 0 ? `${horas}h ${mins}min` : `${horas}h`;
}

function getUrgenciaColor(minutos: number, tipo: "LLEVAR" | "DELIVERY"): string {
  const limite = tipo === "DELIVERY" ? 20 : 15;
  const critico = tipo === "DELIVERY" ? 30 : 25;
  
  if (minutos >= critico) return "text-rose-600 bg-rose-50 border-rose-200";
  if (minutos >= limite) return "text-amber-600 bg-amber-50 border-amber-200";
  return "text-emerald-600 bg-emerald-50 border-emerald-200";
}

function getUrgenciaIcon(minutos: number, tipo: "LLEVAR" | "DELIVERY") {
  const limite = tipo === "DELIVERY" ? 20 : 15;
  const critico = tipo === "DELIVERY" ? 30 : 25;
  
  if (minutos >= critico) return <Flame className="w-3 h-3" />;
  if (minutos >= limite) return <AlertCircle className="w-3 h-3" />;
  return <Clock className="w-3 h-3" />;
}

const PedidoCard = memo(function PedidoCard({
  pedido,
  onClick,
}: {
  pedido: PedidoActivo;
  onClick?: () => void;
}) {
  const totalItems = pedido.items.reduce((acc, item) => acc + item.cantidad, 0);
  const itemsListos = pedido.items.filter(i => i.estadoCocina === "LISTO").length;
  const itemsEntregados = pedido.items.filter(i => i.estadoCocina === "ENTREGADO").length;
  
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={cn(
        "p-3 rounded-xl border cursor-pointer transition-all",
        "hover:shadow-md hover:border-primary/30",
        pedido.estado === "ENTREGADO" 
          ? "bg-emerald-50/50 border-emerald-200" 
          : "bg-card border-border"
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm">{pedido.codigo}</span>
            <Badge 
              variant="outline" 
              className={cn(
                "text-[10px] h-5 px-1.5",
                getUrgenciaColor(pedido.tiempoTranscurridoMinutos, pedido.tipo)
              )}
            >
              {getUrgenciaIcon(pedido.tiempoTranscurridoMinutos, pedido.tipo)}
              <span className="ml-1">{formatTiempo(pedido.tiempoTranscurridoMinutos)}</span>
            </Badge>
          </div>
          
          {pedido.clienteNombre && (
            <div className="flex items-center gap-1.5 mt-1 text-muted-foreground">
              <User className="w-3 h-3" />
              <span className="text-xs truncate">{pedido.clienteNombre}</span>
            </div>
          )}
          
          {pedido.tipo === "DELIVERY" && pedido.clienteDireccion && (
            <div className="flex items-center gap-1.5 mt-0.5 text-muted-foreground">
              <MapPin className="w-3 h-3" />
              <span className="text-xs truncate">{pedido.clienteDireccion}</span>
            </div>
          )}
          
          {pedido.clienteTelefono && (
            <div className="flex items-center gap-1.5 mt-0.5 text-muted-foreground">
              <Phone className="w-3 h-3" />
              <span className="text-xs">{pedido.clienteTelefono}</span>
            </div>
          )}
        </div>
        
        <div className="text-right">
          <span className="font-bold text-sm">S/{pedido.total.toFixed(2)}</span>
          <div className="flex items-center gap-1 mt-1 text-muted-foreground">
            <Package className="w-3 h-3" />
            <span className="text-xs">{totalItems}</span>
          </div>
        </div>
      </div>
      
      {/* Barra de progreso de preparación */}
      <div className="mt-2">
        <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-1">
          <span>{itemsListos + itemsEntregados}/{totalItems} listos</span>
        </div>
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div 
            className={cn(
              "h-full rounded-full transition-all",
              itemsListos + itemsEntregados === totalItems 
                ? "bg-emerald-500" 
                : "bg-amber-500"
            )}
            style={{ width: `${totalItems > 0 ? ((itemsListos + itemsEntregados) / totalItems) * 100 : 0}%` }}
          />
        </div>
      </div>
      
      {/* Notas */}
      {pedido.notas && (
        <p className="mt-2 text-[10px] text-muted-foreground line-clamp-2">
          {pedido.notas}
        </p>
      )}
    </motion.div>
  );
});

function PedidosActivosDrawerComponent({
  isOpen,
  onClose,
  pedidosLlevar,
  pedidosDelivery,
  activeTab,
  onTabChange,
  onSelectPedido,
  loading,
}: PedidosActivosDrawerProps) {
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
            className="fixed right-0 top-0 bottom-0 w-[320px] bg-card border-l border-border shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="font-semibold text-sm">Pedidos Activos</h2>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={(v) => onTabChange(v as "llevar" | "delivery")} className="flex-1 flex flex-col">
              <TabsList className="w-full rounded-none border-b bg-muted/50 p-0 h-12">
                <TabsTrigger 
                  value="llevar" 
                  className="flex-1 rounded-none data-[state=active]:bg-card gap-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span className="text-xs">Para Llevar</span>
                  {pedidosLlevar.length > 0 && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                      {pedidosLlevar.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger 
                  value="delivery" 
                  className="flex-1 rounded-none data-[state=active]:bg-card gap-2"
                >
                  <Bike className="w-4 h-4" />
                  <span className="text-xs">Delivery</span>
                  {pedidosDelivery.length > 0 && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                      {pedidosDelivery.length}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>
              
              {/* Contenido */}
              <div className="flex-1 overflow-hidden">
                <TabsContent value="llevar" className="h-full m-0">
                  <ScrollArea className="h-full p-3">
                    {loading ? (
                      <div className="flex items-center justify-center h-32 text-muted-foreground">
                        <Clock className="w-5 h-5 animate-spin mr-2" />
                        <span className="text-sm">Cargando...</span>
                      </div>
                    ) : pedidosLlevar.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
                        <ShoppingBag className="w-8 h-8 mb-2 opacity-50" />
                        <span className="text-sm">Sin pedidos para llevar</span>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {pedidosLlevar.map((pedido) => (
                          <PedidoCard 
                            key={pedido.id} 
                            pedido={pedido} 
                            onClick={() => onSelectPedido?.(pedido)}
                          />
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </TabsContent>
                
                <TabsContent value="delivery" className="h-full m-0">
                  <ScrollArea className="h-full p-3">
                    {loading ? (
                      <div className="flex items-center justify-center h-32 text-muted-foreground">
                        <Clock className="w-5 h-5 animate-spin mr-2" />
                        <span className="text-sm">Cargando...</span>
                      </div>
                    ) : pedidosDelivery.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
                        <Bike className="w-8 h-8 mb-2 opacity-50" />
                        <span className="text-sm">Sin pedidos delivery</span>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {pedidosDelivery.map((pedido) => (
                          <PedidoCard 
                            key={pedido.id} 
                            pedido={pedido} 
                            onClick={() => onSelectPedido?.(pedido)}
                          />
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </TabsContent>
              </div>
            </Tabs>
            
            {/* Footer con totales */}
            <div className="p-3 border-t bg-muted/30">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Total activos:</span>
                <span className="font-semibold text-foreground">{pedidosLlevar.length + pedidosDelivery.length}</span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export const PedidosActivosDrawer = memo(PedidosActivosDrawerComponent);
PedidosActivosDrawer.displayName = "PedidosActivosDrawer";
