"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"

interface HeatmapCellProps {
  value: number
  max: number
  day: string
  hour: string
}

export function HeatmapCell({ value, max, day, hour }: HeatmapCellProps) {
  const [isHovered, setIsHovered] = useState(false)
  const intensity = max > 0 ? value / max : 0

  return (
    <div
      className={cn(
        "w-full h-6 sm:h-8 rounded-lg cursor-pointer relative transition-all duration-200",
        intensity > 0.8 ? "bg-gradient-to-br from-orange-500 to-red-500" :
        intensity > 0.6 ? "bg-gradient-to-br from-orange-400 to-orange-500" :
        intensity > 0.4 ? "bg-gradient-to-br from-amber-400 to-orange-400" :
        intensity > 0.2 ? "bg-gradient-to-br from-yellow-300 to-amber-300" :
        "bg-secondary"
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {isHovered && (
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-foreground text-background px-2 py-1 rounded-md text-xs font-medium whitespace-nowrap z-50 shadow-lg pointer-events-none">
          {day} {hour}: {Math.round(intensity * 100)}% ocupado
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-foreground rotate-45" />
        </div>
      )}
    </div>
  )
}
