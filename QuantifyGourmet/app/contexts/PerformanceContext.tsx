// Stub para mantener compatibilidad temporal
// Este archivo debe eliminarse una vez que todos los componentes
// dejen de usar usePerformance

"use client"

import React, { createContext, useContext, useState, useCallback, ReactNode } from "react"

interface PerformanceContextType {
  isPerformanceMode: boolean
  isTablet: boolean
  isTouchDevice: boolean
  deviceType: "desktop" | "tablet" | "mobile"
  togglePerformanceMode: () => void
}

const PerformanceContext = createContext<PerformanceContextType | undefined>(undefined)

export function PerformanceProvider({ children }: { children: ReactNode }) {
  const [isPerformanceMode] = useState(false)
  const [isTablet] = useState(false)
  const [isTouchDevice] = useState(false)
  const [deviceType] = useState<"desktop" | "tablet" | "mobile">("desktop")

  const togglePerformanceMode = useCallback(() => {
    // No-op
  }, [])

  const value: PerformanceContextType = {
    isPerformanceMode,
    isTablet,
    isTouchDevice,
    deviceType,
    togglePerformanceMode,
  }

  return (
    <PerformanceContext.Provider value={value}>
      {children}
    </PerformanceContext.Provider>
  )
}

export function usePerformance() {
  const context = useContext(PerformanceContext)
  if (context === undefined) {
    // Retornar valores por defecto si no hay provider
    return {
      isPerformanceMode: false,
      isTablet: false,
      isTouchDevice: false,
      deviceType: "desktop" as const,
      togglePerformanceMode: () => {},
    }
  }
  return context
}

export default usePerformance
