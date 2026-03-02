"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import type { ProductoResponse } from "@/lib/types/productos";
import { SafeImage } from "@/components/ui/safe-image";
import { cn } from "@/lib/utils";
import { GripVertical, Plus } from "lucide-react";
import { usePerformance } from "@/app/contexts/PerformanceContext";

function DraggableProduct({
  product,
  onAdd,
  disabled,
}: {
  product: ProductoResponse;
  onAdd?: (product: ProductoResponse) => void;
  disabled?: boolean;
}) {
  const { isPerformanceMode } = usePerformance();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: product.id,
    data: { product },
  });

  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-3 p-3 rounded-xl border bg-card select-none",
        !isPerformanceMode && "hover:border-primary/50 hover:shadow-sm transition-all",
        isDragging && "opacity-50 ring-2 ring-primary"
      )}
    >
      <button
        type="button"
        {...listeners}
        {...attributes}
        className={cn(
          "hidden xl:flex h-10 w-10 rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground touch-none items-center justify-center shrink-0 cursor-grab active:cursor-grabbing",
          disabled && "opacity-50 cursor-not-allowed"
        )}
        aria-label={`Arrastrar ${product.nombre}`}
        disabled={disabled}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {/* Imagen */}
      <div className={cn("w-12 h-12 rounded-lg flex items-center justify-center shrink-0 overflow-hidden", product.imagenUrl ? "bg-muted" : "bg-gray-100")}>
        {product.imagenUrl ? (
          <SafeImage src={product.imagenUrl} alt={product.nombre} className="w-full h-full object-cover" />
        ) : null}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <h3 className="font-medium text-sm truncate">{product.nombre}</h3>
        <p className="text-xs text-muted-foreground">
          {product.categoria} • S/ {product.precioVenta?.toFixed(2) || "0.00"}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onAdd?.(product)}
        disabled={disabled || !onAdd}
        className={cn(
          "h-10 px-3 rounded-lg border border-primary/30 bg-primary/10 text-primary text-xs font-semibold flex items-center gap-1.5 shrink-0",
          !isPerformanceMode && "hover:bg-primary/20 transition-colors",
          (disabled || !onAdd) && "opacity-50 cursor-not-allowed"
        )}
        aria-label={`Agregar ${product.nombre}`}
      >
        <Plus className="h-3.5 w-3.5" />
        Agregar
      </button>
    </div>
  );
}

export function ProductList({
  products,
  onAdd,
  disableAdd,
}: {
  products: ProductoResponse[];
  onAdd?: (product: ProductoResponse) => void;
  disableAdd?: boolean;
}) {
  if (products.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Package className="h-10 w-10 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No hay productos disponibles</p>
      </div>
    );
  }

  return (
      <div className="space-y-2">
        {products.map((product) => (
          <DraggableProduct key={product.id} product={product} onAdd={onAdd} disabled={disableAdd} />
        ))}
      </div>
  );
}
