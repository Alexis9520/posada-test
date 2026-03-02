"use client"

import React, { useRef, useState, useCallback, useEffect, memo, useImperativeHandle, forwardRef } from "react"
import { FloorPlanObject, Position, TableShape } from "@/app/tables/types/floorplan"
import { TableItem } from "./TableItem"
import { ChairItem } from "./ChairItem"
import { WoodBackground } from "./WoodBackground"
import { DecorativeElements } from "./DecorativeElements"
import { RESTAURANT_LAYOUT } from "@/app/tables/lib/tableLayouts"
import { cn } from "@/lib/utils"
import { Trash2, Plus } from "lucide-react"
import { useResponsiveLayout } from "@/app/tables/hooks/useResponsiveLayout"

interface FloorPlanCanvasProps {
  floorPlan: {
    objects: FloorPlanObject[]
    width: number
    height: number
    showGrid: boolean
    gridSize?: number
  }
  isEditMode: boolean
  selectedObject: string | null
  selectedShape: TableShape
  onSelectObject: (id: string | null, isDrag?: boolean, interaction?: "tap" | "long_press") => void
  onMoveObject: (id: string, position: Position) => void
  onAddObject: (type: "table", position: Position, options?: { shape?: TableShape }) => void
  onUpdateObject: (id: string, updates: Partial<FloorPlanObject>) => void
  onDeleteObject?: (id: string) => void
  snapToGrid: (pos: Position) => Position
}

export interface FloorPlanCanvasHandle {
  addTableAtCanvasCenter: () => void
}

// Constantes para mejorar la UX
const DRAG_THRESHOLD = 5
const LONG_PRESS_DURATION = 500

