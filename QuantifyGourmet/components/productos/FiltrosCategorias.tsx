"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { usePerformance } from "@/app/contexts/PerformanceContext";
import {
  Flame,
  Beef,
  Utensils,
  ConciergeBell,
  Soup,
  Wine,
  GlassWater,
  Coffee,
  IceCream,
  PackagePlus,
  LayoutGrid,
} from "lucide-react";

interface FiltrosCategoriasProps {
  categoriaActiva: string;
  onCategoriaChange: (categoria: string) => void;
  conteos: Record<string, number>;
  detalleConteos: Record<string, { total: number; activos: number; inactivos: number }>;
  loading?: boolean;
}

const categorias = [
  { id: "all", label: "Todo", icon: LayoutGrid, color: "text-foreground", bg: "bg-muted" },
  { id: "POLLOS", label: "Pollos", icon: Flame, color: "text-amber-700", bg: "bg-amber-100/80" },
  { id: "PARRILLAS", label: "Parrillas", icon: Beef, color: "text-red-700", bg: "bg-red-100/80" },
  { id: "SEGUNDOS", label: "Segundos", icon: ConciergeBell, color: "text-blue-700", bg: "bg-blue-100/80" },
  { id: "SOPAS", label: "Sopas", icon: Soup, color: "text-yellow-700", bg: "bg-yellow-100/80" },
  { id: "CHAUFAS", label: "Chaufas", icon: Utensils, color: "text-orange-700", bg: "bg-orange-100/80" },
  { id: "GASEOSAS", label: "Gaseosas", icon: GlassWater, color: "text-cyan-700", bg: "bg-cyan-100/80" },
  { id: "LICORES", label: "Licores", icon: Wine, color: "text-violet-700", bg: "bg-violet-100/80" },
  { id: "REFRESCOS", label: "Refrescos", icon: Coffee, color: "text-teal-700", bg: "bg-teal-100/80" },
  { id: "COMBOS", label: "Combos", icon: ConciergeBell, color: "text-pink-700", bg: "bg-pink-100/80" },
  { id: "MATES", label: "Mates", icon: IceCream, color: "text-indigo-700", bg: "bg-indigo-100/80" },
  { id: "EXTRAS", label: "Extras", icon: PackagePlus, color: "text-emerald-700", bg: "bg-emerald-100/80" },
];

const compactCount = (value: number) => (value > 99 ? "99+" : String(value));

export function FiltrosCategorias({
  categoriaActiva,
  onCategoriaChange,
  conteos,
  detalleConteos,
  loading = false,
}: FiltrosCategoriasProps) {
  const { isPerformanceMode } = usePerformance();
  const ButtonWrapper = isPerformanceMode ? "button" : motion.button;

  if (loading) {
    return (
      <div className="w-full overflow-x-auto pb-1">
        <div className="flex gap-2 snap-x snap-mandatory px-0.5">
          {Array.from({ length: categorias.length }).map((_, index) => (
            <div
              key={`skeleton-${index}`}
              className="flex-none min-w-[132px] sm:min-w-[144px] rounded-xl border border-border bg-card p-2 min-h-[78px] animate-pulse snap-start"
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div className="h-6 w-6 rounded-md bg-muted" />
                <div className="h-4 w-7 rounded-full bg-muted" />
              </div>
              <div className="h-3 w-20 rounded bg-muted" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="flex gap-2 snap-x snap-mandatory px-0.5">
        {categorias.map((cat) => {
          const isActive = categoriaActiva === cat.id;
          const count = conteos[cat.id] || 0;
          const detail = detalleConteos[cat.id] || { total: count, activos: 0, inactivos: 0 };
          const Icon = cat.icon;

          return (
            <ButtonWrapper
              key={cat.id}
              {...(!isPerformanceMode && {
                whileHover: { scale: 1.01 },
                whileTap: { scale: 0.99 },
              })}
              onClick={() => onCategoriaChange(cat.id)}
              title={`${cat.label}: ${detail.total} total, ${detail.activos} activos, ${detail.inactivos} inactivos`}
              className={cn(
                "flex-none min-w-[132px] sm:min-w-[144px] rounded-xl border text-left transition-all snap-start",
                "p-2 min-h-[70px]",
                isActive
                  ? "bg-primary text-primary-foreground border-primary shadow-md"
                  : "bg-card border-border hover:border-primary/50"
              )}
            >
              <div className="flex items-start justify-between gap-1.5 mb-1">
                <div
                  className={cn(
                    "h-6 w-6 rounded-md flex items-center justify-center",
                    isActive ? "bg-primary-foreground/20" : cat.bg
                  )}
                >
                  <Icon className={cn("h-3 w-3", isActive ? "text-primary-foreground" : cat.color)} />
                </div>
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-[10px] font-semibold",
                    isActive ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-foreground"
                  )}
                >
                  {compactCount(count)}
                </span>
              </div>

              <p className="text-[11px] sm:text-xs font-semibold leading-tight truncate">{cat.label}</p>
            </ButtonWrapper>
          );
        })}
      </div>
    </div>
  );
}
