"use client"

import { useState, useEffect, useCallback } from "react"

type LayoutMode = "compact" | "standard" | "expanded"
type DeviceType = "mobile" | "tablet" | "desktop"

interface ResponsiveLayout {
  layoutMode: LayoutMode
  deviceType: DeviceType
  isTouch: boolean
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
  viewport: {
    width: number
    height: number
  }
  breakpoints: {
    sm: boolean
    md: boolean
    lg: boolean
    xl: boolean
  }
}

const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
}

export function useResponsiveLayout(): ResponsiveLayout {
  const [viewport, setViewport] = useState({
    width: typeof window !== "undefined" ? window.innerWidth : 1024,
    height: typeof window !== "undefined" ? window.innerHeight : 768,
  })

  const [isTouch, setIsTouch] = useState(false)

  useEffect(() => {
    // Detectar si es dispositivo táctil
    const detectTouch = () => {
      setIsTouch(
        "ontouchstart" in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia("(pointer: coarse)").matches
      )
    }

    detectTouch()

    // Listener para cambios de tamaño
    const handleResize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      })
    }

    window.addEventListener("resize", handleResize)
    window.addEventListener("orientationchange", handleResize)

    return () => {
      window.removeEventListener("resize", handleResize)
      window.removeEventListener("orientationchange", handleResize)
    }
  }, [])

  const breakpoints = {
    sm: viewport.width >= BREAKPOINTS.sm,
    md: viewport.width >= BREAKPOINTS.md,
    lg: viewport.width >= BREAKPOINTS.lg,
    xl: viewport.width >= BREAKPOINTS.xl,
  }

  const deviceType: DeviceType = useCallback(() => {
    if (viewport.width < BREAKPOINTS.sm) return "mobile"
    if (viewport.width < BREAKPOINTS.lg) return "tablet"
    return "desktop"
  }, [viewport.width])()

  const layoutMode: LayoutMode = useCallback(() => {
    if (viewport.width < BREAKPOINTS.md) return "compact"
    if (viewport.width < BREAKPOINTS.lg) return "standard"
    return "expanded"
  }, [viewport.width])()

  return {
    layoutMode,
    deviceType,
    isTouch,
    isMobile: deviceType === "mobile",
    isTablet: deviceType === "tablet",
    isDesktop: deviceType === "desktop",
    viewport,
    breakpoints,
  }
}

// Hook para calcular el scale óptimo del canvas según viewport
export function useOptimalScale(
  contentWidth: number,
  contentHeight: number,
  padding: number = 40
): number {
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const calculateScale = () => {
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight

      // En móvil/tablet, queremos que quepa todo con un poco de padding
      // En desktop, dejamos espacio para la sidebar
      const availableWidth = viewportWidth < BREAKPOINTS.lg
        ? viewportWidth - padding * 2
        : viewportWidth - 280 - padding * 2 // 280px sidebar

      const availableHeight = viewportHeight - 200 // espacio para header y toolbar

      const scaleX = availableWidth / contentWidth
      const scaleY = availableHeight / contentHeight

      // Tomar el menor para que quepa todo
      const optimalScale = Math.min(scaleX, scaleY, 1.5) // máximo 1.5x zoom inicial

      setScale(Math.max(optimalScale, 0.3)) // mínimo 0.3x
    }

    calculateScale()

    window.addEventListener("resize", calculateScale)
    return () => window.removeEventListener("resize", calculateScale)
  }, [contentWidth, contentHeight, padding])

  return scale
}

// Hook para manejar orientación en móvil
export function useOrientation() {
  const [orientation, setOrientation] = useState<"portrait" | "landscape">(
    typeof window !== "undefined" && window.innerWidth > window.innerHeight
      ? "landscape"
      : "portrait"
  )

  useEffect(() => {
    const handleResize = () => {
      setOrientation(
        window.innerWidth > window.innerHeight ? "landscape" : "portrait"
      )
    }

    window.addEventListener("resize", handleResize)
    window.addEventListener("orientationchange", handleResize)

    return () => {
      window.removeEventListener("resize", handleResize)
      window.removeEventListener("orientationchange", handleResize)
    }
  }, [])

  return orientation
}

export { BREAKPOINTS }
export type { LayoutMode, DeviceType, ResponsiveLayout }
