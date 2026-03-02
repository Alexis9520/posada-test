"use client";

import React, { memo, useState } from "react";
import { ShoppingBag, Bike, Plus, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PedidosActivosDrawer } from "./PedidosActivosDrawer";
import { usePedidosActivos, PedidoActivo } from "@/hooks/usePedidosActivos";
import { cn } from "@/lib/utils";

interface PedidosActivosButtonProps {
  sedeId: string | null;
  onOpenCounterOrder: (tipo: "LLEVAR" | "DELIVERY") => void;
  hasOpenCashBox: boolean;
  onSelectPedido?: (pedido: PedidoActivo) => void;
  historialCount?: number;
  onOpenHistorial?: () => void;
}

function PedidosActivosButtonComponent({
  sedeId,
  onOpenCounterOrder,
  hasOpenCashBox,
  onSelectPedido,
  historialCount = 0,
  onOpenHistorial,
}: PedidosActivosButtonProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"llevar" | "delivery">("llevar");
  
  const {
    pedidosLlevar,
    pedidosDelivery,
    loading,
    refetch,
  } = usePedidosActivos(sedeId);

  const totalActivos = pedidosLlevar.length + pedidosDelivery.length;
  
  console.log('[DEBUG PedidosActivosButton]', { sedeId, pedidosLlevar: pedidosLlevar.length, pedidosDelivery: pedidosDelivery.length, loading, isDrawerOpen });

  return (
    <>
      {/* Contenedor principal con borde destacado para verificar que carga */}
      <div className="flex items-center gap-1.5 p-1 bg-rose-500/10 border border-rose-500/20 rounded-full">
        {/* Botón Para Llevar - Ver pedidos */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            console.log('[DEBUG] Click Llevar - abriendo drawer');
            setActiveTab("llevar");
            setIsDrawerOpen(true);
            void refetch();
          }}
          className={cn(
            "h-8 px-2.5 rounded-full text-xs relative transition-all",
            pedidosLlevar.length > 0 
              ? "bg-amber-50 border-amber-300 hover:bg-amber-100" 
              : "bg-card/95"
          )}
        >
          <ShoppingBag className={cn(
            "w-3.5 h-3.5 mr-1.5",
            pedidosLlevar.length > 0 && "text-amber-600"
          )} />
          <span className={pedidosLlevar.length > 0 ? "text-amber-700" : ""}>
            Llevar
          </span>
          {pedidosLlevar.length > 0 && (
            <span className="ml-1.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
              {pedidosLlevar.length}
            </span>
          )}
        </Button>

        {/* Botón Delivery - Ver pedidos */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            console.log('[DEBUG] Click Delivery - abriendo drawer');
            setActiveTab("delivery");
            setIsDrawerOpen(true);
            void refetch();
          }}
          className={cn(
            "h-8 px-2.5 rounded-full text-xs relative transition-all",
            pedidosDelivery.length > 0 
              ? "bg-blue-50 border-blue-300 hover:bg-blue-100" 
              : "bg-card/95"
          )}
        >
          <Bike className={cn(
            "w-3.5 h-3.5 mr-1.5",
            pedidosDelivery.length > 0 && "text-blue-600"
          )} />
          <span className={pedidosDelivery.length > 0 ? "text-blue-700" : ""}>
            Delivery
          </span>
          {pedidosDelivery.length > 0 && (
            <span className="ml-1.5 min-w-[16px] h-4 px-1 rounded-full bg-blue-500 text-white text-[9px] font-bold flex items-center justify-center">
              {pedidosDelivery.length}
            </span>
          )}
        </Button>

        {/* Separador */}
        <div className="w-px h-5 bg-border mx-0.5" />

        {/* Botón Historial */}
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenHistorial}
          className={cn(
            "h-8 px-2.5 rounded-full text-xs relative transition-all",
            historialCount > 0
              ? "bg-violet-50 border-violet-300 hover:bg-violet-100"
              : "bg-card/95"
          )}
          title="Ver historial del día"
        >
          <History className={cn(
            "w-3.5 h-3.5 mr-1.5",
            historialCount > 0 && "text-violet-600"
          )} />
          <span className={historialCount > 0 ? "text-violet-700" : ""}>
            Historial
          </span>
          {historialCount > 0 && (
            <span className="ml-1.5 min-w-[16px] h-4 px-1 rounded-full bg-violet-500 text-white text-[9px] font-bold flex items-center justify-center">
              {historialCount}
            </span>
          )}
        </Button>

        {/* Separador */}
        <div className="w-px h-5 bg-border mx-0.5" />

        {/* Botón para crear nuevo pedido */}
        <Button
          variant="default"
          size="icon"
          onClick={() => onOpenCounterOrder("LLEVAR")}
          disabled={!hasOpenCashBox}
          className="h-7 w-7 rounded-full"
          title="Nuevo pedido"
        >
          <Plus className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* Badge flotante de total */}
      {totalActivos > 0 && (
        <div className="fixed top-16 right-4 z-50 bg-rose-500 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg animate-pulse">
          {totalActivos} pedidos activos
        </div>
      )}

      {/* Drawer de pedidos */}
      <PedidosActivosDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        pedidosLlevar={pedidosLlevar}
        pedidosDelivery={pedidosDelivery}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        loading={loading}
        onSelectPedido={onSelectPedido}
      />
    </>
  );
}

export const PedidosActivosButton = memo(PedidosActivosButtonComponent);
PedidosActivosButton.displayName = "PedidosActivosButton";
