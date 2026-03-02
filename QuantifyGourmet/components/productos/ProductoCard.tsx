"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { ElementType } from "react";
import { Edit2, Trash2, Flame, Beef, Soup, Wine, GlassWater, Utensils, ConciergeBell, IceCream, Coffee, DollarSign, RefreshCw, PackagePlus } from "lucide-react";
import { Producto, Categoria } from "@/hooks/useProductos";
import { SafeImage } from "@/components/ui/safe-image";
import { cn } from "@/lib/utils";
import { usePerformance } from "@/app/contexts/PerformanceContext";

const categoriaConfig: Record<Categoria, { icon: ElementType; color: string; bg: string; label: string }> = {
  POLLOS: { icon: Flame, color: "text-amber-600", bg: "bg-amber-50", label: "Pollos" },
  PARRILLAS: { icon: Beef, color: "text-red-600", bg: "bg-red-50", label: "Parrillas" },
  CHAUFAS: { icon: Utensils, color: "text-orange-600", bg: "bg-orange-50", label: "Chaufas" },
  SEGUNDOS: { icon: ConciergeBell, color: "text-blue-600", bg: "bg-blue-50", label: "Segundos" },
  SOPAS: { icon: Soup, color: "text-yellow-600", bg: "bg-yellow-50", label: "Sopas" },
  LICORES: { icon: Wine, color: "text-purple-600", bg: "bg-purple-50", label: "Licores" },
  GASEOSAS: { icon: GlassWater, color: "text-cyan-600", bg: "bg-cyan-50", label: "Gaseosas" },
  REFRESCOS: { icon: Coffee, color: "text-teal-600", bg: "bg-teal-50", label: "Refrescos" },
  COMBOS: { icon: ConciergeBell, color: "text-pink-600", bg: "bg-pink-50", label: "Combos" },
  MATES: { icon: IceCream, color: "text-indigo-600", bg: "bg-indigo-50", label: "Mates" },
  EXTRAS: { icon: PackagePlus, color: "text-emerald-600", bg: "bg-emerald-50", label: "Extras" },
};

interface ProductoCardProps {
  producto: Producto;
  onEdit: (producto: Producto) => void;
  onDelete: (id: string) => void;
  onCambiarPrecio?: (producto: Producto) => void;
  onReactivar?: (id: string) => void;
}

