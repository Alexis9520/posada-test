"use client";

import type { ProductoResponse } from "@/lib/types/productos";
import type { MenuItemResponse } from "@/lib/types/menus";
import { SafeImage } from "@/components/ui/safe-image";
import { cn } from "@/lib/utils";

export function DragOverlayContent({ item }: { item: ProductoResponse | MenuItemResponse }) {
  // Es un producto
  if ("categoria" in item) {
    const product = item as ProductoResponse;
    return (
      <div className="flex items-center gap-3 p-3 rounded-xl border bg-card shadow-xl opacity-90 scale-105">
        <div className={cn("w-12 h-12 rounded-lg flex items-center justify-center shrink-0", product.imagenUrl ? "bg-muted" : "bg-gray-100")}>
          {product.imagenUrl ? (
            <SafeImage src={product.imagenUrl} alt={product.nombre} className="w-full h-full object-cover" />
          ) : null}
        </div>
        <div>
          <h3 className="font-medium text-sm">{product.nombre}</h3>
          <p className="text-xs text-muted-foreground">
            {product.categoria} • S/ {product.precioVenta?.toFixed(2) || "0.00"}
          </p>
        </div>
      </div>
    );
  }

  // Es un menu item
  const menuItem = item as MenuItemResponse;
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl border bg-card shadow-xl opacity-90 scale-105">
      <div className="w-8 h-8 rounded bg-muted flex items-center justify-center">
        <Package className="h-4 w-4 text-muted-foreground" />
      </div>
      <div>
        <h4 className="font-medium text-sm">{menuItem.productoNombre}</h4>
        <p className="text-xs text-muted-foreground">
          S/ {(menuItem.precioFinal || 0).toFixed(2)}
        </p>
      </div>
    </div>
  );
}