const FloorPlanCanvasComponent = forwardRef<FloorPlanCanvasHandle, FloorPlanCanvasProps>(function FloorPlanCanvasInner({
  floorPlan,
  isEditMode,
  selectedObject,
  selectedShape,
  onSelectObject,
  onMoveObject,
  onAddObject,
  onUpdateObject,
  onDeleteObject,
  snapToGrid,
}, ref) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const trashZoneRef = useRef<HTMLDivElement>(null)
  const { isTouch } = useResponsiveLayout()

  // Estado del drag
  const [isDragging, setIsDragging] = useState(false)
  const [draggedObjectId, setDraggedObjectId] = useState<string | null>(null)
  const [isOverTrashZone, setIsOverTrashZone] = useState(false)
  const [canvasOffset, setCanvasOffset] = useState<Position>({ x: 0, y: 0 })
  const [localDragPos, setLocalDragPos] = useState<Position | null>(null)
  const [fitScale, setFitScale] = useState(1)

  // Refs para el drag
  const dragState = useRef({
    isDragging: false,
    startPos: { x: 0, y: 0 },
    currentPos: { x: 0, y: 0 },
    dragOffset: { x: 0, y: 0 },
    objectStartPos: { x: 0, y: 0 },
    objectSize: { width: 80, height: 80 },
    startTime: 0,
    hasMoved: false,
    draggedId: null as string | null,
    rafId: null as number | null,
  })

  const longPressState = useRef<{
    timer: ReturnType<typeof setTimeout> | null
    triggered: boolean
    targetId: string | null
  }>({ timer: null, triggered: false, targetId: null })

  const suspendAutoFitRef = useRef(false)
  const autoFitRef = useRef<(() => void) | null>(null)
  const viewportRef = useRef({ width: 0, height: 0 })
  // Ref sincrónico del canvas offset (evita stale closures en drag handlers)
  const canvasOffsetRef = useRef<Position>({ x: 0, y: 0 })
  // Ref sincrónico del fit scale (evita stale closures en drag handlers)
  const fitScaleRef = useRef(1)

  const lastCanvasTapRef = useRef({ time: 0, x: 0, y: 0 })

  // Prevenir gestos del navegador (pinch-zoom) en el canvas SIEMPRE,
  // tanto en modo normal como en modo edición.
  // También registramos touch listeners nativos con { passive: false }
  // porque los onTouchStart/onTouchMove de React son passive por defecto
  // y preventDefault() no tiene efecto en listeners passive.
  useEffect(() => {
    const el = canvasRef.current
    if (!el) return

    const preventGesture = (event: Event) => {
      event.preventDefault()
    }

    // Bloquear pinch-to-zoom en multi-touch sobre el canvas
    const onTouchStartNative = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault()
      }
    }

    const onTouchMoveNative = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault()
      }
    }

    // Safari gesture events (solo Safari los dispara)
    el.addEventListener("gesturestart", preventGesture, { passive: false })
    el.addEventListener("gesturechange", preventGesture, { passive: false })
    el.addEventListener("gestureend", preventGesture, { passive: false })

    // Touch nativos con passive: false para que preventDefault funcione
    el.addEventListener("touchstart", onTouchStartNative, { passive: false })
    el.addEventListener("touchmove", onTouchMoveNative, { passive: false })

    return () => {
      el.removeEventListener("gesturestart", preventGesture)
      el.removeEventListener("gesturechange", preventGesture)
      el.removeEventListener("gestureend", preventGesture)
      el.removeEventListener("touchstart", onTouchStartNative)
      el.removeEventListener("touchmove", onTouchMoveNative)
    }
  }, []) // sin dependencias — siempre activo mientras el canvas exista

  // Centrar el plano en el canvas
  useEffect(() => {
    if (!canvasRef.current) return

    const updateOffset = () => {
      if (!canvasRef.current) return
      const rect = canvasRef.current.getBoundingClientRect()
      const contentWidth = floorPlan.width * fitScale
      const contentHeight = floorPlan.height * fitScale
      const offsetX = Math.max((rect.width - contentWidth) / 2, 0)
      const offsetY = Math.max((rect.height - contentHeight) / 2, 0)
      const newOffset = { x: offsetX, y: offsetY }
      canvasOffsetRef.current = newOffset
      setCanvasOffset(newOffset)
    }

    updateOffset()
    const observer = new ResizeObserver(() => updateOffset())
    observer.observe(canvasRef.current)
    return () => observer.disconnect()
  }, [floorPlan.width, floorPlan.height, fitScale])

  // Auto-fit permanente: siempre mostrar canvas completo.
  // Se suspende mientras se arrastra para evitar "auto-zoom" percibido.
  useEffect(() => {
    if (!canvasRef.current) return

    const updateFitScale = (force = false) => {
      if (!canvasRef.current) return
      if (suspendAutoFitRef.current || dragState.current.isDragging) return

      if (isTouch && !force) {
        const width = window.innerWidth
        const height = window.innerHeight
        const prev = viewportRef.current

        if (prev.width !== 0) {
          const widthDelta = Math.abs(width - prev.width)
          const heightDelta = Math.abs(height - prev.height)
          const orientationChanged = (width > height) !== (prev.width > prev.height)

          // Ignora micro-resizes en touch (barra del navegador) que generan zoom percibido.
          if (!orientationChanged && widthDelta < 24 && heightDelta < 120) {
            return
          }
        }

        viewportRef.current = { width, height }
      }

      const rect = canvasRef.current.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return

      const fitScale = Math.max(
        0.25,
        Math.min(rect.width / floorPlan.width, rect.height / floorPlan.height, 1.5)
      )

      setFitScale((prev) => {
        if (Math.abs(prev - fitScale) <= 0.05) return prev
        fitScaleRef.current = fitScale
        return fitScale
      })
    }

    autoFitRef.current = updateFitScale

    updateFitScale(true)

    const handleResize = () => updateFitScale()
    const handleOrientation = () => updateFitScale(true)

    window.addEventListener("resize", handleResize)
    window.addEventListener("orientationchange", handleOrientation)

    return () => {
      window.removeEventListener("resize", handleResize)
      window.removeEventListener("orientationchange", handleOrientation)
      autoFitRef.current = null
    }
  }, [floorPlan.width, floorPlan.height, isTouch])

  // Keep drag math synced with current scale
  const scale = fitScale

  // Get canvas-space position from a client (screen) point.
  // Uses refs to always have the freshest values, avoiding stale closure bugs during drag.
  const getCanvasPosition = useCallback((clientX: number, clientY: number): Position => {
    if (!canvasRef.current) return { x: 0, y: 0 }
    const rect = canvasRef.current.getBoundingClientRect()
    const currentScale = fitScaleRef.current
    const currentOffset = canvasOffsetRef.current
    return {
      x: (clientX - rect.left - currentOffset.x) / currentScale,
      y: (clientY - rect.top - currentOffset.y) / currentScale,
    }
  }, []) // sin dependencias: usa refs sincrónicas

  // Check if over trash zone
  const checkIsOverTrashZone = useCallback((clientX: number, clientY: number): boolean => {
    if (!trashZoneRef.current) return false
    const rect = trashZoneRef.current.getBoundingClientRect()
    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    )
  }, [])

  const isCanvasBackgroundTarget = useCallback((target: EventTarget | null): boolean => {
    const element = target as HTMLElement | null
    if (!element) return false

    if (element.closest("[data-floor-object='true']")) return false
    if (element.closest("[data-ui-overlay='true']")) return false

    return true
  }, [])

  // Handle press end (for long press detection)
  const handlePressEnd = useCallback(() => {
    const targetId = longPressState.current.targetId
    const wasLongPress = longPressState.current.triggered

    if (longPressState.current.timer) {
      clearTimeout(longPressState.current.timer)
      longPressState.current.timer = null
    }

    longPressState.current.triggered = false
    longPressState.current.targetId = null
    window.removeEventListener("mouseup", handlePressEnd)
    window.removeEventListener("touchend", handlePressEnd)

    if (targetId && !wasLongPress) {
      onSelectObject(targetId, false, "tap")
    }
  }, [onSelectObject])

  // Perform drag
  const performDrag = useCallback((clientX: number, clientY: number) => {
    const state = dragState.current
    if (!state.isDragging || !state.draggedId) return

    const canvasPos = getCanvasPosition(clientX, clientY)
    const newPos = {
      x: Math.max(0, Math.min(canvasPos.x - state.dragOffset.x, floorPlan.width - state.objectSize.width)),
      y: Math.max(0, Math.min(canvasPos.y - state.dragOffset.y, floorPlan.height - state.objectSize.height)),
    }

    setLocalDragPos(newPos)

    const overTrash = checkIsOverTrashZone(clientX, clientY)
    setIsOverTrashZone(overTrash)
  }, [getCanvasPosition, floorPlan.width, floorPlan.height, checkIsOverTrashZone])

  // Start drag for object
  const startDragForObject = (obj: FloorPlanObject, clientX: number, clientY: number) => {
    const state = dragState.current
    state.startPos = { x: clientX, y: clientY }
    state.currentPos = { x: clientX, y: clientY }
    state.objectStartPos = { ...obj.position }
    state.objectSize = { ...obj.size }
    state.startTime = Date.now()
    state.hasMoved = false
    state.isDragging = false
    state.draggedId = obj.id
    suspendAutoFitRef.current = true

    // Aseguramos que el ref del scale esté actualizado ANTES de calcular el offset.
    // Esto evita el salto inicial cuando fitScale fue actualizado por React pero
    // el ref aún no se actualizó (edge case de batching).
    fitScaleRef.current = fitScale

    // El dragOffset es la posición del toque dentro de la mesa (coordenadas canvas).
    // Al mover, hacemos: newMesaPos = canvasPos - dragOffset
    // Así la mesa sigue el dedo exactamente donde se presionó.
    const canvasPos = getCanvasPosition(clientX, clientY)
    state.dragOffset = {
      x: canvasPos.x - obj.position.x,
      y: canvasPos.y - obj.position.y,
    }

    setLocalDragPos({ ...obj.position })

    window.addEventListener("mousemove", handleGlobalMouseMove)
    window.addEventListener("mouseup", handleGlobalMouseUp)
    window.addEventListener("touchmove", handleGlobalTouchMove, { passive: false })
    window.addEventListener("touchend", handleGlobalMouseUp)
    window.addEventListener("touchcancel", handleGlobalMouseUp)
  }

  // Handle mouse down on object
  const handleObjectMouseDown = (e: React.MouseEvent, obj: FloorPlanObject) => {
    e.stopPropagation()
    e.preventDefault()

    if (obj.type !== "table") return

    if (!isEditMode) {
      if (obj.status === "available") {
        longPressState.current.targetId = obj.id
        longPressState.current.triggered = false
        longPressState.current.timer = setTimeout(() => {
          longPressState.current.triggered = true
          onSelectObject(obj.id, false, "long_press")
        }, LONG_PRESS_DURATION)
        window.addEventListener("mouseup", handlePressEnd)
        window.addEventListener("touchend", handlePressEnd)
      } else {
        onSelectObject(obj.id, false, "tap")
      }
      return
    }

    startDragForObject(obj, e.clientX, e.clientY)
  }

  // Handle touch start on object
  const handleObjectTouchStart = (e: React.TouchEvent, obj: FloorPlanObject) => {
    if (obj.type !== "table") return

    const touch = e.touches[0]
    if (!touch) return

    e.stopPropagation()
    // Siempre prevenimos el default para evitar que el browser
    // interprete el toque como scroll, zoom o double-tap-zoom del sistema.
    e.preventDefault()

    if (isEditMode) {
      if (e.touches.length > 1) return
      startDragForObject(obj, touch.clientX, touch.clientY)
      return
    }

    if (obj.status === "available") {
      longPressState.current.targetId = obj.id
      longPressState.current.triggered = false
      longPressState.current.timer = setTimeout(() => {
        longPressState.current.triggered = true
        onSelectObject(obj.id, false, "long_press")
      }, LONG_PRESS_DURATION)
      window.addEventListener("touchend", handlePressEnd)
    } else {
      onSelectObject(obj.id, false, "tap")
    }
  }

  // Handle global mouse move
  const handleGlobalMouseMove = useCallback((e: MouseEvent) => {
    const state = dragState.current
    state.currentPos = { x: e.clientX, y: e.clientY }

    const distance = Math.sqrt(
      Math.pow(e.clientX - state.startPos.x, 2) +
      Math.pow(e.clientY - state.startPos.y, 2)
    )

    if (!state.isDragging && distance > DRAG_THRESHOLD) {
      state.isDragging = true
      state.hasMoved = true
      setIsDragging(true)
      setDraggedObjectId(state.draggedId)
    }

    if (state.isDragging) {
      e.preventDefault()

      if (state.rafId) {
        cancelAnimationFrame(state.rafId)
      }

      state.rafId = requestAnimationFrame(() => {
        performDrag(e.clientX, e.clientY)
      })
    }
  }, [performDrag])

  // Handle global touch move
  const handleGlobalTouchMove = useCallback((e: TouchEvent) => {
    if (e.touches.length !== 1) return
    e.preventDefault()
    const touch = e.touches[0]
    const mouseEvent = new MouseEvent("mousemove", {
      clientX: touch.clientX,
      clientY: touch.clientY,
    })
    handleGlobalMouseMove(mouseEvent as unknown as MouseEvent)
  }, [handleGlobalMouseMove])

  // Handle global mouse up
  const handleGlobalMouseUp = useCallback((e: MouseEvent | TouchEvent) => {
    const state = dragState.current

    window.removeEventListener("mousemove", handleGlobalMouseMove)
    window.removeEventListener("mouseup", handleGlobalMouseUp)
    window.removeEventListener("touchmove", handleGlobalTouchMove)
    window.removeEventListener("touchend", handleGlobalMouseUp)
    window.removeEventListener("touchcancel", handleGlobalMouseUp)

    if (state.rafId) {
      cancelAnimationFrame(state.rafId)
      state.rafId = null
    }

    const touchPoint = "changedTouches" in e && e.changedTouches.length > 0
      ? e.changedTouches[0]
      : null
    const clientX = touchPoint ? touchPoint.clientX : ("clientX" in e ? e.clientX : state.currentPos.x)
    const clientY = touchPoint ? touchPoint.clientY : ("clientY" in e ? e.clientY : state.currentPos.y)
    const wasOverTrash = checkIsOverTrashZone(clientX, clientY)

    if (wasOverTrash && state.draggedId && onDeleteObject) {
      onDeleteObject(state.draggedId)
      onSelectObject(null)
    } else if (state.isDragging && state.draggedId) {
      const canvasPos = getCanvasPosition(clientX, clientY)
      let finalPos = {
        x: canvasPos.x - state.dragOffset.x,
        y: canvasPos.y - state.dragOffset.y,
      }
      finalPos = snapToGrid(finalPos)
      finalPos.x = Math.max(0, Math.min(finalPos.x, floorPlan.width - state.objectSize.width))
      finalPos.y = Math.max(0, Math.min(finalPos.y, floorPlan.height - state.objectSize.height))

      onMoveObject(state.draggedId, finalPos)
    } else if (!state.hasMoved) {
      if (state.draggedId) {
        onSelectObject(state.draggedId, false)
      }
    }

    state.isDragging = false
    state.draggedId = null
    state.hasMoved = false
    suspendAutoFitRef.current = false
    setIsDragging(false)
    setDraggedObjectId(null)
    setLocalDragPos(null)
    setIsOverTrashZone(false)

    // NO recalcular autoFit al soltar. El drag no cambia el viewport real,
    // y recalcular aquí solo introduce "zoom bounce" si la barra del navegador
    // se mostró/ocultó durante el arrastre. El ResizeObserver se encarga
    // de resize legítimos.
  }, [checkIsOverTrashZone, onDeleteObject, onSelectObject, getCanvasPosition, onMoveObject, snapToGrid, floorPlan.width, floorPlan.height, handleGlobalMouseMove, handleGlobalTouchMove])

  // Handle canvas mouse down
  const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    if (isCanvasBackgroundTarget(e.target)) {
      onSelectObject(null)
    }
  }, [isCanvasBackgroundTarget, onSelectObject])

  const addTableAtPointer = useCallback((clientX: number, clientY: number) => {
    if (!isEditMode) return
    const pos = getCanvasPosition(clientX, clientY)
    const snappedPos = snapToGrid(pos)
    onAddObject("table", snappedPos, { shape: selectedShape })
  }, [isEditMode, getCanvasPosition, snapToGrid, onAddObject, selectedShape])

  const addTableAtCanvasCenter = useCallback(() => {
    if (!canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    addTableAtPointer(rect.left + rect.width / 2, rect.top + rect.height / 2)
  }, [addTableAtPointer])

  // Exponer addTableAtCanvasCenter al padre via ref imperativo
  useImperativeHandle(ref, () => ({
    addTableAtCanvasCenter,
  }), [addTableAtCanvasCenter])

  // Handle double click to add table
  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    if (!isEditMode) return

    if (isCanvasBackgroundTarget(e.target)) {
      addTableAtPointer(e.clientX, e.clientY)
    }
  }, [isEditMode, isCanvasBackgroundTarget, addTableAtPointer])

  // Touch canvas: doble-tap para agregar mesas (onTouchEnd no necesita passive:false)
  // Los handlers de touchstart/touchmove para bloquear pinch-zoom están en el
  // useEffect nativo con passive:false arriba.

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {

    if (!isEditMode || isDragging || dragState.current.isDragging) {
      return
    }

    if (e.changedTouches.length !== 1 || !isCanvasBackgroundTarget(e.target)) {
      return
    }

    const touch = e.changedTouches[0]
    const now = Date.now()
    const lastTap = lastCanvasTapRef.current
    const distance = Math.hypot(touch.clientX - lastTap.x, touch.clientY - lastTap.y)

    if (now - lastTap.time <= 320 && distance <= 28) {
      addTableAtPointer(touch.clientX, touch.clientY)
      lastCanvasTapRef.current = { time: 0, x: 0, y: 0 }
      return
    }

    lastCanvasTapRef.current = {
      time: now,
      x: touch.clientX,
      y: touch.clientY,
    }
  }, [isEditMode, isDragging, isCanvasBackgroundTarget, addTableAtPointer])

  // Grid pattern
  const gridPattern = floorPlan.showGrid && floorPlan.gridSize ? (
    <div
      className="absolute inset-0 pointer-events-none grid-background"
      style={{
        backgroundImage: `
          linear-gradient(to right, hsl(var(--foreground) / 0.08) 1px, transparent 1px),
          linear-gradient(to bottom, hsl(var(--foreground) / 0.08) 1px, transparent 1px)
        `,
        backgroundSize: `${floorPlan.gridSize * scale}px ${floorPlan.gridSize * scale}px`,
        transform: `translate(${canvasOffset.x % (floorPlan.gridSize * scale)}px, ${canvasOffset.y % (floorPlan.gridSize * scale)}px)`,
        opacity: 0.5,
      }}
    />
  ) : null

  // Sort objects: chairs first
  const sortedObjects = [...floorPlan.objects].sort((a, b) => {
    if (a.type === "chair" && b.type !== "chair") return -1
    if (a.type !== "chair" && b.type === "chair") return 1
    return 0
  })

  return (
    <div
      ref={canvasRef}
      data-floor-canvas
      className={cn(
        "relative overflow-hidden rounded-2xl touch-none select-none",
        isEditMode
          ? "border-2 border-dashed border-primary/50 cursor-grab active:cursor-grabbing"
          : "border border-border",
        isDragging && "cursor-grabbing"
      )}
      style={{
        width: "100%",
        height: "100%",
        minHeight: 0,
        background: "transparent",
        touchAction: "none",
      }}
      onMouseDown={handleCanvasMouseDown}
      onDoubleClick={handleDoubleClick}
      onTouchEnd={handleTouchEnd}
    >
      {/* Grid Background */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{
          transform: `translate(${canvasOffset.x}px, ${canvasOffset.y}px) scale(${scale})`,
          transformOrigin: "0 0",
        }}
      >
        <WoodBackground width={floorPlan.width} height={floorPlan.height} />

        <DecorativeElements elements={RESTAURANT_LAYOUT.decorativeElements} />

        {gridPattern}

        {/* Boundary */}
        <div
          className="absolute rounded-2xl border border-primary/10"
          style={{
            width: floorPlan.width,
            height: floorPlan.height,
            left: 0,
            top: 0,
            boxShadow: "inset 0 0 100px rgba(0, 0, 0, 0.03), 0 8px 32px rgba(0, 0, 0, 0.08)",
          }}
        />

        {/* Objects */}
        {sortedObjects.map((obj) => {
          const isSelected = selectedObject === obj.id
          const isCurrentlyDragging = draggedObjectId === obj.id && isDragging && localDragPos

          let displayObject = obj

          if (isCurrentlyDragging) {
            displayObject = {
              ...obj,
              position: localDragPos!,
            } as FloorPlanObject & { scale?: number }
          } else if (obj.type === "chair" && obj.parentId && draggedObjectId === obj.parentId && isDragging && localDragPos) {
            const parent = floorPlan.objects.find(o => o.id === obj.parentId)
            if (parent) {
              const dx = localDragPos.x - parent.position.x
              const dy = localDragPos.y - parent.position.y
              displayObject = {
                ...obj,
                position: {
                  x: obj.position.x + dx,
                  y: obj.position.y + dy
                }
              }
            }
          }

          if (obj.type === "table") {
            return (
              <TableItem
                key={obj.id}
                table={displayObject}
                isSelected={isSelected}
                isEditMode={isEditMode}
                onMouseDown={(e) => handleObjectMouseDown(e, obj)}
                onTouchStart={(e) => handleObjectTouchStart(e, obj)}
                onClick={(e) => e.stopPropagation()}
                onStatusChange={(status) => onUpdateObject(obj.id, { status })}
              />
            )
          }

          if (obj.type === "chair") {
            return (
              <ChairItem
                key={obj.id}
                chair={displayObject}
                isSelected={isSelected}
                isEditMode={isEditMode}
                onMouseDown={(e) => handleObjectMouseDown(e, obj)}
                onClick={(e) => e.stopPropagation()}
              />
            )
          }

          return null
        })}
      </div>

      {/* Edit mode indicator */}
      {isEditMode && (
        <div className="absolute top-2 sm:top-4 left-2 sm:left-4 bg-primary text-primary-foreground px-2 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold shadow flex items-center gap-1.5 sm:gap-2">
          <span className="relative flex h-2 w-2">
            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-foreground" />
          </span>
          <span className="hidden sm:inline">Modo Edición</span>
          <span className="sm:hidden">Editar</span>
          {isDragging && <span className="text-[10px] opacity-80">(Arrastrando...)</span>}
        </div>
      )}

      {isEditMode && (
        <button
          type="button"
          data-ui-overlay="true"
          onClick={(e) => {
            e.stopPropagation()
            addTableAtCanvasCenter()
          }}
          className="absolute top-2 sm:top-4 right-2 sm:right-4 z-40 h-9 sm:h-10 px-3 sm:px-4 rounded-full bg-primary text-primary-foreground text-xs sm:text-sm font-semibold shadow-lg hover:opacity-90 active:scale-95 transition-all inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Agregar mesa
        </button>
      )}

      {/* Empty state hint */}
      {isEditMode && floorPlan.objects.filter(o => o.type === "table").length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-card/90 backdrop-blur-sm p-4 sm:p-6 rounded-2xl shadow-xl border border-border/50 text-center">
            <p className="text-muted-foreground text-xs sm:text-sm">
              {isTouch ? "Toca dos veces para agregar mesa" : "Doble click para agregar una mesa"}
            </p>
          </div>
        </div>
      )}

      {/* Trash Zone */}
      {isEditMode && (
        <div
          ref={trashZoneRef}
          className={cn(
            "absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 sm:gap-3 px-4 sm:px-8 py-2 sm:py-4 rounded-xl sm:rounded-2xl border-2 border-dashed transition-all duration-200",
            isOverTrashZone || isDragging
              ? "bg-red-500/20 border-red-500 shadow-lg shadow-red-500/20"
              : "bg-red-50/80 border-red-300",
            isDragging && !isOverTrashZone && "ring-2 ring-red-300/50"
          )}
        >
          <div className={cn(
            "w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl flex items-center justify-center transition-colors",
            isOverTrashZone ? "bg-red-500 text-white" : "bg-red-200 text-red-600"
          )}>
            <Trash2 className="w-4 h-4 sm:w-6 sm:h-6" />
          </div>
          <div className="text-center hidden sm:block">
            <p className={cn(
              "font-semibold text-sm transition-colors",
              isOverTrashZone ? "text-red-700" : "text-red-600"
            )}>
              {isOverTrashZone ? "¡Suelta para eliminar!" : "Arrastra aquí para eliminar"}
            </p>
            <p className="text-xs text-red-400/80">
              {isDragging ? "Suelta la mesa aquí" : "Zona de eliminación"}
            </p>
          </div>
          <span className="sm:hidden text-xs text-red-600 font-medium">
            {isOverTrashZone ? "¡Suelta!" : "Eliminar"}
          </span>
        </div>
      )}
    </div>
  )
})

export const FloorPlanCanvas = memo(FloorPlanCanvasComponent)
FloorPlanCanvas.displayName = "FloorPlanCanvas"
