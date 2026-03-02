"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Sidebar } from "@/components/sidebar"
import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useFloorPlan } from "./hooks/useFloorPlan"
import { FloorPlanCanvas } from "./components/FloorPlanCanvas"
import type { FloorPlanCanvasHandle } from "./components/FloorPlanCanvas"
import { TableActionSheet } from "./components/TableActionSheet"
import { EditTableSheet } from "./components/EditTableSheet"
import { TableShape, FloorPlanObject } from "@/app/tables/types/floorplan"
import { cn } from "@/lib/utils"
import { toast } from "react-hot-toast"
import { usePOSStore } from "@/lib/store"
import { useSedes } from "@/hooks/useSedes"
import { usePedidos } from "@/hooks/usePedidos"
import { CatalogModal } from "@/app/tables/components/CatalogModal"
import { OrderDetailModal } from "@/app/tables/components/OrderDetailModal"
import { HistorialTimelineModal } from "@/app/tables/components/HistorialTimelineModal"
import { usePedidosActivos, type PedidoActivo } from "@/hooks/usePedidosActivos"
import { usePedidosOperativos } from "@/hooks/usePedidosOperativos"
import { OperativeOrdersCarousel } from "./components/OperativeOrdersCarousel"
import { Toolbar } from "./components/Toolbar"
import { useResponsiveLayout } from "./hooks/useResponsiveLayout"
import { ChickenIcon } from "@/components/ChickenIcon"
import { API_URL } from "@/lib/config"
import {
  MenuOperativoSede,
  PedidoItemExtraRequest,
  PedidoOperativoActividadResponse,
} from "@/app/tables/types/pedido"
import {
  Circle,
  Square,
  RectangleHorizontal,
  Store,
  AlertTriangle,
  RefreshCw,
  Plus,
  X,
  Save,
  Grid3X3,
} from "lucide-react"

type SelectedTableForOrder = {
  id?: string
  label?: string
  pedidoTipo: "MESA" | "LLEVAR" | "DELIVERY"
  modoPedido: "NUEVO" | "ADENDA"
  pedidoId?: string
}

type CatalogOrderItem = {
  productoId: string
  cantidad: number
  notas?: string | null
  tipo?: "MESA" | "LLEVAR" | "DELIVERY"
  extras?: PedidoItemExtraRequest[]
}

type CatalogImprovisedItem = {
  descripcion: string
  precio: number
  cantidad: number
  sedeCocinaId: string
  notas?: string | null
  tipo?: "MESA" | "LLEVAR" | "DELIVERY"
}

// Tone de exito para pedidos
const playSuccessTone = () => {
  if (typeof window === "undefined") return
  try {
    const windowWithWebkitAudio = window as Window & {
      webkitAudioContext?: typeof AudioContext
    }
    const AudioContextClass = window.AudioContext || windowWithWebkitAudio.webkitAudioContext
    if (!AudioContextClass) return
    const ctx = new AudioContextClass()
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = "sine"
    oscillator.frequency.value = 880
    gain.gain.value = 0.07
    oscillator.connect(gain)
    gain.connect(ctx.destination)
    oscillator.start()
    oscillator.stop(ctx.currentTime + 0.12)
    oscillator.onended = () => ctx.close()
  } catch {
    // silencioso
  }
}

