"use client"

import { ElementType } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowUpRight, ArrowDownRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface KPICardData {
  id: string
  title: string
  value: number
  trend: number
  trendUp: boolean
  icon: ElementType
  prefix: string
  suffix: string
  decimals: number
  color: string
}

interface KPICardProps {
  data: KPICardData
}

export function KPICard({ data }: KPICardProps) {
  const Icon = data.icon

  return (
    <Card className="bg-card border-border shadow-card hover:shadow-card-hover transition-all duration-300 overflow-hidden group">
      <CardContent className="p-3 sm:p-4 lg:p-6 relative z-10">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] sm:text-xs lg:text-sm font-medium text-muted-foreground uppercase tracking-wide truncate">
              {data.title}
            </p>
            <h3 className="text-lg sm:text-xl lg:text-2xl xl:text-3xl font-bold text-foreground mt-1">
              {data.prefix}{data.value.toLocaleString("es-PE", {
                minimumFractionDigits: data.decimals,
                maximumFractionDigits: data.decimals
              })}{data.suffix}
            </h3>
            <div className="flex items-center gap-1 mt-1">
              <div className={cn(
                "flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold",
                data.trendUp ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
              )}>
                {data.trendUp ? (
                  <ArrowUpRight className="h-2.5 w-2.5" />
                ) : (
                  <ArrowDownRight className="h-2.5 w-2.5" />
                )}
                {data.trend}%
              </div>
              <span className="text-[10px] text-muted-foreground">vs ayer</span>
            </div>
          </div>

          <div className={cn(
            "p-2 rounded-xl bg-gradient-to-br shrink-0 transition-transform duration-300 group-hover:scale-110",
            data.color
          )}>
            <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-3 sm:mt-4 h-1 bg-secondary rounded-full overflow-hidden">
          <div
            className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-1000", data.color)}
            style={{ width: `${Math.min((data.value / (data.id === "ventas" ? 25000 : data.id === "ordenes" ? 500 : 100)) * 100, 100)}%` }}
          />
        </div>
      </CardContent>
    </Card>
  )
}
