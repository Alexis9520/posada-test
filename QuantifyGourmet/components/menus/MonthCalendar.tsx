"use client";

import { addMonths, format, isSameDay, isSameMonth } from "date-fns";
import { es } from "date-fns/locale";
import type { MenuResponse } from "@/lib/types/menus";
import { menuCoversDate, toYmd } from "@/lib/utils/date-utils";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Loader2, Keyboard } from "lucide-react";
import { DayCell, CalendarLegend } from "@/components/menus/DayCell";
import { useState } from "react";
import { usePerformance } from "@/app/contexts/PerformanceContext";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type Props = {
  month: Date;
  onMonthChange: (d: Date) => void;
  grid: { start: Date; end: Date };
  menus: MenuResponse[];
  loading: boolean;
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
};

export function MonthCalendar({ month, onMonthChange, grid, menus, loading, selectedDate, onSelectDate }: Props) {
  const { isPerformanceMode } = usePerformance();
  
  const days: Date[] = [];
  for (let d = grid.start; d <= grid.end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    days.push(d);
  }

  const weekDays = ["LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO", "DOMINGO"];

  const [showShortcuts, setShowShortcuts] = useState(false);

  return (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-border/50 bg-card flex items-center justify-between">
        <div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider font-medium">{loading ? "Cargando..." : `${menus.length} menú(s) en el mes`}</div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => onMonthChange(addMonths(month, -1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          
          <div className="px-4 py-2 bg-muted/50 rounded-lg min-w-[140px] text-center">
            <span className="text-sm font-semibold text-foreground capitalize">
              {format(month, "MMMM yyyy", { locale: es })}
            </span>
          </div>
          
          <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => onMonthChange(addMonths(month, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          
          <Button 
            size="sm" 
            className="h-9 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold ml-2"
            onClick={() => onMonthChange(new Date())}
          >
            Hoy
          </Button>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-muted-foreground ml-1"
                  onClick={() => setShowShortcuts(!showShortcuts)}
                >
                  <Keyboard className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p className="text-xs">Atajos de teclado</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* Panel de atajos de teclado */}
      {showShortcuts && (
        <div className="px-5 py-3 bg-muted/30 border-b border-border/50">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <span className="font-medium">Atajos:</span>
            <span><kbd className="px-1.5 py-0.5 bg-background rounded border">Ctrl+N</kbd> Nuevo</span>
            <span><kbd className="px-1.5 py-0.5 bg-background rounded border">Ctrl+D</kbd> Duplicar ayer</span>
            <span><kbd className="px-1.5 py-0.5 bg-background rounded border">Ctrl+P</kbd> Publicar</span>
            <span><kbd className="px-1.5 py-0.5 bg-background rounded border">←→</kbd> Navegar</span>
            <span><kbd className="px-1.5 py-0.5 bg-background rounded border">Esc</kbd> Cerrar</span>
          </div>
        </div>
      )}

      <div className="px-5 pt-4">
        <div className="grid grid-cols-7 gap-2 text-[11px] font-semibold text-muted-foreground tracking-wider">
          {weekDays.map((w) => (
            <div key={w} className="text-center py-2">
              {w}
            </div>
          ))}
        </div>
      </div>

      <div className="p-5 pt-3 flex-1 overflow-auto">
        {loading && menus.length === 0 ? (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            {isPerformanceMode ? (
              <span>Cargando...</span>
            ) : (
              <>
                <Loader2 className="h-5 w-5 animate-spin mr-2" /> Cargando…
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-2">
            {days.map((d) => {
              const dayMenus = menus.filter((m) => menuCoversDate(m, d));
              return (
                <DayCell
                  key={toYmd(d)}
                  date={d}
                  inMonth={isSameMonth(d, month)}
                  selected={isSameDay(d, selectedDate)}
                  menus={dayMenus}
                  onClick={() => onSelectDate(d)}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Footer con leyenda */}
      <div className="px-5 py-3 border-t border-border/50 bg-muted/20">
        <CalendarLegend />
      </div>
    </div>
  );
}