export default function TablesPage() {
  const router = useRouter()
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const { isHydrated, currentUser } = usePOSStore()
  const { sedes, loading: loadingSedes, error: errorSedes } = useSedes()
  const { isMobile } = useResponsiveLayout()

  // Sede seleccionada
  const [selectedSedeId, setSelectedSedeId] = useState<string | null>(null)
  const [selectedSedeTipo, setSelectedSedeTipo] = useState<string | null>(null)

  // Modales
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false)
  const [isOrderDetailModalOpen, setIsOrderDetailModalOpen] = useState(false)
  const [selectedTableForOrder, setSelectedTableForOrder] = useState<SelectedTableForOrder | null>(null)
  const [isPedidosActivosOpen, setIsPedidosActivosOpen] = useState(false)
  const [activePedidosTab, setActivePedidosTab] = useState<"llevar" | "delivery">("llevar")
  // Modal de confirmacion para descartar cambios
  const [showDiscardModal, setShowDiscardModal] = useState(false)
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)

  // Menus operativos
  const [menuBySede, setMenuBySede] = useState<MenuOperativoSede[]>([])
  const [loadingMenus, setLoadingMenus] = useState(false)

  const { createPedido, addItemsToPedido, loading: creatingPedido } = usePedidos()

  // Pedidos activos
  const {
    pedidosLlevar,
    pedidosDelivery,
    loading: loadingPedidosActivos,
    refetch: refetchPedidosActivos,
  } = usePedidosActivos(selectedSedeId)

  const {
    pedidosMesa,
    pedidosLlevar: pedidosLlevarOperativos,
    loading: loadingPedidosOperativos,
    error: errorPedidosOperativos,
    wsConnected: wsOperativoConnected,
    refetch: refetchPedidosOperativos,
  } = usePedidosOperativos(selectedSedeId)

  // Actualizar sede seleccionada cuando carguen las sedes
  useEffect(() => {
    if (sedes.length > 0 && !selectedSedeId) {
      setSelectedSedeId(sedes[0].id)
      setSelectedSedeTipo(sedes[0].tipo)
    }
  }, [sedes, selectedSedeId])

  // Cargar menus operativos cuando cambia la sede
  useEffect(() => {
    if (!selectedSedeId || !currentUser?.token) return

    const fetchMenusOperativos = async () => {
      setLoadingMenus(true)
      try {
        const response = await fetch(`${API_URL}/menus/multisede/activos-dia`, {
          headers: {
            Authorization: `Bearer ${currentUser.token}`,
            "Content-Type": "application/json",
          },
        })

        if (!response.ok) {
          throw new Error(`Error ${response.status}`)
        }

        const data = await response.json()
        setMenuBySede(data.sedes || [])
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "No se pudo cargar menús del día"
        toast.error(message)
        setMenuBySede([])
      } finally {
        setLoadingMenus(false)
      }
    }

    fetchMenusOperativos()
  }, [selectedSedeId, currentUser?.token])

  // Hook del floor plan
  const {
    floorPlan,
    selectedObject,
    isEditMode,
    selectedShape,
    setSelectedShape,
    loading,
    isSaving,
    hasDraftChanges,
    hasOccupiedTables,
    duplicateTableNumbers,
    showGrid,
    setSelectedObject,
    setIsEditMode,
    addObject,
    moveObject,
    deleteObject,
    updateObject,
    saveLayout,
    cancelEdit,
    refresh,
    toggleGrid,
    snapToGrid,
    changeTableShape,
    addChairsToTable,
    updateTableStatus,
  } = useFloorPlan({
    sedeId: selectedSedeId,
    sedeTipo: selectedSedeTipo,
  })

  // Table Action Sheet state
  const [isActionSheetOpen, setIsActionSheetOpen] = useState(false)
  const [selectedTableForAction, setSelectedTableForAction] = useState<FloorPlanObject | null>(null)
  const [selectedTablePedidoEstado, setSelectedTablePedidoEstado] = useState<string | null>(null)
  const [isEditTableSheetOpen, setIsEditTableSheetOpen] = useState(false)
  const [selectedTableForEdit, setSelectedTableForEdit] = useState<FloorPlanObject | null>(null)

  // Verificar caja abierta
  const [hasOpenCashBox, setHasOpenCashBox] = useState(true)

  useEffect(() => {
    if (!selectedSedeId || !currentUser?.token) return

    const checkCashBox = async () => {
      try {
        const response = await fetch(`${API_URL}/caja/sede/${selectedSedeId}/estado-actual`, {
          headers: { Authorization: `Bearer ${currentUser.token}` },
        })
        if (response.ok) {
          const data = await response.json()
          setHasOpenCashBox(data.abierta === true)
        }
      } catch {
        setHasOpenCashBox(false)
      }
    }

    checkCashBox()
  }, [selectedSedeId, currentUser?.token])

  // Helpers
  const isAdmin = currentUser?.role === "admin"
  const canEdit = isAdmin || currentUser?.role === "waiter"

  // Edit mode handlers
  const handleToggleEditMode = useCallback(() => {
    if (isEditMode && hasDraftChanges) {
      setShowDiscardModal(true)
      setPendingAction(() => () => setIsEditMode(false))
      return
    }
    setIsEditMode(!isEditMode)
    setSelectedObject(null)
    setIsEditTableSheetOpen(false)
    setSelectedTableForEdit(null)
  }, [isEditMode, hasDraftChanges, setIsEditMode, setSelectedObject])

  const handleCancelEdit = useCallback(() => {
    if (hasDraftChanges) {
      setShowDiscardModal(true)
      setPendingAction(() => () => {
        cancelEdit()
        setShowDiscardModal(false)
      })
    } else {
      cancelEdit()
      setIsEditTableSheetOpen(false)
      setSelectedTableForEdit(null)
    }
  }, [hasDraftChanges, cancelEdit])

  const handleSaveLayout = useCallback(async () => {
    if (duplicateTableNumbers.length > 0) {
      toast.error(`Hay ${duplicateTableNumbers.length} mesas con número duplicado`)
      return
    }
    if (hasOccupiedTables) {
      toast.error("No puedes guardar cambios con mesas ocupadas")
      return
    }

    try {
      await saveLayout()
      toast.success("Plano guardado exitosamente")
    } catch {
      toast.error("Error al guardar el plano")
    }
  }, [saveLayout, duplicateTableNumbers, hasOccupiedTables])

  // Table selection handlers - Nuevo flujo optimizado
  const handleSelectObject = useCallback(
    (id: string | null, isDrag?: boolean) => {
      setSelectedObject(id)

      if (!id || isDrag) {
        setIsActionSheetOpen(false)
        setSelectedTableForEdit(null)
        setIsEditTableSheetOpen(false)
        return
      }

      const obj = floorPlan.objects.find((o) => o.id === id)
      if (obj?.type !== "table") return

      if (isEditMode) {
        setIsActionSheetOpen(false)
        setSelectedTableForEdit(obj)
        setIsEditTableSheetOpen(true)
        return
      }

      const status = obj.status || "available"

      // Mesa OCUPADA -> Directo al modal de pedido
      if (status === "occupied" && obj.pedidoActualId) {
        // Check if table is advance_paid by fetching pedido status
        if (currentUser?.token) {
          void (async () => {
            try {
              const response = await fetch(`${API_URL}/pedidos/${obj.pedidoActualId}`, {
                headers: { "Authorization": `Bearer ${currentUser.token}`, "Content-Type": "application/json" }
              })
              if (response.ok) {
                const pedido = await response.json()
                if (pedido.estado === "PAGO_ADELANTADO") {
                  setSelectedTablePedidoEstado("PAGO_ADELANTADO")
                  setSelectedTableForAction(obj)
                  setIsActionSheetOpen(true)
                  return
                }
              }
            } catch (e) {
              console.error("Error fetching pedido:", e)
            }
          })()
        }
        
        // Opcional: Mostrar toast de carga si hay delay
        const loadingToast = toast.loading("Cargando pedido...")
        
        setSelectedTableForOrder({
          id: obj.id,
          label: obj.label,
          pedidoTipo: "MESA",
          modoPedido: "ADENDA",
          pedidoId: obj.pedidoActualId,
        })
        
        setIsOrderDetailModalOpen(true)
        
        // Remover el toast después de un momento
        setTimeout(() => {
          toast.remove(loadingToast)
        }, 500)
        return
      }

      if (status === "occupied" && !obj.pedidoActualId) {
        toast.error("Mesa ocupada sin pedido asociado. Actualizando estado...")
        void refresh()
        return
      }

      // Mesa LIBRE o RESERVADA -> Abrir TableActionSheet
      if (status === "available" || status === "reserved") {
        setSelectedTableForAction(obj)
        setIsActionSheetOpen(true)
        return
      }

      // Para otros estados (inactive, cleaning), no hacemos nada o mostramos info
    },
    [floorPlan.objects, isEditMode, refresh, setSelectedObject]
  )

  // Order handlers
  const handleOpenOrderModalForTable = useCallback(
    (table: FloorPlanObject) => {
      if (!selectedSedeId) {
        toast.error("Selecciona una sede primero")
        return
      }

      if (!hasOpenCashBox) {
        toast.error("No hay caja abierta. No se pueden registrar pedidos.")
        return
      }

      const hasPedidoActual = Boolean(table.pedidoActualId)
      setSelectedTableForOrder({
        id: table.id,
        label: table.label,
        pedidoTipo: "MESA",
        modoPedido: hasPedidoActual ? "ADENDA" : "NUEVO",
        pedidoId: table.pedidoActualId || undefined,
      })
      setIsOrderModalOpen(true)
    },
    [selectedSedeId, hasOpenCashBox]
  )

  const handleOpenCounterOrder = useCallback(
    (pedidoTipo: "LLEVAR" | "DELIVERY") => {
      if (!selectedSedeId) {
        toast.error("Selecciona una sede primero")
        return
      }

      if (!hasOpenCashBox) {
        toast.error("No hay caja abierta. No se pueden registrar pedidos.")
        return
      }

      setSelectedTableForOrder({
        pedidoTipo,
        modoPedido: "NUEVO",
        label: pedidoTipo === "LLEVAR" ? "Para Llevar" : "Delivery",
      })
      setIsOrderModalOpen(true)
    },
    [selectedSedeId, hasOpenCashBox]
  )

  const handleSelectPedidoActivo = useCallback((pedido: PedidoActivo) => {
    setSelectedTableForOrder({
      pedidoTipo: pedido.tipo,
      modoPedido: "ADENDA",
      pedidoId: pedido.id,
      label: pedido.codigo,
    })
    setIsPedidosActivosOpen(false)
    setIsOrderDetailModalOpen(true)
  }, [])

  const handleSelectPedidoOperativo = useCallback((pedido: PedidoOperativoActividadResponse) => {
    setSelectedTableForOrder({
      pedidoTipo: pedido.tipoPedido,
      modoPedido: "ADENDA",
      pedidoId: pedido.pedidoId,
      label: pedido.tipoPedido === "MESA" ? pedido.mesaNumero || pedido.codigoPedido : pedido.codigoPedido,
    })
    setIsOrderDetailModalOpen(true)
  }, [])

  const handleSubmitPedido = useCallback(
    async (data: {
      items: CatalogOrderItem[]
      itemsImprovisados: CatalogImprovisedItem[]
      notas: string
    }) => {
      if (!selectedSedeId) {
        toast.error("Selecciona una sede primero")
        return
      }

      const { items, itemsImprovisados, notas } = data

      try {
        if (selectedTableForOrder?.modoPedido === "ADENDA" && selectedTableForOrder.pedidoId) {
          await addItemsToPedido(selectedTableForOrder.pedidoId, {
            items: items.map((item) => ({
              productoId: item.productoId,
              tipo: item.tipo || selectedTableForOrder?.pedidoTipo || "MESA",
              cantidad: item.cantidad,
              notas: item.notas || null,
              extras: item.extras && item.extras.length > 0 ? item.extras : undefined,
            })),
            itemsImprovisados,
            notasAdenda: notas?.trim() || null,
          })
          toast.success("Platos agregados al pedido")
        } else {
          const payload = {
            tipo: selectedTableForOrder?.pedidoTipo || "MESA",
            sedeOrigenId: selectedSedeId,
            mesaId: selectedTableForOrder?.id || null,
            items: items.map((item) => ({
              productoId: item.productoId,
                tipo: item.tipo || selectedTableForOrder?.pedidoTipo || "MESA",
                cantidad: item.cantidad,
                notas: item.notas || null,
                extras: item.extras && item.extras.length > 0 ? item.extras : undefined,
              })),
            itemsImprovisados: itemsImprovisados.length > 0 
              ? itemsImprovisados.map((item) => ({
                  descripcion: item.descripcion,
                  precio: item.precio,
                  tipo: item.tipo || selectedTableForOrder?.pedidoTipo || "MESA",
                  cantidad: item.cantidad,
                  sedeCocinaId: item.sedeCocinaId,
                  notas: item.notas || null,
                }))
              : undefined,
            notas: notas || null,
          }
          await createPedido(payload)
          toast.success("Pedido creado y enviado a cocina")
          playSuccessTone()
        }

        setIsOrderModalOpen(false)
        refresh()
        refetchPedidosActivos()
        refetchPedidosOperativos()
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Error al procesar el pedido"
        toast.error(message)
      }
    },
    [selectedSedeId, selectedTableForOrder, createPedido, addItemsToPedido, refresh, refetchPedidosActivos, refetchPedidosOperativos]
  )

  const handleAddMoreItems = useCallback(() => {
    setIsOrderDetailModalOpen(false)
    setIsOrderModalOpen(true)
  }, [])

  const handleGoToCashier = useCallback((pedidoId: string) => {
    if (!pedidoId) {
      toast.error("No se encontró el pedido para enviar a caja")
      return
    }

    const params = new URLSearchParams({ pedidoId })
    if (selectedSedeId) {
      params.set("sedeId", selectedSedeId)
    }
    params.set("source", "tables")

    setIsOrderDetailModalOpen(false)
    setIsPedidosActivosOpen(false)
    toast.success("Abriendo caja para cobrar el pedido")
    router.push(`/cashier?${params.toString()}`)
  }, [router, selectedSedeId])

  // Status change handler
  // Ref al canvas — para agregar mesa en el centro desde mobile toolbar
  const floorPlanCanvasRef = useRef<FloorPlanCanvasHandle>(null)

  const handleAddTableAtCenter = useCallback(() => {
    floorPlanCanvasRef.current?.addTableAtCanvasCenter()
  }, [])

  // Shape palette
  const shapes: { shape: TableShape; icon: React.ElementType; label: string }[] = [
    { shape: "round", icon: Circle, label: "Redonda" },
    { shape: "square", icon: Square, label: "Cuadrada" },
    { shape: "rectangle", icon: RectangleHorizontal, label: "Rectangular" },
  ]

  if (!isHydrated) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Cargando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar isMobileOpen={isMobileSidebarOpen} onMobileClose={() => setIsMobileSidebarOpen(false)} />

      <div className="flex flex-1 flex-col overflow-hidden bg-background relative">
        <Header onMobileMenuToggle={() => setIsMobileSidebarOpen((s) => !s)} />

        {/* Tabs de Sedes */}
        <div className="border-b border-border/10 bg-muted/50 px-2 sm:px-4 py-2 sm:py-3">
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-1 sm:gap-2">
              <Store className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
              <span className="text-xs sm:text-sm font-medium text-muted-foreground hidden sm:inline">Sede:</span>
            </div>

            {loadingSedes ? (
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground">Cargando...</span>
              </div>
            ) : errorSedes ? (
              <div className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm">Error</span>
                <Button variant="ghost" size="sm" onClick={() => window.location.reload()}>
                  Reintentar
                </Button>
              </div>
            ) : sedes.length === 0 ? (
              <span className="text-xs sm:text-sm text-muted-foreground">No hay sedes</span>
            ) : (
              <div className="flex gap-1 overflow-x-auto scrollbar-thin">
                {sedes.map((sede) => (
                  <Button
                    key={sede.id}
                    variant={selectedSedeId === sede.id ? "default" : "ghost"}
                    size="sm"
                    onClick={() => {
                      setSelectedSedeId(sede.id)
                      setSelectedSedeTipo(sede.tipo)
                      setSelectedObject(null)
                    }}
                    className={cn(
                      "gap-1 sm:gap-2 h-8 sm:h-9 whitespace-nowrap text-xs sm:text-sm px-2 sm:px-3",
                      selectedSedeId === sede.id
                        ? "bg-primary hover:bg-primary/90 text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <ChickenIcon className="w-4 h-4" />
                    <span className="truncate max-w-[100px] sm:max-w-none">{sede.nombre}</span>
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div
          className={cn(
            "border-b border-border/10 bg-background/95 px-2 py-2 sm:px-4",
            isMobile && isEditMode && "hidden"
          )}
        >
          <OperativeOrdersCarousel
            pedidosMesa={pedidosMesa}
            pedidosLlevar={pedidosLlevarOperativos}
            loading={loadingPedidosOperativos}
            error={errorPedidosOperativos}
            wsConnected={wsOperativoConnected}
            onSelectPedido={handleSelectPedidoOperativo}
          />
        </div>

        {/* Main Content */}
        <main className="flex-1 overflow-hidden flex flex-col lg:flex-row">
          {/* Left Sidebar - Stats & Controls */}
          <div
            className={cn(
              "border-r border-border/10 bg-muted/30 overflow-y-auto scrollbar-thin transition-all duration-300",
              isMobile ? "w-full border-r-0 border-b" : "w-full lg:w-72 xl:w-80",
              isMobile && isEditMode ? "hidden" : "block"
            )}
          >
            <div className="p-3 sm:p-4 space-y-4">
              {/* Toolbar */}
              <Toolbar
                isEditMode={isEditMode}
                showGrid={showGrid}
                hasDraftChanges={hasDraftChanges}
                isSaving={isSaving}
                onToggleEditMode={handleToggleEditMode}
                onSaveLayout={handleSaveLayout}
                onCancelEdit={handleCancelEdit}
                onToggleGrid={toggleGrid}
                onOpenLlevar={() => handleOpenCounterOrder("LLEVAR")}
                onOpenDelivery={() => handleOpenCounterOrder("DELIVERY")}
                onOpenPedidosActivos={() => {
                  setIsPedidosActivosOpen(true)
                  void refetchPedidosActivos()
                }}
                pedidosLlevarCount={pedidosLlevar.length}
                pedidosDeliveryCount={pedidosDelivery.length}
                canEdit={canEdit}
                sedeTipo={selectedSedeTipo}
              />

              {/* Shape Palette - Edit Mode Only */}
              {isEditMode && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Formas de mesa</p>
                    <div className="grid grid-cols-3 gap-2">
                      {shapes.map(({ shape, icon: Icon, label }) => (
                        <button
                          key={shape}
                          onClick={() => setSelectedShape(shape)}
                          className={cn(
                            "flex flex-col items-center gap-1 p-2 rounded-lg border transition-colors",
                            selectedShape === shape
                              ? "border-primary bg-primary/5 text-primary"
                              : "border-border hover:border-primary/50"
                          )}
                        >
                          <Icon className="w-5 h-5" />
                          <span className="text-[10px]">{label}</span>
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      💡 Doble click en el canvas para agregar mesa
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Canvas Area */}
          <div className="flex-1 relative overflow-hidden bg-muted/10">
            {!selectedSedeId ? (
              <div className="h-full flex items-center justify-center">
                <Card className="w-full max-w-md mx-4">
                  <CardContent className="p-8 text-center space-y-4">
                    <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                      <Store className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">Selecciona una sede</h3>
                      <p className="text-muted-foreground text-sm mt-1">
                        Elige una sede para ver el plano de mesas
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : loading ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center space-y-4">
                  <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-muted-foreground">Cargando plano...</p>
                </div>
              </div>
            ) : (
              <div className="absolute inset-0 p-2 sm:p-4">
                <FloorPlanCanvas
                  ref={floorPlanCanvasRef}
                  floorPlan={floorPlan}
                  isEditMode={isEditMode}
                  selectedObject={selectedObject}
                  selectedShape={selectedShape}
                  onSelectObject={handleSelectObject}
                  onMoveObject={moveObject}
                  onAddObject={addObject}
                  onUpdateObject={updateObject}
                  onDeleteObject={deleteObject}
                  snapToGrid={snapToGrid}
                />
              </div>
            )}

            {/* Barra de herramientas flotante - Modo Edición Móvil */}
            {isMobile && isEditMode && (
              <div className="absolute bottom-3 left-3 right-3 z-40">
                <div className="bg-card border border-border rounded-2xl shadow-xl p-3 space-y-2.5">
                  {/* Fila 1: Formas de mesa */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground shrink-0">Forma:</span>
                    <div className="flex gap-1.5 flex-1">
                      {shapes.map(({ shape, icon: Icon, label }) => (
                        <button
                          key={shape}
                          onClick={() => setSelectedShape(shape)}
                          className={cn(
                            "flex flex-col items-center gap-0.5 p-1.5 rounded-xl border transition-colors flex-1",
                            selectedShape === shape
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border bg-muted hover:border-primary/50"
                          )}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="text-[9px]">{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Fila 2: Acciones principales */}
                  <div className="flex gap-2">
                    {/* + Mesa — acción principal */}
                    <Button
                      variant="default"
                      size="sm"
                      onClick={handleAddTableAtCenter}
                      className="flex-1 gap-1.5 bg-primary"
                    >
                      <Plus className="w-4 h-4" />
                      Agregar mesa
                    </Button>

                    {/* Guardar */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSaveLayout}
                      disabled={!hasDraftChanges || isSaving}
                      className="gap-1.5 px-3"
                    >
                      <Save className="w-4 h-4" />
                      <span className="text-xs">{isSaving ? "..." : "Guardar"}</span>
                    </Button>

                    {/* Grilla */}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={toggleGrid}
                      className={cn(
                        "px-2.5",
                        showGrid && "text-primary bg-primary/5"
                      )}
                    >
                      <Grid3X3 className="w-4 h-4" />
                    </Button>

                    {/* Cancelar */}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleCancelEdit}
                      className="px-2.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Loading overlay */}
            {isSaving && (
              <div className="absolute inset-0 bg-background/50 backdrop-blur-sm flex items-center justify-center z-50">
                <div className="bg-card p-6 rounded-2xl shadow-xl text-center space-y-3">
                  <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-sm font-medium">Guardando cambios...</p>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Table Action Sheet - Para mesas libres, reservadas e inactivas */}
        <TableActionSheet
          isOpen={isActionSheetOpen}
          onClose={() => {
            setIsActionSheetOpen(false)
            setSelectedTableForAction(null)
            setSelectedObject(null)
            setSelectedTablePedidoEstado(null)
          }}
          tableLabel={selectedTableForAction?.label || ""}
          tableStatus={(selectedTableForAction?.status as "available" | "occupied" | "reserved" | "advance_paid") || "available"}
          onTakeOrder={() => {
            if (selectedTableForAction) {
              handleOpenOrderModalForTable(selectedTableForAction)
            }
          }}
          onReserve={() => {
            if (selectedTableForAction) {
              void (async () => {
                const updated = await updateTableStatus(selectedTableForAction.id, "reserved")
                if (updated) {
                  toast.success(`Mesa ${selectedTableForAction.label} reservada`)
                }
              })()
            }
          }}
          onRelease={() => {
            if (selectedTableForAction) {
              void (async () => {
                const updated = await updateTableStatus(selectedTableForAction.id, "available")
                if (updated) {
                  toast.success(`Mesa ${selectedTableForAction.label} liberada`)
                }
              })()
            }
          }}
          canTakeOrder={hasOpenCashBox}
          takeOrderDisabledMessage="No hay caja abierta"
          hasAdvancePaid={selectedTablePedidoEstado === "PAGO_ADELANTADO"}
          onAdvancePayment={() => {
            if (selectedTableForAction?.pedidoActualId) {
              handleGoToCashier(selectedTableForAction.pedidoActualId)
            }
          }}
          onCloseAccount={() => {
            if (selectedTableForAction?.pedidoActualId && currentUser?.token) {
              void (async () => {
                try {
                  const response = await fetch(`${API_URL}/pedidos/${selectedTableForAction.pedidoActualId}/cerrar-cuenta`, {
                    method: "POST",
                    headers: { "Authorization": `Bearer ${currentUser.token}`, "Content-Type": "application/json" }
                  })
                  if (response.ok) {
                    toast.success("Cuenta cerrada correctamente")
                    setIsActionSheetOpen(false)
                    setSelectedTableForAction(null)
                    refresh()
                  } else {
                    toast.error("Error al cerrar cuenta")
                  }
                } catch (e) {
                  toast.error("Error al cerrar cuenta")
                }
              })()
            }
          }}
        />

        <EditTableSheet
          open={isEditMode && isEditTableSheetOpen && !!selectedTableForEdit}
          onOpenChange={(open) => {
            setIsEditTableSheetOpen(open)
            if (!open) {
              setSelectedTableForEdit(null)
            }
          }}
          table={selectedTableForEdit}
          onCapacityChange={(capacity) => {
            if (!selectedTableForEdit) return
            void addChairsToTable(selectedTableForEdit.id, capacity)
            setSelectedTableForEdit((prev) =>
              prev ? { ...prev, capacity } : prev
            )
          }}
          onShapeChange={(shape) => {
            if (!selectedTableForEdit) return
            void changeTableShape(selectedTableForEdit.id, shape)
            setSelectedTableForEdit((prev) =>
              prev
                ? {
                    ...prev,
                    shape,
                  }
                : prev
            )
          }}
          onDelete={() => {
            if (!selectedTableForEdit) return
            void deleteObject(selectedTableForEdit.id)
            setSelectedObject(null)
            setSelectedTableForEdit(null)
          }}
        />

        {/* Catalog Modal */}
        <CatalogModal
          open={isOrderModalOpen}
          onOpenChange={setIsOrderModalOpen}
          tableLabel={selectedTableForOrder?.label}
          pedidoTipo={selectedTableForOrder?.pedidoTipo || "MESA"}
          modoPedido={selectedTableForOrder?.modoPedido || "NUEVO"}
          menuBySede={menuBySede}
          allSedes={sedes}
          loading={creatingPedido || loadingMenus}
          onSubmit={handleSubmitPedido}
        />

        {/* Order Detail Modal */}
        <OrderDetailModal
          open={isOrderDetailModalOpen}
          onOpenChange={setIsOrderDetailModalOpen}
          pedidoId={selectedTableForOrder?.pedidoId}
          mesaNumero={selectedTableForOrder?.pedidoTipo === "MESA" ? selectedTableForOrder?.label : undefined}
          onAddMoreItems={handleAddMoreItems}
          onGoToCashier={handleGoToCashier}
          onOrderUpdated={() => {
            refresh()
            refetchPedidosActivos()
            refetchPedidosOperativos()
          }}
        />

        {/* Historial Timeline Modal */}
        <HistorialTimelineModal
          isOpen={isPedidosActivosOpen}
          onClose={() => setIsPedidosActivosOpen(false)}
          sedeId={selectedSedeId}
        />

        {/* Discard Changes Modal */}
        {showDiscardModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100]">
            <Card className="w-full max-w-sm mx-4">
              <CardContent className="p-6 space-y-4">
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto">
                    <AlertTriangle className="w-6 h-6 text-amber-600" />
                  </div>
                  <h3 className="font-semibold text-lg">Cambios sin guardar</h3>
                  <p className="text-muted-foreground text-sm">
                    Tienes cambios sin guardar. ¿Qué deseas hacer?
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setShowDiscardModal(false)}
                  >
                    Seguir editando
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => {
                      pendingAction?.()
                      setShowDiscardModal(false)
                      setPendingAction(null)
                    }}
                  >
                    Descartar
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
