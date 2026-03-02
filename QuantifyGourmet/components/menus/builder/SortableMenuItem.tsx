"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";
import type { MenuItemResponse } from "@/lib/types/menus";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { GripVertical, Trash2 } from "lucide-react";

type Props = {
  item: MenuItemResponse;
  onToggleDisponible: (item: MenuItemResponse) => void;
  onUpdatePrecio: (item: MenuItemResponse, precio: number | null) => void;
  onDelete?: (item: MenuItemResponse) => void;
  allowDelete?: boolean;
  dragDisabled?: boolean;
  isActive?: boolean;
  isHighlighted?: boolean;
};

export function SortableMenuItem({
  item,
  onToggleDisponible,
  onUpdatePrecio,
  onDelete,
  allowDelete = true,
  dragDisabled = false,
  isActive = false,
  isHighlighted = false,
}: Props) {
  void onToggleDisponible;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    disabled: dragDisabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const [showPrecioEspecial, setShowPrecioEspecial] = useState(!!item.precioEspecial);

  const handleDeleteClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onDelete) return;
    onDelete(item);
  };

  const stopPointerPropagation = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const handleTogglePrecio = (checked: boolean) => {
    setShowPrecioEspecial(checked);
    if (!checked) {
      onUpdatePrecio(item, null);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-menu-item-id={item.id}
      className={cn(
        "flex items-center gap-3 p-3 rounded-xl border bg-card transition-colors",
        isHighlighted && "ring-2 ring-emerald-500 border-emerald-300 bg-emerald-50/60",
        isDragging && "opacity-50 ring-2 ring-primary shadow-lg"
      )}
    >
      {/* Drag handle */}
      {dragDisabled ? (
        <div className="h-10 w-10 rounded-lg border border-border bg-muted/30 text-muted-foreground/60 flex items-center justify-center shrink-0">
          <GripVertical className="h-4 w-4" />
        </div>
      ) : (
        <div
          {...attributes}
          {...listeners}
          className="h-10 w-10 rounded-lg border border-border bg-background cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none select-none flex items-center justify-center"
          aria-label={`Reordenar ${item.productoNombre}`}
        >
          <GripVertical className="h-4 w-4" />
        </div>
      )}

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className="font-medium text-sm truncate">{item.productoNombre}</h4>
          {item.disponible ? (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-100 text-green-700 font-medium">
              DISPONIBLE
            </span>
          ) : (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-medium">
              AGOTADO
            </span>
          )}
          {isHighlighted && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-semibold">
              NUEVO
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Precio Normal: S/ {(item.precioBase || 0).toFixed(2)}
        </p>
      </div>

      {/* Precio especial */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground whitespace-nowrap">Precio Especial</span>
          <Switch
            checked={showPrecioEspecial}
            onCheckedChange={handleTogglePrecio}
            className="data-[state=checked]:bg-orange-500"
          />
        </div>

        {showPrecioEspecial && (
          <Input
            type="number"
            step="0.01"
            value={item.precioEspecial || ""}
            onChange={(e) => {
              const val = e.target.value === "" ? null : parseFloat(e.target.value);
              onUpdatePrecio(item, val);
            }}
            className="w-20 h-8 text-sm"
            placeholder="0.00"
          />
        )}

        {!showPrecioEspecial && (
          <span className="text-sm font-semibold w-16 text-right">
            S/ {(item.precioFinal || 0).toFixed(2)}
          </span>
        )}

        {/* Delete button - solo si no está activo */}
        {allowDelete && !isActive && onDelete && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-10 w-10 md:h-8 md:w-8 text-muted-foreground hover:text-destructive touch-manipulation"
            onPointerDown={stopPointerPropagation}
            onTouchStart={stopPointerPropagation}
            onClick={handleDeleteClick}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
