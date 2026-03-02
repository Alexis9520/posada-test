"use client";

import { format, isToday } from "date-fns";
import { es } from "date-fns/locale";
import type { MenuResponse, MenuEstado } from "@/lib/types/menus";
import { cn } from "@/lib/utils";
import { FileEdit, CheckCircle2, Circle, CalendarDays } from "lucide-react";
import { usePerformance } from "@/app/contexts/PerformanceContext";

// === TIPOS ===
type Props = {
  date: Date;
  inMonth: boolean;
  selected: boolean;
  menus: MenuResponse[];
  onClick: () => void;
};

// === CONFIGURACIÓN DE ESTADOS ===
const ESTADO_CONFIG: Record<MenuEstado, {
  label: string;
  icon: React.ReactNode;
  cellClass: string;
  badgeClass: string;
  indicatorClass: string;
}> = {
  BORRADOR: {
    label: "Borrador",
    icon: <FileEdit className="h-3 w-3" />,
    cellClass: "border-amber-200/60 bg-amber-50/30 dark:bg-amber-950/10",
    badgeClass: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
    indicatorClass: "bg-amber-500",
  },
  ACTIVO: {
    label: "Activo",
    icon: <Circle className="h-3 w-3 fill-current" />,
    cellClass: "border-emerald-200/60 bg-emerald-50/30 dark:bg-emerald-950/10",
    badgeClass: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
    indicatorClass: "bg-emerald-500",
  },
  FINALIZADO: {
    label: "Finalizado",
    icon: <CheckCircle2 className="h-3 w-3" />,
    cellClass: "border-slate-200/60 bg-slate-50/30 dark:bg-slate-950/10",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-900/30 dark:text-slate-400 dark:border-slate-800",
    indicatorClass: "bg-slate-400",
  },
};

// === HELPERS ===
function getMenuEstado(menu: MenuResponse): MenuEstado {
  const estado = (menu.estado || "BORRADOR").toString().toUpperCase();
  if (estado === "ACTIVO") return "ACTIVO";
  if (estado === "FINALIZADO") return "FINALIZADO";
  return "BORRADOR";
}

function getPriorityEstado(menus: MenuResponse[]): MenuEstado | null {
  if (menus.length === 0) return null;
  // Prioridad: ACTIVO > BORRADOR > FINALIZADO
  const estados = menus.map(getMenuEstado);
  if (estados.includes("ACTIVO")) return "ACTIVO";
  if (estados.includes("BORRADOR")) return "BORRADOR";
  return "FINALIZADO";
}

// === COMPONENTE ===
export function DayCell({ date, inMonth, selected, menus, onClick }: Props) {
  const { isPerformanceMode } = usePerformance();
  const hasMenu = menus.length > 0;
  const priorityEstado = getPriorityEstado(menus);
  const estadoConfig = priorityEstado ? ESTADO_CONFIG[priorityEstado] : null;
  const isTodayDate = isToday(date);
  
  // Contar items totales del día
  const totalItems = menus.reduce((sum, m) => sum + (m.items?.length || 0), 0);
  
  // Contar por estado
  const counts = {
    ACTIVO: menus.filter(m => getMenuEstado(m) === "ACTIVO").length,
    BORRADOR: menus.filter(m => getMenuEstado(m) === "BORRADOR").length,
    FINALIZADO: menus.filter(m => getMenuEstado(m) === "FINALIZADO").length,
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        // Base styles
        "relative h-28 rounded-xl border p-2 text-left",
        isPerformanceMode ? "transition-none" : "transition-all duration-200",
        isPerformanceMode ? "" : "hover:shadow-md hover:scale-[1.02] active:scale-[0.98]",
        
        // Month visibility
        inMonth ? "opacity-100" : "opacity-40 grayscale-[0.3]",
        
        // Selection state
        selected && [
          "ring-2 ring-primary ring-offset-2 ring-offset-background",
          "shadow-lg shadow-primary/10",
        ],
        
        // Estado-based styling
        estadoConfig?.cellClass || "bg-card/40 border-border/60 hover:border-border",
        
        // Today highlight (solo si no está seleccionado)
        !selected && isTodayDate && "ring-1 ring-primary/30 bg-primary/5",
      )}
    >
      {/* Indicador de punto de estado (esquina superior derecha) */}
      {estadoConfig && (
        <div 
          className={cn(
            "absolute top-2 right-2 w-2 h-2 rounded-full",
            estadoConfig.indicatorClass
          )} 
        />
      )}

      {/* Header del día */}
      <div className="flex items-start justify-between">
        <div className={cn(
          "text-sm font-bold",
          isPerformanceMode ? "" : "transition-colors",
          inMonth ? "text-foreground" : "text-muted-foreground",
          isTodayDate && !selected && "text-primary",
          selected && "text-primary"
        )}>
          {format(date, "d", { locale: es })}
        </div>
      </div>

      {/* Contenido del día */}
      <div className="mt-2 space-y-1.5">
        {hasMenu ? (
          <>
            {/* Nombre del primer menú */}
            <div className="text-xs font-medium text-foreground line-clamp-1 leading-tight">
              {menus[0]?.nombre || "Menú sin nombre"}
            </div>
            
            {/* Estado badge principal */}
            {estadoConfig && (
              <div className={cn(
                "inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md",
                estadoConfig.badgeClass
              )}>
                {estadoConfig.label}
              </div>
            )}
            
            {/* Contador de items o resumen de estados */}
            <div className="flex items-center gap-1.5 mt-1">
              {totalItems > 0 && (
                <span className="text-[10px] text-muted-foreground">
                  {totalItems} item{totalItems > 1 ? "s" : ""}
                </span>
              )}
              
              {/* Indicadores de estado múltiple */}
              {menus.length > 1 && (
                <div className="flex items-center gap-0.5">
                  {counts.ACTIVO > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title={`${counts.ACTIVO} Activo(s)`} />
                  )}
                  {counts.BORRADOR > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" title={`${counts.BORRADOR} Borrador(es)`} />
                  )}
                  {counts.FINALIZADO > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400" title={`${counts.FINALIZADO} Finalizado(s)`} />
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Estado vacío */
          <div className="h-full flex flex-col justify-center">
            <span className="text-xs text-muted-foreground/60 italic">
              Sin menú
            </span>
            {inMonth && (
              <span className="text-[10px] text-muted-foreground/40 mt-0.5">
                Click para crear
              </span>
            )}
          </div>
        )}
      </div>

      {/* Icono de hoy */}
      {isTodayDate && (
        <div className="absolute bottom-1.5 right-1.5">
          <CalendarDays className="h-3.5 w-3.5 text-primary/60" />
        </div>
      )}
    </button>
  );
}

// === COMPONENTE DE LEYENDA ===
export function CalendarLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs">
      <span className="text-muted-foreground font-medium">Estados:</span>
      {(Object.keys(ESTADO_CONFIG) as MenuEstado[]).map((estado) => (
        <div key={estado} className="flex items-center gap-1.5">
          <span className={cn(
            "w-2.5 h-2.5 rounded-full",
            ESTADO_CONFIG[estado].indicatorClass
          )} />
          <span className="text-muted-foreground">{ESTADO_CONFIG[estado].label}</span>
        </div>
      ))}
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full ring-1 ring-primary/50" />
        <span className="text-muted-foreground">Hoy</span>
      </div>
    </div>
  );
}
