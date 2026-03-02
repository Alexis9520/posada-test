"use client"

import { memo } from "react"
import { cn } from "@/lib/utils"
import { Users, CheckCircle, Clock, Layers } from "lucide-react"

interface StatsBarProps {
  available: number
  occupied: number
  reserved: number
  total: number
  className?: string
}

export const StatsBar = memo(function StatsBar({
  available,
  occupied,
  reserved,
  total,
  className,
}: StatsBarProps) {
  const stats = [
    {
      icon: CheckCircle,
      label: "Libres",
      value: available,
      color: "bg-emerald-100 border-emerald-200 text-emerald-700",
      iconBg: "bg-emerald-500",
    },
    {
      icon: Users,
      label: "Ocupadas",
      value: occupied,
      color: "bg-orange-100 border-orange-200 text-orange-700",
      iconBg: "bg-orange-500",
    },
    {
      icon: Clock,
      label: "Reservadas",
      value: reserved,
      color: "bg-amber-100 border-amber-200 text-amber-700",
      iconBg: "bg-amber-500",
    },
    {
      icon: Layers,
      label: "Total",
      value: total,
      color: "bg-blue-100 border-blue-200 text-blue-700",
      iconBg: "bg-blue-500",
    },
  ]

  return (
    <div className={cn("space-y-3", className)}>
      {/* Mobile: Horizontal scroll de stats compactos */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin lg:hidden">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={cn(
              "flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border",
              stat.color
            )}
          >
            <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center text-white", stat.iconBg)}>
              <stat.icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide opacity-80">{stat.label}</p>
              <p className="text-lg font-bold">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: Grid de stats */}
      <div className="hidden lg:grid grid-cols-2 gap-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={cn(
              "relative overflow-hidden rounded-xl p-3 border",
              stat.color
            )}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-white/80 flex items-center justify-center shadow-sm">
                  <stat.icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-medium opacity-80">{stat.label}</span>
              </div>
              <span className="text-xl font-bold">{stat.value}</span>
            </div>
          </div>
        ))}
      </div>

    </div>
  )
})
