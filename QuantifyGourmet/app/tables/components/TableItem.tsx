"use client";

import React, { memo, useCallback } from "react";
import { motion } from "framer-motion";
import { Users, Clock, AlertCircle, DollarSign, Sparkles, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { FloorPlanObject, TableStatus, STATUS_COLORS, STATUS_LABELS } from "@/app/tables/types/floorplan";
import { usePerformance } from "@/app/contexts/PerformanceContext";
import { useTheme } from "@/components/theme-provider";

interface TableItemProps {
  table: FloorPlanObject & { scale?: number };
  isSelected: boolean;
  isEditMode: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onTouchStart?: (e: React.TouchEvent) => void;
  onClick: (e: React.MouseEvent) => void;
  onStatusChange?: (status: TableStatus) => void;
}

// Componente memoizado para evitar re-renders innecesarios
function TableItemComponent({
  table,
  isSelected,
  isEditMode,
  onMouseDown,
  onTouchStart,
  onClick,
  onStatusChange,
}: TableItemProps) {
  const { isPerformanceMode } = usePerformance();
  const { theme: currentTheme } = useTheme();
  const isDark = currentTheme === "dark";
  const status = table.status || "available";
  const colors = STATUS_COLORS[status];

  // Callbacks estables para evitar re-renders del padre
  const handleStatusChange = useCallback((s: TableStatus) => {
    onStatusChange?.(s);
  }, [onStatusChange]);

  const shapeClasses = {
    round: "rounded-full",
    square: "rounded-2xl",
    rectangle: "rounded-2xl",
    bar: "rounded-xl",
  };

  const getShapeStyle = () => {
    // Usar variables CSS del tema para consistencia
    const baseGradient = isDark 
      ? "linear-gradient(145deg, hsl(var(--card)) 0%, hsl(var(--card)) 100%)"
      : "linear-gradient(145deg, #ffffff 0%, hsl(var(--background)) 100%)";
    
    if (table.shape === "bar") {
      return { 
        background: baseGradient,
        borderBottom: `4px solid hsl(var(--muted))`
      };
    }
    
    // Colores de estado con transparencia según el tema
    const statusGradient = isDark
      ? baseGradient
      : `linear-gradient(145deg, #ffffff 0%, ${status === "available" ? "#f0fdf4" : "#fff1f2"} 100%)`;
    
    return {
      background: statusGradient,
    };
  };

  const StatusIcon = {
    available: CheckCircle2,
    occupied: AlertCircle,
    reserved: Clock,
    paying: DollarSign,
    cleaning: Sparkles,
    inactive: CheckCircle2,
  }[status];

  // En modo performance O modo edición, usar div estático (evita animaciones de layout)
  const TableWrapper = (isPerformanceMode || isEditMode) ? "div" : motion.div;
  
  // Scale durante el drag para feedback visual
  const dragScale = table.scale || 1;

  // Props de animación condicionales
  // En modo performance o edición: SIN animaciones de Framer Motion
  const animationProps = (isPerformanceMode || isEditMode) ? {} : {
    initial: { opacity: 0 },
    animate: { 
      opacity: 1,
      zIndex: isSelected ? 10 : 1,
    },
    transition: { 
      type: "spring" as const, 
      stiffness: 400, 
      damping: 25,
    },
  };

  // Props estáticos para modo performance o edición
  const staticProps = (isPerformanceMode || isEditMode) ? {
    style: {
      transform: dragScale !== 1 ? `scale(${dragScale})` : undefined,
      zIndex: dragScale !== 1 ? 50 : (isSelected ? 10 : undefined),
    }
  } : {};

  return (
    <TableWrapper
      data-floor-object="true"
      {...animationProps}
      {...staticProps}
      className={cn(
        "absolute group will-change-transform",
        isEditMode ? "cursor-move" : "cursor-pointer",
        // En modo performance o edición: SIN transiciones CSS
        (isPerformanceMode || isEditMode) && "transition-none"
      )}
      style={{
        left: table.position.x,
        top: table.position.y,
        width: table.size.width,
        height: table.size.height,
        touchAction: "none",
        ...staticProps.style,
      }}
      onMouseDown={onMouseDown}
      onTouchStart={onTouchStart}
      onClick={onClick}
    >
      {/* Glow effect for occupied/paying - solo si no está en modo performance */}
      {!isPerformanceMode && (status === "occupied" || status === "paying") && (
        <motion.div
          className={cn(
            "absolute -inset-2 rounded-3xl opacity-30 blur-md pointer-events-none",
            status === "occupied" ? "bg-rose-500" : "bg-blue-500"
          )}
          animate={{
            opacity: [0.2, 0.4, 0.2],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      )}

      {/* Table body */}
      <div
        className={cn(
          "w-full h-full flex flex-col items-center justify-center relative",
          shapeClasses[table.shape || "square"],
          "border-2",
          colors.border,
          isSelected ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : "shadow-lg",
          // En modo performance: sombra estática, sin transiciones
          isPerformanceMode && "transition-none shadow-md"
        )}
        style={{
          ...getShapeStyle(),
          boxShadow: isSelected 
            ? isDark 
              ? `0 20px 50px rgba(255, 161, 66, 0.3), 0 8px 20px rgba(255, 161, 66, 0.2)`
              : `0 20px 50px hsl(var(--primary) / 0.25), 0 8px 20px hsl(var(--primary) / 0.2)`
            : isDark
              ? `0 8px 30px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.08)`
              : `0 8px 30px rgba(0, 0, 0, 0.08), 0 2px 8px rgba(0, 0, 0, 0.04)`,
        }}
      >
        {/* Gradient overlay - simplificado en modo performance */}
        <div 
          className={cn(
            "absolute inset-0 opacity-60 bg-gradient-to-br pointer-events-none",
            colors.gradient,
            shapeClasses[table.shape || "square"]
          )}
        />

        {/* Shine effect - eliminado en modo performance */}
        {!isPerformanceMode && (
          <div 
            className={cn(
              "absolute inset-0 opacity-40 pointer-events-none",
              shapeClasses[table.shape || "square"]
            )}
            style={{
              background: isDark 
                ? "linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 40%, transparent 60%, rgba(255,161,66,0.1) 100%)"
                : "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, transparent 40%, transparent 60%, hsl(var(--primary) / 0.08) 100%)"
            }}
          />
        )}

        {/* Content container - centrado con padding para evitar cortes */}
        <div className="flex flex-col items-center justify-center relative z-10 px-1 py-2 min-w-0">
          {/* Table number */}
          <span className={cn(
            "font-bold text-lg sm:text-xl font-display tracking-tight select-none leading-tight text-center",
            colors.text
          )}>
            {table.label || "M"}
          </span>
          
          {/* Capacity */}
          {table.capacity && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1 bg-white/60 px-2 py-0.5 rounded-full">
              <Users className="w-3 h-3 flex-shrink-0" />
              <span className="font-medium">{table.capacity}</span>
            </div>
          )}
        </div>

        {/* Status Badge - posicionado fuera del flujo, no afecta el centrado */}
        {isPerformanceMode ? (
          <div className="absolute -top-2 -right-2 z-20">
            <div className={cn(
              "relative flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 border-white shadow-md",
              colors.dot
            )}>
              <StatusIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white relative z-10" strokeWidth={2.5} />
            </div>
          </div>
        ) : (
          <motion.div 
            className="absolute -top-2 -right-2 z-20"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          >
            <div className={cn(
              "relative flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 border-white shadow-lg",
              colors.dot
            )}>
              {/* Ping animation - solo fuera de modo performance */}
              {(status === "occupied" || status === "paying") && (
                <span className={cn(
                  "absolute inline-flex h-full w-full rounded-full opacity-50",
                  colors.dot
                )}>
                  <span className="absolute inline-flex h-full w-full rounded-full animate-ping opacity-40 bg-inherit" />
                </span>
              )}
              <StatusIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white relative z-10" strokeWidth={2.5} />
            </div>
          </motion.div>
        )}


      </div>

      {/* Hover tooltip - solo si NO es modo performance y NO es edit mode */}
      {!isPerformanceMode && !isEditMode && (
        <motion.div 
          className="absolute left-1/2 -translate-x-1/2 bottom-full mb-3 opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none z-50"
          initial={{ y: 5, opacity: 0 }}
          whileHover={{ y: 0, opacity: 1 }}
        >
          <div className="bg-card text-card-foreground text-sm rounded-xl py-3 px-4 whitespace-nowrap shadow-xl border border-border/50 backdrop-blur-sm">
            <div className="font-bold text-base font-display">{table.label || "Mesa"}</div>
            <div className="text-muted-foreground text-xs mt-0.5 flex items-center gap-2">
              <span className={cn("w-2 h-2 rounded-full", colors.dot)} />
              {STATUS_LABELS[status]}
              {table.capacity && (
                <>
                  <span className="text-border">|</span>
                  <Users className="w-3 h-3" />
                  {table.capacity}
                </>
              )}
            </div>
            <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-card" />
          </div>
        </motion.div>
      )}

      {/* Quick status changer in edit mode - sin animación en modo performance */}
      {isEditMode && isSelected && (
        isPerformanceMode ? (
          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-4 flex gap-1.5 p-2 bg-card rounded-xl shadow-lg border border-border z-50">
            {(["available", "occupied", "reserved", "paying", "cleaning"] as TableStatus[]).map((s) => (
              <button
                key={s}
                onClick={(e) => {
                  e.stopPropagation();
                  handleStatusChange(s);
                }}
                className={cn(
                  "w-8 h-8 rounded-lg border-2 flex items-center justify-center",
                  STATUS_COLORS[s].border,
                  STATUS_COLORS[s].bg,
                  status === s 
                    ? "ring-2 ring-offset-1 ring-primary scale-110" 
                    : "opacity-50 hover:opacity-100"
                )}
                title={STATUS_LABELS[s]}
              >
                {s === "available" && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                {s === "occupied" && <AlertCircle className="w-4 h-4 text-rose-600" />}
                {s === "reserved" && <Clock className="w-4 h-4 text-amber-600" />}
                {s === "paying" && <DollarSign className="w-4 h-4 text-blue-600" />}
                {s === "cleaning" && <Sparkles className="w-4 h-4 text-slate-600" />}
              </button>
            ))}
          </div>
        ) : (
          <motion.div 
            className="absolute left-1/2 -translate-x-1/2 top-full mt-4 flex gap-1.5 p-2 bg-card rounded-xl shadow-xl border border-border z-50"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
          >
            {(["available", "occupied", "reserved", "paying", "cleaning"] as TableStatus[]).map((s) => (
              <button
                key={s}
                onClick={(e) => {
                  e.stopPropagation();
                  handleStatusChange(s);
                }}
                className={cn(
                  "w-8 h-8 rounded-lg border-2 transition-all duration-200 flex items-center justify-center",
                  STATUS_COLORS[s].border,
                  STATUS_COLORS[s].bg,
                  status === s 
                    ? "ring-2 ring-offset-1 ring-primary scale-110" 
                    : "opacity-50 hover:opacity-100 hover:scale-105"
                )}
                title={STATUS_LABELS[s]}
              >
                {s === "available" && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                {s === "occupied" && <AlertCircle className="w-4 h-4 text-rose-600" />}
                {s === "reserved" && <Clock className="w-4 h-4 text-amber-600" />}
                {s === "paying" && <DollarSign className="w-4 h-4 text-blue-600" />}
                {s === "cleaning" && <Sparkles className="w-4 h-4 text-slate-600" />}
              </button>
            ))}
          </motion.div>
        )
      )}
    </TableWrapper>
  );
}

// Exportar memoizado para evitar re-renders cuando el padre cambia
export const TableItem = memo(TableItemComponent);

// Nombre para React DevTools
TableItem.displayName = "TableItem";
