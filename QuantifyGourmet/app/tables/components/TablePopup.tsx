"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Clock, Receipt, Printer, Plus, Minus,
  Armchair, UtensilsCrossed, QrCode, Trash2,
  CheckCircle2, AlertCircle, Sparkles,
  Circle, Square, RectangleHorizontal, Minus as MinusIcon
} from "lucide-react";
import { FloorPlanObject, TableStatus, TableShape, STATUS_COLORS, STATUS_LABELS } from "@/app/tables/types/floorplan";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { usePerformance } from "@/app/contexts/PerformanceContext";

interface TablePopupProps {
  table: FloorPlanObject;
  position: { x: number; y: number };
  onClose: () => void;
  onStatusChange: (status: TableStatus) => void;
  onAddChairs: (count: number) => void;
  onPrintBill?: () => void;
  onAddOrder?: () => void;
  onViewOrder?: () => void; // NEW: Callback para abrir OrderDetailModal
  onDelete?: () => void;
  onChangeShape?: (shape: TableShape) => void; // NEW: Cambiar tipo de mesa
  isEditMode?: boolean;
  isCreatingOrder?: boolean;
  canAddOrder?: boolean;
  addOrderDisabledMessage?: string;
  quickReserveMode?: boolean;
}

export function TablePopup({
  table,
  position,
  onClose,
  onStatusChange,
  onAddChairs,
  onPrintBill,
  onAddOrder,
  onViewOrder,
  onDelete,
  onChangeShape,
  isEditMode = false,
  isCreatingOrder = false,
  canAddOrder = true,
  addOrderDisabledMessage,
  quickReserveMode = false,
}: TablePopupProps) {
  const status = table.status || "available";
  const colors = STATUS_COLORS[status];

  // Cerrar con Escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  // Cerrar al hacer click fuera
  useEffect(() => {
    // Flag para ignorar el primer click (el que abrió el popup)
    let ignoreFirstClick = true;

    const handleClickOutside = (e: MouseEvent) => {
      // Ignorar el primer click (delay para evitar cierre inmediato)
      if (ignoreFirstClick) {
        ignoreFirstClick = false;
        return;
      }

      const target = e.target as HTMLElement;
      if (!target.closest(".table-popup")) {
        onClose();
      }
    };

    // Delay más largo para asegurar que el evento de apertura ya pasó
    const timeoutId = setTimeout(() => {
      window.addEventListener("click", handleClickOutside);
    }, 300);

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener("click", handleClickOutside);
    };
  }, [onClose]);

  const StatusIcon = {
    available: CheckCircle2,
    occupied: AlertCircle,
    reserved: Clock,
    inactive: Sparkles,
  }[status];

  const { isPerformanceMode } = usePerformance();
  const hasOrder = status === "occupied";
  const isAvailable = status === "available" || status === "reserved";
  const canManageOrder = isAvailable || hasOrder;
  const isQuickReserveAvailable = quickReserveMode && status === "available" && !isEditMode;

  const PopupWrapper = isPerformanceMode ? "div" : motion.div;
  const popupAnimation = isPerformanceMode ? {} : {
    initial: { opacity: 0, scale: 0.9, y: 20 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.9, y: 20 },
    transition: { type: "spring", stiffness: 400, damping: 30 }
  };

  return (
    <PopupWrapper
      {...popupAnimation}
      className="table-popup"
      data-pos-x={position.x}
      data-pos-y={position.y}
    >
      <Card className={cn(
        "w-[320px] overflow-hidden bg-card/95",
        isPerformanceMode ? "border border-border shadow-md" : "border-border shadow-2xl backdrop-blur-sm"
      )}>
        {/* Header con gradiente según estado */}
        <CardHeader className={cn(
          "p-4 pb-3 relative overflow-hidden",
          colors.bg
        )}>
          {/* Background pattern - Disabled in performance mode */}
          {!isPerformanceMode && (
            <div className={cn(
              "absolute inset-0 opacity-20",
              "bg-[radial-gradient(circle_at_50%_120%,currentColor,transparent_70%)]"
            )} />
          )}

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isPerformanceMode ? (
                <div className={cn(
                  "w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg bg-white shadow-sm border border-border",
                  colors.text
                )}>
                  {table.label}
                </div>
              ) : (
                <motion.div
                  className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg bg-white shadow-lg",
                    colors.text
                  )}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {table.label}
                </motion.div>
              )}
              <div>
                <h3 className="font-bold text-foreground font-display text-lg leading-tight">
                  {table.label || "Mesa"}
                </h3>
                <Badge
                  variant="secondary"
                  className={cn(
                    "text-[10px] font-semibold uppercase tracking-wider mt-1",
                    colors.bg,
                    colors.text
                  )}
                >
                  <StatusIcon className="w-3 h-3 mr-1" />
                  {STATUS_LABELS[status]}
                </Badge>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-white/50"
              onClick={onClose}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-4 space-y-4">
          {/* MODO EDICIÓN: Solo configuración */}
          {isEditMode ? (
            <>
              {/* Capacidad - Habilitado en modo edición */}
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-xl">
                <div className="flex items-center gap-2 text-foreground">
                  <div className="w-8 h-8 rounded-lg bg-background flex items-center justify-center shadow-sm">
                    <Armchair className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm font-medium">Asientos</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-lg hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30"
                    onClick={() => onAddChairs(Math.max(1, (table.capacity || 0) - 1))}
                  >
                    <Minus className="w-3 h-3" />
                  </Button>
                  <span className="w-10 text-center font-bold text-foreground font-display text-lg">
                    {table.capacity || 0}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-lg hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30"
                    onClick={() => onAddChairs((table.capacity || 0) + 1)}
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
              </div>

              {/* Tipo de Mesa - Selector */}
              <div className="space-y-2">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Tipo de Mesa
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { shape: "round" as TableShape, icon: Circle, label: "Redonda" },
                    { shape: "square" as TableShape, icon: Square, label: "Cuadrada" },
                    { shape: "rectangle" as TableShape, icon: RectangleHorizontal, label: "Rectangular" },
                    { shape: "bar" as TableShape, icon: MinusIcon, label: "Barra" },
                  ].map(({ shape, icon: Icon, label }) => {
                    const isSelected = table.shape === shape;
                    return (
                      <Button
                        key={shape}
                        variant={isSelected ? "default" : "outline"}
                        size="sm"
                        className={cn(
                          "h-14 flex flex-col items-center gap-1 p-1 text-[9px]",
                          isSelected && "bg-primary text-primary-foreground"
                        )}
                        onClick={() => onChangeShape?.(shape)}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="truncate w-full text-center">{label}</span>
                      </Button>
                    );
                  })}
                </div>
              </div>

              {/* Info de configuración */}
              <div className="bg-blue-50 rounded-xl p-3 border border-blue-200">
                <p className="text-xs text-blue-700">
                  <strong>Modo Edición:</strong> Configura los asientos y el tipo de mesa.
                  Arrastra la mesa para moverla o arrástrala a la zona roja para eliminarla.
                </p>
              </div>

              {/* Acciones de edición */}
              <div className="grid grid-cols-1 gap-2">
                <Button
                  variant="outline"
                  className="gap-2 h-11 text-destructive hover:bg-destructive hover:text-destructive-foreground border-destructive/30"
                  onClick={() => {
                    if (confirm("¿Eliminar esta mesa?")) {
                      onDelete?.();
                    }
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                  Eliminar Mesa
                </Button>
              </div>
            </>
          ) : (
            <>
              {isQuickReserveAvailable ? (
                <>
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                    <p className="text-xs text-amber-800 font-medium">
                      Acciones rapidas para mesa libre
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      className="h-11 gap-2 border-amber-300 text-amber-700 hover:bg-amber-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        onStatusChange("reserved");
                        onClose();
                      }}
                    >
                      <Clock className="w-4 h-4" />
                      Reservar Mesa
                    </Button>
                    <Button
                      className="h-11 gap-2 bg-primary hover:bg-primary/90"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClose();
                        onAddOrder?.();
                      }}
                      disabled={isCreatingOrder || !canAddOrder}
                      title={!canAddOrder ? addOrderDisabledMessage : undefined}
                    >
                      <Plus className="w-4 h-4" />
                      Abrir Pedido
                    </Button>
                  </div>
                </>
              ) : (
                <>
              {/* MODO NORMAL: Opciones de pedido */}
              {/* Capacidad - Solo lectura */}
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-xl">
                <div className="flex items-center gap-2 text-foreground">
                  <div className="w-8 h-8 rounded-lg bg-background flex items-center justify-center shadow-sm">
                    <Armchair className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <span className="text-sm font-medium">Capacidad</span>
                </div>
                <span className="px-3 py-1 bg-background rounded-lg font-bold text-foreground font-display">
                  {table.capacity || 0} asientos
                </span>
              </div>

              {/* Información del pedido */}
              <AnimatePresence mode="wait">
                {hasOrder ? (
                  <motion.div
                    {...(!isPerformanceMode ? {
                      initial: { opacity: 0, height: 0 },
                      animate: { opacity: 1, height: "auto" },
                      exit: { opacity: 0, height: 0 }
                    } : {})}
                    className="space-y-3"
                  >
                    <Separator />

                    {/* Pedido actual */}
                    <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl p-3 border border-primary/20">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center">
                            <Receipt className="w-3.5 h-3.5 text-primary" />
                          </div>
                          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                            Pedido Actual
                          </span>
                        </div>
                        {table.pedidoActualCodigo && (
                          <Badge variant="outline" className="text-[10px] font-mono">
                            {table.pedidoActualCodigo}
                          </Badge>
                        )}
                      </div>

                      <div className="space-y-1 text-sm">
                        <div className="flex items-center gap-2 text-foreground">
                          <UtensilsCrossed className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="text-muted-foreground">Mesero:</span>
                          <span className="font-medium">Por asignar</span>
                        </div>
                        <div className="flex items-center gap-2 text-foreground">
                          <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="text-muted-foreground">Tiempo:</span>
                          <span className="font-medium">--:--</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    {...(!isPerformanceMode ? {
                      initial: { opacity: 0 },
                      animate: { opacity: 1 },
                      exit: { opacity: 0 }
                    } : {})}
                    className="text-center py-4 text-muted-foreground"
                  >
                    <div className="w-12 h-12 rounded-full bg-muted mx-auto mb-2 flex items-center justify-center">
                      <UtensilsCrossed className="w-5 h-5 opacity-50" />
                    </div>
                    <p className="text-sm">Sin pedido activo</p>
                  </motion.div>
                )}
              </AnimatePresence>

              <Separator />

              {/* Cambio de estado */}
              <div>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase mb-2 tracking-wider">
                  Cambiar Estado
                </p>
                <div className="grid grid-cols-3 gap-1">
                  {(["available", "occupied", "reserved"] as TableStatus[]).map((s) => {
                    const StatusButton = isPerformanceMode ? "button" : motion.button;
                    return (
                      <StatusButton
                        key={s}
                        {...(!isPerformanceMode ? {
                          whileHover: { scale: 1.05 },
                          whileTap: { scale: 0.95 }
                        } : {})}
                        onClick={(e) => {
                          e.stopPropagation();
                          onStatusChange(s);
                        }}
                        className={cn(
                          "flex flex-col items-center gap-1 p-2 rounded-xl border-2 transition-all",
                          STATUS_COLORS[s].border,
                          STATUS_COLORS[s].bg,
                          status === s
                            ? "ring-2 ring-offset-1 ring-primary"
                            : "opacity-40 hover:opacity-80",
                          isPerformanceMode && "transition-none hover:opacity-100"
                        )}
                      >
                        {s === "available" && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                        {s === "occupied" && <AlertCircle className="w-4 h-4 text-rose-600" />}
                        {s === "reserved" && <Clock className="w-4 h-4 text-amber-600" />}
                        <span className="text-[9px] font-medium uppercase">
                          {STATUS_LABELS[s].slice(0, 4)}
                        </span>
                      </StatusButton>
                    )
                  })}
                </div>
              </div>

              {/* Acciones principales */}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  className="gap-2 h-11"
                  onClick={onPrintBill}
                  disabled={!hasOrder}
                >
                  <Printer className="w-4 h-4" />
                  Imprimir
                </Button>
                <Button
                  className="gap-2 h-11 bg-primary hover:bg-primary/90 text-primary-foreground"
                  onClick={() => {
                    // Si la mesa tiene pedido activo, abrir OrderDetailModal
                    if (hasOrder && table.pedidoActualId && onViewOrder) {
                      onViewOrder();
                    } else if (onAddOrder) {
                      // Si no tiene pedido, abrir CatalogModal para crear nuevo
                      onAddOrder();
                    }
                  }}
                  disabled={!canManageOrder || isCreatingOrder || !canAddOrder}
                  title={!canAddOrder ? addOrderDisabledMessage : undefined}
                >
                  <Plus className="w-4 h-4" />
                  {isCreatingOrder ? "Abriendo..." : hasOrder ? "Ver Pedido" : "Agregar Pedido"}
                </Button>
              </div>

              {/* QR Code info */}
              {table.pedidoActualId && (
                <div className="flex items-center justify-center gap-2 text-[10px] text-muted-foreground pt-1">
                  <QrCode className="w-3 h-3" />
                  <span>Pedido vinculado: {table.pedidoActualId.slice(0, 8)}...</span>
                </div>
              )}
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </PopupWrapper>
  );
}
