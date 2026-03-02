"use client"

import { motion } from "framer-motion"
import { ShoppingCart, DollarSign, LogIn, Calendar } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import type { ProfileStats as ProfileStatsType } from "../types/perfil.types"
import { cn } from "@/lib/utils"

interface ProfileStatsProps {
  stats: ProfileStatsType
  isPerformanceMode?: boolean
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
  }).format(amount)
}

export function ProfileStats({ stats, isPerformanceMode = false }: ProfileStatsProps) {
  const ContainerWrapper = isPerformanceMode ? "div" : motion.div
  const ItemWrapper = isPerformanceMode ? "div" : motion.div

  const items = [
    {
      icon: ShoppingCart,
      label: "Pedidos Atendidos",
      value: stats.totalOrders || 0,
      color: "text-blue-600",
      bgColor: "bg-blue-100",
    },
    {
      icon: DollarSign,
      label: "Ventas Totales",
      value: formatCurrency(stats.totalSales || 0),
      color: "text-green-600",
      bgColor: "bg-green-100",
    },
    {
      icon: LogIn,
      label: "Sesiones",
      value: stats.sessionsCount || 0,
      color: "text-purple-600",
      bgColor: "bg-purple-100",
    },
    {
      icon: Calendar,
      label: "Miembro Desde",
      value: stats.memberSince || "-",
      color: "text-orange-600",
      bgColor: "bg-orange-100",
    },
  ]

  return (
    <ContainerWrapper
      {...(!isPerformanceMode && {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.3 }
      })}
      className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
    >
      {items.map((item, index) => (
        <ItemWrapper
          key={item.label}
          {...(!isPerformanceMode && {
            initial: { opacity: 0, y: 20 },
            animate: { opacity: 1, y: 0 },
            transition: { delay: index * 0.1 }
          })}
        >
          <Card className={cn(
            "border-border shadow-card",
            !isPerformanceMode && "hover:shadow-card-hover transition-shadow"
          )}>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className={`p-2.5 sm:p-3 rounded-xl ${item.bgColor}`}>
                  <item.icon className={`h-4 w-4 sm:h-5 sm:w-5 ${item.color}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-muted-foreground text-xs sm:text-sm truncate">{item.label}</p>
                  <p className="text-lg sm:text-2xl font-bold text-foreground truncate">{item.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </ItemWrapper>
      ))}
    </ContainerWrapper>
  )
}
