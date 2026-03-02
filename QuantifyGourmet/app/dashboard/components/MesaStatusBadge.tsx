"use client"

import { cn } from "@/lib/utils"

interface MesaStatusBadgeProps {
  estado: "libre" | "ocupada" | "reservada"
  count: number
  total: number
}

const configs = {
  libre: {
    bg: "bg-emerald-500",
    text: "text-emerald-700",
    border: "border-emerald-200",
    bgLight: "bg-emerald-50",
    label: "Libres"
  },
  ocupada: {
    bg: "bg-orange-500",
    text: "text-orange-700",
    border: "border-orange-200",
    bgLight: "bg-orange-50",
    label: "Ocupadas"
  },
  reservada: {
    bg: "bg-amber-500",
    text: "text-amber-700",
    border: "border-amber-200",
    bgLight: "bg-amber-50",
    label: "Reservadas"
  },
}

export function MesaStatusBadge({ estado, count, total }: MesaStatusBadgeProps) {
  const config = configs[estado]
  const percentage = total > 0 ? (count / total) * 100 : 0

  return (
    <div
      className={cn(
        "flex flex-col p-2 sm:p-3 rounded-xl border-2 transition-all duration-300 hover:scale-[1.02]",
        config.bgLight,
        config.border
      )}
    >
      <div className="flex items-center justify-between mb-1.5 sm:mb-2 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className={cn("w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full shrink-0", config.bg)} />
          <span className={cn("text-xs sm:text-sm font-medium truncate", config.text)}>{config.label}</span>
        </div>
        <span className={cn("text-lg sm:text-xl lg:text-2xl font-bold shrink-0", config.text)}>{count}</span>
      </div>
      <div className="h-1.5 bg-white/50 rounded-full overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-700", config.bg)}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}