export function ProductoCard({ producto, onEdit, onDelete, onCambiarPrecio, onReactivar }: ProductoCardProps) {
  const config = categoriaConfig[producto.categoria] || { 
    icon: Utensils, 
    color: "text-gray-600", 
    bg: "bg-gray-50",
    label: producto.categoria 
  };
  const Icon = config.icon;
  const precioVenta = Number(producto.precioVenta ?? 0);
  const { isPerformanceMode } = usePerformance();
  const CardWrapper = isPerformanceMode ? "div" : motion.div;
  
  // Estado para carga de imagen
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  return (
    <CardWrapper
      {...(!isPerformanceMode && { 
        layout: true,
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, scale: 0.95 }
      })}
      className={cn(
        "group relative bg-card rounded-xl border shadow-sm overflow-hidden flex flex-col transition-all",
        producto.activo ? "border-border" : "border-border/50 opacity-70 grayscale"
      )}
    >
      {/* Imagen con lazy loading y transición suave */}
      <div className={cn("h-28 sm:h-32 lg:h-40 flex items-center justify-center relative overflow-hidden", config.bg)}>
        {producto.imagenUrl && !imageError ? (
          <>
            {/* Placeholder mientras carga */}
            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex flex-col items-center gap-2">
                  <Icon className={cn("h-8 w-8 sm:h-10 sm:w-10 opacity-40 animate-pulse", config.color)} />
                  <div className={cn("h-1.5 w-16 rounded-full overflow-hidden bg-gray-200")}>
                    <div className={cn("h-full w-full animate-[shimmer_1.5s_infinite]", config.bg.replace("50", "200"))} 
                         style={{ background: `linear-gradient(90deg, transparent 0%, currentColor 50%, transparent 100%)` }} />
                  </div>
                </div>
              </div>
            )}
            {/* Imagen con lazy loading */}
            <SafeImage
              src={producto.imagenUrl}
              alt={producto.nombre}
              loading="lazy"
              decoding="async"
              className={cn(
                "w-full h-full object-cover transition-all duration-500",
                imageLoaded ? "opacity-100 scale-100" : "opacity-0 scale-105",
                "group-hover:scale-110"
              )}
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageError(true)}
            />
          </>
        ) : (
          <div className="w-full h-full bg-gray-100" />
        )}
        
        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        
        {/* Badge Categoría */}
        <div className="absolute top-2 left-2">
          <span className={cn("px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold shadow-sm", config.bg, config.color)}>
            {config.label}
          </span>
        </div>
        
        {/* Badge Tipo */}
        <div className="absolute top-2 right-2">
          <span className="px-1.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-medium bg-black/60 text-white backdrop-blur-sm">
            {producto.tipo === "ELABORADO" ? "Elab." : producto.tipo === "BEBIDA" ? "Bebida" : "Combo"}
          </span>
        </div>

        {producto.esExtraSugerible && (
          <div className="absolute bottom-2 left-2">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
              Extra sugerido
            </span>
          </div>
        )}
        
        {/* Badge Estado (Inactivo) */}
        {!producto.activo && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <span className="px-2 py-1 rounded-full text-[10px] sm:text-xs font-bold bg-gray-900/80 text-white backdrop-blur-sm">
              INACTIVO
            </span>
          </div>
        )}
      </div>

      {/* Contenido */}
      <div className="p-3 sm:p-3.5 lg:p-4 flex flex-col flex-1">
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-foreground text-sm sm:text-base leading-tight mb-1.5 line-clamp-2">
            {producto.nombre}
          </h3>

          <div className="inline-flex items-baseline gap-1.5 rounded-lg border border-primary/20 bg-primary/10 px-2.5 py-1 mb-2">
            <span className="text-[10px] font-medium uppercase tracking-wide text-primary/75">Precio</span>
            <span className="text-base sm:text-lg font-extrabold text-primary leading-none">
              S/ {precioVenta.toFixed(2)}
            </span>
          </div>
          
          {producto.descripcion && (
            <p className="text-muted-foreground text-[11px] sm:text-xs line-clamp-2 mb-1.5 hidden sm:block">
              {producto.descripcion}
            </p>
          )}
          
          {producto.codigo && (
            <span className="text-[9px] sm:text-xs text-muted-foreground/70 font-mono hidden lg:inline">
              Código: {producto.codigo}
            </span>
          )}
        </div>

        {/* Footer */}
        <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-border">
          {producto.sedeCocinaNombre && (
            <p className="text-[10px] sm:text-xs text-muted-foreground truncate mb-2">
              {producto.sedeCocinaNombre}
            </p>
          )}

          <div className="overflow-hidden rounded-lg border border-border bg-muted/20">
            {/* Reactivar - solo si está inactivo */}
            {!producto.activo && onReactivar ? (
              <button
                onClick={() => onReactivar(producto.id)}
                className="w-full px-2.5 py-2 flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors"
                title="Reactivar producto"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reactivar
              </button>
            ) : (
              <div className="flex items-center">
                {producto.activo && onCambiarPrecio && (
                  <button
                    onClick={() => onCambiarPrecio(producto)}
                    className="flex-1 px-2 py-2 flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 border-r border-border transition-colors"
                    title="Cambiar precio"
                  >
                    <DollarSign className="h-3.5 w-3.5" />
                    Precio
                  </button>
                )}

                {producto.activo && (
                  <button
                    onClick={() => onEdit(producto)}
                    className="flex-1 px-2 py-2 flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-medium text-foreground bg-background hover:bg-accent border-r border-border transition-colors"
                    title="Editar producto"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    Editar
                  </button>
                )}

                {producto.activo && (
                  <button
                    onClick={() => onDelete(producto.id)}
                    className="flex-1 px-2 py-2 flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-medium text-destructive bg-destructive/5 hover:bg-destructive/10 transition-colors"
                    title="Eliminar producto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </CardWrapper>
  );
}
