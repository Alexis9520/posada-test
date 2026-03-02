"use client"

import { Armchair, Circle, Minus, Plus, RectangleHorizontal, Square, Trash2 } from "lucide-react"
import type { ElementType } from "react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { FloorPlanObject, TableShape } from "@/app/tables/types/floorplan"

interface EditTableSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  table: FloorPlanObject | null
  onCapacityChange: (capacity: number) => void
  onShapeChange: (shape: TableShape) => void
  onDelete: () => void
}

const SHAPES: { shape: TableShape; label: string; icon: ElementType }[] = [
  { shape: "round", label: "Redonda", icon: Circle },
  { shape: "square", label: "Cuadrada", icon: Square },
  { shape: "rectangle", label: "Rectangular", icon: RectangleHorizontal },
]

export function EditTableSheet({
  open,
  onOpenChange,
  table,
  onCapacityChange,
  onShapeChange,
  onDelete,
}: EditTableSheetProps) {
  if (!table) return null

  const currentCapacity = Math.max(1, table.capacity ?? 4)
  const currentShape = table.shape ?? "square"

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="sm:max-w-md mx-auto rounded-t-2xl">
        <SheetHeader className="text-left pb-4">
          <SheetTitle className="text-xl">Editar {table.label || "Mesa"}</SheetTitle>
          <SheetDescription>
            Ajusta sillas y forma. Arrastra la mesa para moverla.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 pb-6">
          <div className="rounded-xl border border-border bg-muted/30 p-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
              Sillas
            </p>
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                <Armchair className="w-4 h-4 text-primary" />
                Capacidad
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-9 w-9"
                  onClick={() => onCapacityChange(Math.max(1, currentCapacity - 1))}
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <span className="w-10 text-center text-lg font-bold">{currentCapacity}</span>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-9 w-9"
                  onClick={() => onCapacityChange(currentCapacity + 1)}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-muted/30 p-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
              Forma de mesa
            </p>
            <div className="grid grid-cols-3 gap-2">
              {SHAPES.map(({ shape, label, icon: Icon }) => (
                <button
                  key={shape}
                  type="button"
                  className={cn(
                    "h-16 rounded-xl border transition-colors flex flex-col items-center justify-center gap-1 text-[11px] font-medium",
                    currentShape === shape
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-primary/50"
                  )}
                  onClick={() => onShapeChange(shape)}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <Button
            type="button"
            variant="destructive"
            className="w-full gap-2"
            onClick={() => {
              onDelete()
              onOpenChange(false)
            }}
          >
            <Trash2 className="w-4 h-4" />
            Eliminar mesa
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
