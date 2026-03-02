"use client"

import { cn } from "@/lib/utils"

interface ProductItemData {
  id: string
  nombre: string
  vendidos: number
}

interface ProductItemProps {
  producto: ProductItemData
  index: number
  maxVendidos: number
}

export function ProductItem({ producto, index, maxVendidos }: ProductItemProps) {
  return (
    <div className="group">
      <div className="flex items-center justify-between mb-1.5 sm:mb-2 gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div
            className={cn(
              "w-7 h-7 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-xl flex items-center justify-center text-sm sm:text-base font-bold shadow-md shrink-0 text-white transition-transform duration-300 group-hover:scale-105",
              index === 0 ? "bg-gradient-to-br from-yellow-400 to-orange-500" :
                index === 1 ? "bg-gradient-to-br from-gray-300 to-gray-400" :
                  index === 2 ? "bg-gradient-to-br from-amber-600 to-amber-700" :
                    "bg-secondary text-foreground"
            )}
          >
            {index + 1}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-foreground text-xs sm:text-sm truncate">{producto.nombre}</p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="font-bold text-sm sm:text-base text-foreground">{producto.vendidos}</p>
          <p className="text-[10px] text-muted-foreground">vendidos</p>
        </div>
      </div>
      <div className="h-1.5 sm:h-2 bg-secondary rounded-full overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-700",
            index === 0 ? "bg-gradient-to-r from-orange-500 to-red-500" :
              index === 1 ? "bg-gradient-to-r from-gray-400 to-gray-500" :
                index === 2 ? "bg-gradient-to-r from-amber-500 to-orange-500" :
                  "bg-gradient-to-r from-primary to-primary/70"
          )}
          style={{ width: `${(producto.vendidos / maxVendidos) * 100}%` }}
        />
      </div>
    </div>
  )
}
