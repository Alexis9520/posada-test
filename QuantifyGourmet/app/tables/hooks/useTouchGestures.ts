"use client"

import { useState, useRef, useCallback, useEffect } from "react"

interface Point {
  x: number
  y: number
}

interface TouchState {
  isDragging: boolean
  isPinching: boolean
  isLongPress: boolean
  startPoint: Point | null
  currentPoint: Point | null
  startDistance: number
  startScale: number
}

interface TouchGesturesConfig {
  onPan?: (deltaX: number, deltaY: number) => void
  onPanEnd?: () => void
  onPinch?: (scale: number, center: Point) => void
  onPinchEnd?: () => void
  onLongPress?: (point: Point) => void
  onTap?: (point: Point) => void
  onDoubleTap?: (point: Point) => void
  longPressDuration?: number
  doubleTapDelay?: number
}

export function useTouchGestures(config: TouchGesturesConfig) {
  const [state, setState] = useState<TouchState>({
    isDragging: false,
    isPinching: false,
    isLongPress: false,
    startPoint: null,
    currentPoint: null,
    startDistance: 0,
    startScale: 1,
  })

  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null)
  const lastTapRef = useRef<number>(0)
  const lastTapPointRef = useRef<Point | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const LONG_PRESS_DURATION = config.longPressDuration || 500
  const DOUBLE_TAP_DELAY = config.doubleTapDelay || 300

  // Calcular distancia entre 2 puntos
  const getDistance = useCallback((p1: Point, p2: Point) => {
    return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2))
  }, [])

  // Obtener punto central entre 2 puntos
  const getCenter = useCallback((p1: Point, p2: Point): Point => {
    return {
      x: (p1.x + p2.x) / 2,
      y: (p1.y + p2.y) / 2,
    }
  }, [])

  // Manejar pointer down
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (!containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const point: Point = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }

    if (e.isPrimary) {
      // Iniciar timer para long press
      longPressTimerRef.current = setTimeout(() => {
        setState(prev => ({ ...prev, isLongPress: true }))
        config.onLongPress?.(point)
      }, LONG_PRESS_DURATION)

      setState(prev => ({
        ...prev,
        startPoint: point,
        currentPoint: point,
        isDragging: false,
        isLongPress: false,
      }))
    }

    // Capturar pointer
    containerRef.current.setPointerCapture?.(e.pointerId)
  }, [config, LONG_PRESS_DURATION])

  // Manejar pointer move
  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!containerRef.current || !state.startPoint) return

    const rect = containerRef.current.getBoundingClientRect()
    const currentPoint: Point = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }

    // Si se movió más de 10px, cancelar long press
    const moveDistance = state.startPoint
      ? Math.sqrt(
          Math.pow(currentPoint.x - state.startPoint.x, 2) +
          Math.pow(currentPoint.y - state.startPoint.y, 2)
        )
      : 0

    if (moveDistance > 10) {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current)
        longPressTimerRef.current = null
      }
    }

    // Iniciar drag si se movió suficiente
    if (moveDistance > 5 && !state.isDragging) {
      setState(prev => ({ ...prev, isDragging: true }))
    }

    // Pan
    if (state.isDragging && state.startPoint) {
      const deltaX = currentPoint.x - state.currentPoint!.x
      const deltaY = currentPoint.y - state.currentPoint!.y
      config.onPan?.(deltaX, deltaY)
    }

    setState(prev => ({ ...prev, currentPoint }))
  }, [state.startPoint, state.currentPoint, state.isDragging, config])

  // Manejar pointer up
  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (!containerRef.current) return

    // Cancelar long press timer
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }

    // Detectar tap vs drag
    if (!state.isDragging && !state.isLongPress && state.startPoint) {
      const now = Date.now()
      const timeSinceLastTap = now - lastTapRef.current

      // Double tap detection
      if (timeSinceLastTap < DOUBLE_TAP_DELAY && lastTapPointRef.current) {
        const distance = Math.sqrt(
          Math.pow(state.startPoint.x - lastTapPointRef.current.x, 2) +
          Math.pow(state.startPoint.y - lastTapPointRef.current.y, 2)
        )

        if (distance < 30) {
          config.onDoubleTap?.(state.startPoint)
          lastTapRef.current = 0
          lastTapPointRef.current = null
        } else {
          config.onTap?.(state.startPoint)
          lastTapRef.current = now
          lastTapPointRef.current = state.startPoint
        }
      } else {
        config.onTap?.(state.startPoint)
        lastTapRef.current = now
        lastTapPointRef.current = state.startPoint
      }
    }

    // Finalizar drag
    if (state.isDragging) {
      config.onPanEnd?.()
    }

    setState(prev => ({
      ...prev,
      isDragging: false,
      isLongPress: false,
      startPoint: null,
      currentPoint: null,
    }))

    containerRef.current.releasePointerCapture?.(e.pointerId)
  }, [state.isDragging, state.isLongPress, state.startPoint, config, DOUBLE_TAP_DELAY])

  // Manejar touch start (para multi-touch como pinch)
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Pinch start
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      const rect = containerRef.current?.getBoundingClientRect()

      if (!rect) return

      const p1: Point = {
        x: touch1.clientX - rect.left,
        y: touch1.clientY - rect.top,
      }
      const p2: Point = {
        x: touch2.clientX - rect.left,
        y: touch2.clientY - rect.top,
      }

      const distance = getDistance(p1, p2)

      setState(prev => ({
        ...prev,
        isPinching: true,
        startDistance: distance,
        startScale: prev.startScale,
      }))

      // Cancelar long press
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current)
        longPressTimerRef.current = null
      }
    }
  }, [getDistance])

  // Manejar touch move (para pinch)
  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2 && state.isPinching) {
      e.preventDefault()

      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      const rect = containerRef.current?.getBoundingClientRect()

      if (!rect) return

      const p1: Point = {
        x: touch1.clientX - rect.left,
        y: touch1.clientY - rect.top,
      }
      const p2: Point = {
        x: touch2.clientX - rect.left,
        y: touch2.clientY - rect.top,
      }

      const distance = getDistance(p1, p2)
      const center = getCenter(p1, p2)
      const scale = distance / state.startDistance

      config.onPinch?.(scale * state.startScale, center)
    }
  }, [state.isPinching, state.startDistance, state.startScale, getDistance, getCenter, config])

  // Manejar touch end
  const handleTouchEnd = useCallback(() => {
    if (state.isPinching) {
      config.onPinchEnd?.()
      setState(prev => ({
        ...prev,
        isPinching: false,
        startScale: prev.startScale,
      }))
    }
  }, [state.isPinching, config])

  // Cleanup
  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current)
      }
    }
  }, [])

  return {
    containerRef,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerUp,
      onTouchStart: handleTouchStart,
      onTouchMove: handleTouchMove,
      onTouchEnd: handleTouchEnd,
    },
    state: {
      isDragging: state.isDragging,
      isPinching: state.isPinching,
      isLongPress: state.isLongPress,
    },
  }
}

export type { Point, TouchState, TouchGesturesConfig }
