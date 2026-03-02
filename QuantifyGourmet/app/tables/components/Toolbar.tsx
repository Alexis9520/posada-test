"use client"

import { memo } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Edit3,
  Save,
  X,
  Grid3X3,
  PackageOpen,
  Bike,
  History,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface ToolbarProps {
  isEditMode: boolean
  showGrid: boolean
  hasDraftChanges: boolean
  isSaving: boolean
  onToggleEditMode: () => void
  onSaveLayout: () => void
  onCancelEdit: () => void
  onToggleGrid: () => void
  onOpenLlevar: () => void
  onOpenDelivery: () => void
  onOpenPedidosActivos: () => void
  pedidosLlevarCount?: number
  pedidosDeliveryCount?: number
  canEdit?: boolean
  sedeTipo?: string | null
}

export const Toolbar = memo(function Toolbar({
  isEditMode,
  showGrid,
  hasDraftChanges,
  isSaving,
  onToggleEditMode,
  onSaveLayout,
  onCancelEdit,
  onToggleGrid,
  onOpenLlevar,
  onOpenDelivery,
  onOpenPedidosActivos,
  pedidosLlevarCount = 0,
  pedidosDeliveryCount = 0,
  canEdit = true,
  sedeTipo,
}: ToolbarProps) {
  // Ocultar botón Delivery para sedes de tipo POLLERIA y RESTAURANTE
  const showDeliveryButton = sedeTipo !== "POLLERIA" && sedeTipo !== "RESTAURANTE"
  return (
    <div className="flex flex-col gap-2">
      {/* Modo Normal - Acciones principales */}
      {!isEditMode ? (
        <>
          {/* Mobile: Botones compactos en scroll horizontal */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin lg:hidden">
            {canEdit && (
              <Button
                variant="outline"
                size="sm"
                onClick={onToggleEditMode}
                className="flex-shrink-0 gap-2"
              >
                <Edit3 className="w-4 h-4" />
                Editar
              </Button>
            )}
            
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenLlevar}
              className="flex-shrink-0 gap-2"
            >
              <PackageOpen className="w-4 h-4" />
              Para Llevar
              {pedidosLlevarCount > 0 && (
                <Badge variant="secondary" className="ml-1 h-5 px-1.5">{pedidosLlevarCount}</Badge>
              )}
            </Button>
            
            {showDeliveryButton && (
              <Button
                variant="outline"
                size="sm"
                onClick={onOpenDelivery}
                className="flex-shrink-0 gap-2"
              >
                <Bike className="w-4 h-4" />
                Delivery
                {pedidosDeliveryCount > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5">{pedidosDeliveryCount}</Badge>
                )}
              </Button>
            )}
            
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenPedidosActivos}
              className="flex-shrink-0 gap-2"
            >
              <History className="w-4 h-4" />
              Historial
            </Button>
          </div>

          {/* Desktop: Botones full */}
          <div className="hidden lg:flex flex-col gap-2">
            {canEdit && (
              <Button
                variant="outline"
                onClick={onToggleEditMode}
                className="w-full justify-start gap-2"
              >
                <Edit3 className="w-4 h-4" />
                Editar Plano
              </Button>
            )}
            
            <div className={cn("grid gap-2", showDeliveryButton ? "grid-cols-2" : "grid-cols-1")}>
              <Button
                variant="outline"
                onClick={onOpenLlevar}
                className="justify-start gap-2"
              >
                <PackageOpen className="w-4 h-4" />
                Para Llevar
                {pedidosLlevarCount > 0 && (
                  <Badge variant="secondary" className="ml-auto h-5 px-1.5">{pedidosLlevarCount}</Badge>
                )}
              </Button>
              
              {showDeliveryButton && (
                <Button
                  variant="outline"
                  onClick={onOpenDelivery}
                  className="justify-start gap-2"
                >
                  <Bike className="w-4 h-4" />
                  Delivery
                  {pedidosDeliveryCount > 0 && (
                    <Badge variant="secondary" className="ml-auto h-5 px-1.5">{pedidosDeliveryCount}</Badge>
                  )}
                </Button>
              )}
            </div>
            
            <Button
              variant="outline"
              onClick={onOpenPedidosActivos}
              className="w-full justify-start gap-2"
            >
              <History className="w-4 h-4" />
              Historial
            </Button>

            {/* Vista */}
            <div className="pt-4 border-t border-border">
              <p className="text-xs font-medium text-muted-foreground mb-1">Vista</p>
              <p className="text-xs text-muted-foreground">Canvas completo automático</p>
            </div>          </div>
        </>
      ) : (
        /* Modo Edición */
        <div className="space-y-2">
          {/* Mobile */}
          <div className="flex gap-2 lg:hidden">
            <Button
              variant="default"
              size="sm"
              onClick={onSaveLayout}
              disabled={!hasDraftChanges || isSaving}
              className="flex-1 gap-2"
            >
              <Save className="w-4 h-4" />
              {isSaving ? "Guardando..." : "Guardar"}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={onCancelEdit}
              className="gap-2"
            >
              <X className="w-4 h-4" />
              Cancelar
            </Button>
          </div>

          {/* Desktop */}
          <div className="hidden lg:flex flex-col gap-2">
            <div className="flex gap-2">
              <Button
                variant="default"
                onClick={onSaveLayout}
                disabled={!hasDraftChanges || isSaving}
                className="flex-1 gap-2"
              >
                <Save className="w-4 h-4" />
                {isSaving ? "Guardando..." : "Guardar"}
              </Button>
              
              <Button
                variant="outline"
                onClick={onCancelEdit}
                className="gap-2"
              >
                <X className="w-4 h-4" />
                Cancelar
              </Button>
            </div>

            <div className="pt-4 border-t border-border space-y-2">
              <Button
                variant="outline"
                onClick={onToggleGrid}
                className={cn(
                  "w-full justify-start gap-2",
                  showGrid && "border-primary bg-primary/5"
                )}
              >
                <Grid3X3 className="w-4 h-4" />
                {showGrid ? "Ocultar grilla" : "Mostrar grilla"}
              </Button>

              <p className="text-xs text-muted-foreground">
                💡 Doble click en el canvas para agregar mesa
              </p>
            </div>
          </div>

          {/* Vista */}
          <div className="pt-2 lg:pt-4 border-t border-border lg:hidden">
            <p className="text-xs font-medium text-muted-foreground">Vista</p>
            <p className="text-xs text-muted-foreground mt-1">Canvas completo automático</p>
          </div>
        </div>
      )}
    </div>
  )
})
