"use client";

import { useEffect, useMemo } from "react";
import { useDroppable } from "@dnd-kit/core";
import { usePerformance } from "@/app/contexts/PerformanceContext";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { MenuItemResponse } from "@/lib/types/menus";
import { cn } from "@/lib/utils";
import { Plus, Package } from "lucide-react";
import { SortableMenuItem } from "./SortableMenuItem";

// Mapeo de categoría producto → sección menú
export const CATEGORIA_TO_SECCION: Record<string, string> = {
  SOPAS: "SOPAS",
  SEGUNDOS: "SEGUNDOS",
  POLLOS: "POLLOS",
  PARRILLAS: "PARRILLAS",
  CHAUFAS: "CHAUFA",
  COMBOS: "COMBOS",
  LICORES: "LICORES",
  REFRESCOS: "BEBIDAS",
  GASEOSAS: "BEBIDAS",
  MATES: "BEBIDAS",
};

// Orden de visualización de secciones (para agrupar items)
export const ORDEN_SECCIONES = [
  { id: "SOPAS", label: "🍲 Sopas", orden: 1 },
  { id: "ENTRADAS", label: "🥗 Entradas", orden: 2 },
  { id: "SEGUNDOS", label: "🍽️ Platos Principales", orden: 3 },
  { id: "PARRILLAS", label: "🥩 Parrillas", orden: 4 },
  { id: "POLLOS", label: "🍗 Pollos", orden: 5 },
  { id: "CHAUFA", label: "🍚 Chaufas", orden: 6 },
  { id: "COMBOS", label: "🍱 Combos", orden: 7 },
  { id: "BEBIDAS", label: "🥤 Bebidas", orden: 8 },
  { id: "LICORES", label: "🍷 Licores", orden: 9 },
  { id: "POSTRES", label: "🍰 Postres", orden: 10 },
];

type Props = {
  items: MenuItemResponse[];
  onToggleDisponible: (item: MenuItemResponse) => void;
  onUpdatePrecio: (item: MenuItemResponse, precio: number | null) => void;
  onDelete?: (item: MenuItemResponse) => void;
  allowDelete?: boolean;
  enableReorder?: boolean;
  isActive?: boolean;
  isOver?: boolean;
  highlightedItemId?: string | null;
  focusKey?: string | number;
};

export function MenuWorkspace({
  items,
  onToggleDisponible,
  onUpdatePrecio,
  onDelete,
  allowDelete = true,
  enableReorder = true,
  isActive = false,
  isOver: isOverProp = false,
  highlightedItemId = null,
  focusKey,
}: Props) {
  const { isPerformanceMode } = usePerformance();
  
  // Droppable único para toda el área
  const { setNodeRef, isOver } = useDroppable({
    id: "menu-drop-zone",
  });
  
  const isOverDropZone = isOver || isOverProp;

  // Agrupar items por sección y ordenar
  const itemsBySection = useMemo(() => {
    const grouped: Record<string, MenuItemResponse[]> = {};
    
    // Inicializar todas las secciones
    ORDEN_SECCIONES.forEach(sec => {
      grouped[sec.id] = [];
    });
    
    // Distribuir items en secciones según su sección asignada
    items.forEach(item => {
      const seccion = item.seccion || "SEGUNDOS";
      if (grouped[seccion]) {
        grouped[seccion].push(item);
      } else {
        // Si la sección no existe, poner en platos principales
        grouped["SEGUNDOS"].push(item);
      }
    });
    
    // Ordenar cada sección por ordenVisual
    Object.keys(grouped).forEach(seccion => {
      grouped[seccion].sort((a, b) => (a.ordenVisual || 0) - (b.ordenVisual || 0));
    });
    
    return grouped;
  }, [items]);

  // Solo mostrar secciones que tienen items
  const seccionesConItems = useMemo(() => {
    return ORDEN_SECCIONES.filter(sec => itemsBySection[sec.id]?.length > 0);
  }, [itemsBySection]);

  const totalItems = items.length;

  useEffect(() => {
    if (!highlightedItemId) return;

    const timeoutId = window.setTimeout(() => {
      const target = document.querySelector(`[data-menu-item-id="${highlightedItemId}"]`);
      if (target instanceof HTMLElement) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 120);

    return () => window.clearTimeout(timeoutId);
  }, [highlightedItemId, items, focusKey]);

  return (
    <div className="space-y-6">
      {/* Zona de Drop Grande y Única */}
      <div
        ref={setNodeRef}
        className={cn(
          "relative rounded-2xl border-2 border-dashed p-4 md:p-6 min-h-[180px] md:min-h-[180px]",
          isPerformanceMode ? "transition-none" : "transition-all",
          isOverDropZone
            ? "border-primary bg-primary/10 shadow-lg shadow-primary/20"
            : "border-muted-foreground/30 bg-muted/20 hover:border-muted-foreground/50"
        )}
      >
        {totalItems === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-8">
            <div className={cn(
              "w-16 h-16 rounded-full flex items-center justify-center mb-4",
          isPerformanceMode ? "transition-none" : "transition-all",
              isOverDropZone ? "bg-primary text-primary-foreground scale-110" : "bg-muted text-muted-foreground"
            )}>
              <Plus className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">
              {isOverDropZone ? "¡Suelta aquí!" : "Arrastra productos aquí"}
            </h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              {isOverDropZone 
                ? "Los productos se asignarán automáticamente a su categoría"
                : "Desde el panel izquierdo arrastra cualquier producto y se organizará automáticamente según su categoría"
              }
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header de la zona */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                <span className="font-semibold text-foreground">Items del Menú</span>
                <span className="text-sm text-muted-foreground">({totalItems})</span>
              </div>
              {isOverDropZone && (
                <span className={cn("text-sm font-medium text-primary", isPerformanceMode ? "" : "animate-pulse")}>
                  ¡Suelta para agregar!
                </span>
              )}
            </div>

            {/* Secciones con items (solo visual, no drop zones) */}
            {seccionesConItems.map((seccion) => (
              <div key={seccion.id} className="space-y-2">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                    {seccion.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    ({itemsBySection[seccion.id].length})
                  </span>
                </div>
                <div className="space-y-2">
                  {enableReorder ? (
                    <SortableContext
                      items={itemsBySection[seccion.id].map((item) => item.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      {itemsBySection[seccion.id].map((item) => (
                        <SortableMenuItem
                          key={item.id}
                          item={item}
                          onToggleDisponible={onToggleDisponible}
                          onUpdatePrecio={onUpdatePrecio}
                          onDelete={onDelete}
                          allowDelete={allowDelete}
                          isActive={isActive}
                          isHighlighted={highlightedItemId === item.id}
                        />
                      ))}
                    </SortableContext>
                  ) : (
                    itemsBySection[seccion.id].map((item) => (
                      <SortableMenuItem
                        key={item.id}
                        item={item}
                        onToggleDisponible={onToggleDisponible}
                        onUpdatePrecio={onUpdatePrecio}
                        onDelete={onDelete}
                        allowDelete={allowDelete}
                        isActive={isActive}
                        dragDisabled
                        isHighlighted={highlightedItemId === item.id}
                      />
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Hint cuando hay items */}
      {totalItems > 0 && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
          <span className="text-primary">💡</span>
          <span>
            Los productos se agrupan automáticamente por categoría. 
            Puedes reordenarlos arrastrándolos dentro de su grupo.
          </span>
        </div>
      )}
    </div>
  );
}
