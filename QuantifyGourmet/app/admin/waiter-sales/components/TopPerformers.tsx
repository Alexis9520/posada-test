"use client"

import { motion } from "framer-motion"
import { Trophy, TrendingUp, TrendingDown, Minus } from "lucide-react"
import { cn } from "@/lib/utils"
import type { WaiterRankingItem } from "../types/waiter.types"

interface TopPerformersProps {
  ranking: WaiterRankingItem[]
  onSelectWaiter: (mozoId: string) => void
  selectedId?: string | null
}

export function TopPerformers({ ranking, onSelectWaiter, selectedId }: TopPerformersProps) {
  const top3 = ranking.slice(0, 3)
  
  const getMedalColor = (pos: number) => {
    if (pos === 1) return "from-yellow-400 to-yellow-600"
    if (pos === 2) return "from-gray-300 to-gray-500"
    return "from-amber-600 to-amber-800"
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {top3.map((waiter, index) => (
        <motion.button
          key={waiter.mozoId}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          whileHover={{ scale: 1.02, y: -4 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onSelectWaiter(waiter.mozoId)}
          className={cn(
            "relative p-5 rounded-xl border-2 text-left transition-all overflow-hidden",
            selectedId === waiter.mozoId
              ? "border-primary bg-primary/5 shadow-lg shadow-primary/10"
              : "border-border bg-card hover:border-primary/30 hover:shadow-md"
          )}
        >
          {/* Medal */}
          <div className={cn(
            "absolute -right-2 -top-2 w-12 h-12 rounded-full bg-gradient-to-br flex items-center justify-center text-white font-bold shadow-lg",
            getMedalColor(waiter.posicion)
          )}>
            {waiter.posicion === 1 && <Trophy className="h-5 w-5" />}
            {waiter.posicion === 2 && "2"}
            {waiter.posicion === 3 && "3"}
          </div>

          {/* Content */}
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-orange-500 flex items-center justify-center text-white font-bold text-lg shadow-md">
              {waiter.mozoAvatar}
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-foreground truncate">{waiter.mozoNombre}</h3>
              <p className="text-2xl font-bold text-primary mt-1">
                S/ {waiter.totalVentas.toFixed(2)}
              </p>
              
              <div className="flex items-center gap-3 mt-2 text-xs">
                <span className="text-muted-foreground">
                  {waiter.cantidadPedidos} pedidos
                </span>
                
                {/* Tendencia */}
                {waiter.tendencia === "up" && (
                  <span className="flex items-center gap-0.5 text-green-600">
                    <TrendingUp className="h-3 w-3" />
                    +{waiter.cambioPorcentaje}%
                  </span>
                )}
                {waiter.tendencia === "down" && (
                  <span className="flex items-center gap-0.5 text-red-500">
                    <TrendingDown className="h-3 w-3" />
                    -{waiter.cambioPorcentaje}%
                  </span>
                )}
                {waiter.tendencia === "same" && (
                  <span className="flex items-center gap-0.5 text-muted-foreground">
                    <Minus className="h-3 w-3" />
                    0%
                  </span>
                )}
              </div>
            </div>
          </div>
        </motion.button>
      ))}
    </div>
  )
}
