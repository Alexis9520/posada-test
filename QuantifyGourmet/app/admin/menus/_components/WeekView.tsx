"use client";

import { addWeeks, format, isSameDay, isToday } from "date-fns";
import { es } from "date-fns/locale";
import { useMemo, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Loader2, Calendar } from "lucide-react";
import type { MenuResponse } from "@/lib/types/menus";
import { menuCoversDate, toYmd } from "@/lib/utils/date-utils";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { usePerformance } from "@/app/contexts/PerformanceContext";

type Props = {
  weekStart: Date;
  weekEnd: Date;
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
  onWeekChange: (d: Date) => void;
  menus: MenuResponse[];
  loading: boolean;
};

export function WeekView({ weekStart, weekEnd, selectedDate, onSelectDate, onWeekChange, menus, loading }: Props) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const { isPerformanceMode } = usePerformance();

  const days = useMemo(() => {
    const result: Date[] = [];
    for (let d = new Date(weekStart); d <= weekEnd; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
      result.push(d);
    }
    return result;
  }, [weekStart, weekEnd]);

  const weekLabel = `${format(weekStart, "d MMM", { locale: es })} - ${format(weekEnd, "d MMM", { locale: es })}`;

  // Auto-scroll to selected day in carousel
  useEffect(() => {
    if (!carouselRef.current) return;

    const selectedIndex = days.findIndex(d => isSameDay(d, selectedDate));
    if (selectedIndex === -1) return;

    const cardWidth = 280; // Width of each card
    const gap = 16; // Gap between cards (gap-4 = 1rem = 16px)
    const scrollPosition = selectedIndex * (cardWidth + gap);

    carouselRef.current.scrollTo({
      left: scrollPosition,
      behavior: 'smooth'
    });
  }, [selectedDate, days]);

  return (
    <div className="flex flex-col h-full bg-zinc-50/50 dark:bg-zinc-900/50">
      <div className="p-4 md:p-6 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 bg-white dark:bg-zinc-900/80 backdrop-blur-sm sticky top-0 z-10">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-1">Semana actual</div>
          <div className="text-xl md:text-2xl font-bold text-zinc-900 dark:text-zinc-100 capitalize font-display">
            {weekLabel}
          </div>
        </div>
        <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg p-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 hover:bg-white dark:hover:bg-zinc-700 rounded-md"
            onClick={() => onWeekChange(addWeeks(weekStart, -1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-3 text-xs font-medium hover:bg-white dark:hover:bg-zinc-700 rounded-md"
            onClick={() => onWeekChange(new Date())}
          >
            Hoy
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 hover:bg-white dark:hover:bg-zinc-700 rounded-md"
            onClick={() => onWeekChange(addWeeks(weekStart, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden p-4 md:p-6">
        {loading && menus.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-400 gap-3">
            {isPerformanceMode ? (
              <span className="text-orange-500 text-sm font-medium">Cargando...</span>
            ) : (
              <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
            )}
            <p className="text-sm font-medium">Cargando calendario...</p>
          </div>
        ) : (
          <>
            {/* Mobile/Tablet: Horizontal Carousel */}
            <div ref={carouselRef} className="xl:hidden overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-4 px-4">
              <div className="flex gap-4 pb-2">
                {days.map((d) => {
                  const dayMenus = menus.filter((m) => menuCoversDate(m, d));
                  const primaryMenu = dayMenus[0] ?? null;
                  const totalItems = dayMenus.reduce((sum, m) => sum + (m.items?.length || 0), 0);
                  const isSelected = isSameDay(d, selectedDate);
                  const isTodayDate = isToday(d);

                  // Status check
                  const status = primaryMenu?.estado || "VACIO";
                  const statusColors = {
                    ACTIVO: "bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-500/20",
                    BORRADOR: "bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-500/20",
                    FINALIZADO: "bg-orange-100 text-orange-500 border-orange-200 dark:bg-orange-900/30 dark:border-orange-700 dark:text-orange-400",
                    VACIO: "bg-transparent border-dashed border-orange-300 dark:border-orange-700 text-orange-400"
                  };

                  return (
                    <button
                      key={toYmd(d)}
                      onClick={() => onSelectDate(d)}
                      className={cn(
                        "relative group text-left rounded-2xl border p-4 min-h-[140px] flex flex-col justify-between snap-center shrink-0 w-[280px]",
                        !isPerformanceMode && "transition-all duration-200",
                        isSelected
                          ? "ring-2 ring-orange-500 border-transparent bg-white dark:bg-orange-950/20 shadow-xl shadow-orange-500/10 scale-[1.02] z-10"
                          : "bg-white dark:bg-orange-950/10 hover:border-orange-200 dark:hover:border-orange-800 hover:shadow-lg",
                        status === "VACIO" && !isSelected && "bg-orange-50/30 dark:bg-orange-950/5"
                      )}
                    >
                      <div className="flex justify-between items-start w-full">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className={cn(
                              "text-[10px] font-bold uppercase tracking-wider",
                              isSelected ? "text-orange-600 dark:text-orange-400" : "text-zinc-500"
                            )}>
                              {format(d, "EEEE", { locale: es })}
                            </span>
                            {isTodayDate && (
                              <span className="flex h-2 w-2 relative">
                                {!isPerformanceMode && (
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                                )}
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
                              </span>
                            )}
                          </div>
                          <div className={cn(
                            "text-3xl font-bold tracking-tight font-display",
                            isSelected ? "text-zinc-900 dark:text-white" : "text-zinc-700 dark:text-zinc-300",
                            status === "VACIO" && "text-zinc-400 dark:text-zinc-600"
                          )}>
                            {format(d, "dd")}
                          </div>
                        </div>

                        {primaryMenu ? (
                          <Badge variant="outline" className={cn("text-[10px] px-2 py-0.5 border", statusColors[status as keyof typeof statusColors])}>
                            {primaryMenu.estado}
                          </Badge>
                        ) : (
                          <div className="h-6 w-6 rounded-full border border-dashed border-orange-300 dark:border-orange-700 flex items-center justify-center text-orange-300">
                            <Calendar className="h-3 w-3" />
                          </div>
                        )}
                      </div>

                      <div className="mt-4 pt-4 border-t border-orange-100 dark:border-orange-900/50 w-full">
                        {primaryMenu ? (
                          <div>
                            <div className="text-sm font-semibold truncate text-zinc-800 dark:text-zinc-200">
                              {primaryMenu.nombre}
                            </div>
                            <div className="flex items-center gap-1 mt-1 text-xs text-orange-600 dark:text-orange-400">
                              <span className="font-medium text-orange-700 dark:text-orange-300">{totalItems}</span> platos asignados
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs text-orange-400 dark:text-orange-600 italic flex items-center gap-1.5">
                            <span>Sin planificación</span>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Desktop: Grid Layout */}
            <div className="hidden xl:grid grid-cols-4 gap-4">
              {days.map((d) => {
                const dayMenus = menus.filter((m) => menuCoversDate(m, d));
                const primaryMenu = dayMenus[0] ?? null;
                const totalItems = dayMenus.reduce((sum, m) => sum + (m.items?.length || 0), 0);
                const isSelected = isSameDay(d, selectedDate);
                const isTodayDate = isToday(d);

                // Status check
                const status = primaryMenu?.estado || "VACIO";
                const statusColors = {
                  ACTIVO: "bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-500/20",
                  BORRADOR: "bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-500/20",
                  FINALIZADO: "bg-orange-100 text-orange-500 border-orange-200 dark:bg-orange-900/30 dark:border-orange-700 dark:text-orange-400",
                  VACIO: "bg-transparent border-dashed border-orange-300 dark:border-orange-700 text-orange-400"
                };

                return (
                  <button
                    key={toYmd(d)}
                    onClick={() => onSelectDate(d)}
                    className={cn(
                      "relative group text-left rounded-2xl border p-4 min-h-[140px] flex flex-col justify-between",
                      !isPerformanceMode && "transition-all duration-200",
                      isSelected
                        ? "ring-2 ring-orange-500 border-transparent bg-white dark:bg-orange-950/20 shadow-xl shadow-orange-500/10 scale-[1.02] z-10"
                        : "bg-white dark:bg-orange-950/10 hover:border-orange-200 dark:hover:border-orange-800 hover:shadow-lg hover:-translate-y-1",
                      status === "VACIO" && !isSelected && "bg-orange-50/30 dark:bg-orange-950/5"
                    )}
                  >
                    <div className="flex justify-between items-start w-full">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={cn(
                            "text-[10px] font-bold uppercase tracking-wider",
                            isSelected ? "text-orange-600 dark:text-orange-400" : "text-zinc-500"
                          )}>
                            {format(d, "EEEE", { locale: es })}
                          </span>
                          {isTodayDate && (
                            <span className="flex h-2 w-2 relative">
                              {!isPerformanceMode && (
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                              )}
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
                            </span>
                          )}
                        </div>
                        <div className={cn(
                          "text-3xl font-bold tracking-tight font-display",
                          isSelected ? "text-zinc-900 dark:text-white" : "text-zinc-700 dark:text-zinc-300",
                          status === "VACIO" && "text-zinc-400 dark:text-zinc-600"
                        )}>
                          {format(d, "dd")}
                        </div>
                      </div>

                      {primaryMenu ? (
                        <Badge variant="outline" className={cn("text-[10px] px-2 py-0.5 border", statusColors[status as keyof typeof statusColors])}>
                          {primaryMenu.estado}
                        </Badge>
                      ) : (
                        <div className="h-6 w-6 rounded-full border border-dashed border-orange-300 dark:border-orange-700 flex items-center justify-center text-orange-300">
                          <Calendar className="h-3 w-3" />
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-4 border-t border-orange-100 dark:border-orange-900/50 w-full">
                      {primaryMenu ? (
                        <div>
                          <div className="text-sm font-semibold truncate text-zinc-800 dark:text-zinc-200">
                            {primaryMenu.nombre}
                          </div>
                          <div className="flex items-center gap-1 mt-1 text-xs text-orange-600 dark:text-orange-400">
                            <span className="font-medium text-orange-700 dark:text-orange-300">{totalItems}</span> platos asignados
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-orange-400 dark:text-orange-600 italic flex items-center gap-1.5">
                          <span>Sin planificación</span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
