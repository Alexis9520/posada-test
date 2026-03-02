"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { usePOSStore } from "@/lib/store"
import { API_URL } from "@/lib/config"
import type {
  WaiterKardex,
  WaiterRankingItem,
  WaiterKardexFilters,
  PedidoKardex,
} from "../types/waiter.types"

export function useWaiterKardex() {
  const { currentUser, isHydrated } = usePOSStore()

  const [kardexList, setKardexList] = useState<WaiterKardex[]>([])
  const [selectedWaiterId, setSelectedWaiterId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<WaiterKardexFilters>({
    fechaInicio: new Date().toISOString().split("T")[0],
    fechaFin: new Date().toISOString().split("T")[0],
    sedeId: undefined,
  })

  const fetchKardexData = useCallback(async () => {
    if (!isHydrated || !currentUser?.token) return

    setIsLoading(true)
    setError(null)

    try {
      const isAdminSistema = currentUser.backendRole === "ADMIN_SISTEMA"
      const effectiveSedeId = isAdminSistema ? filters.sedeId : currentUser.sedeId

      const params = new URLSearchParams()
      params.set("fechaInicio", filters.fechaInicio)
      params.set("fechaFin", filters.fechaFin)
      if (effectiveSedeId) params.set("sedeId", effectiveSedeId)

      const response = await fetch(`${API_URL}/reportes/mozos/kardex?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${currentUser.token}`,
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        let message = `Error ${response.status}`
        try {
          const errorData = await response.json()
          message = errorData?.message || errorData?.error || message
        } catch {
          message = await response.text()
        }
        throw new Error(message || `Error ${response.status}`)
      }

      const data = await response.json()
      setKardexList(data)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Error al cargar datos del kardex"
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [currentUser?.backendRole, currentUser?.sedeId, currentUser?.token, filters.fechaFin, filters.fechaInicio, filters.sedeId, isHydrated])

  useEffect(() => {
    void fetchKardexData()
  }, [fetchKardexData])

  const selectedWaiter = useMemo(() => {
    if (!selectedWaiterId) return null
    return kardexList.find((k) => k.mozoId === selectedWaiterId) || null
  }, [kardexList, selectedWaiterId])

  const ranking = useMemo((): WaiterRankingItem[] => {
    return kardexList
      .slice()
      .sort((a, b) => b.totalVentas - a.totalVentas)
      .map((k, index) => ({
        mozoId: k.mozoId,
        mozoNombre: k.mozoNombre,
        mozoAvatar: k.mozoAvatar,
        posicion: index + 1,
        totalVentas: k.totalVentas,
        cantidadPedidos: k.cantidadPedidos,
        ticketPromedio: k.ticketPromedio,
        cantidadItems: k.cantidadItems,
        tendencia: "same" as const,
        cambioPorcentaje: 0,
      }))
  }, [kardexList])

  const statsGlobales = useMemo(() => {
    const totalVentas = kardexList.reduce((sum, k) => sum + k.totalVentas, 0)
    const totalPedidos = kardexList.reduce((sum, k) => sum + k.cantidadPedidos, 0)
    const totalMozos = kardexList.length
    const ticketPromedioGlobal = totalPedidos > 0 ? totalVentas / totalPedidos : 0

    return {
      totalVentas,
      totalPedidos,
      totalMozos,
      ticketPromedioGlobal,
      promedioVentasPorMozo: totalMozos > 0 ? totalVentas / totalMozos : 0,
    }
  }, [kardexList])

  const topWaiter = useMemo(() => {
    return ranking.length > 0 ? ranking[0] : null
  }, [ranking])

  const filterPedidos = useCallback(
    (searchTerm: string): PedidoKardex[] => {
      if (!selectedWaiter) return []
      if (!searchTerm) return selectedWaiter.pedidos

      const term = searchTerm.toLowerCase()
      return selectedWaiter.pedidos.filter(
        (p) =>
          p.codigo.toLowerCase().includes(term) ||
          p.mesaNumero?.toLowerCase().includes(term) ||
          p.clienteNombre?.toLowerCase().includes(term) ||
          p.items.some((i) => i.productoNombre.toLowerCase().includes(term)),
      )
    },
    [selectedWaiter],
  )

  const selectWaiter = useCallback((mozoId: string | null) => {
    setSelectedWaiterId(mozoId)
  }, [])

  const updateFilters = useCallback((newFilters: Partial<WaiterKardexFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }))
    setSelectedWaiterId(null)
  }, [])

  const downloadPdf = useCallback(async () => {
    if (!currentUser?.token || !selectedWaiterId) {
      throw new Error("Selecciona un mozo para exportar")
    }

    const isAdminSistema = currentUser.backendRole === "ADMIN_SISTEMA"
    const effectiveSedeId = isAdminSistema ? filters.sedeId : currentUser.sedeId

    const params = new URLSearchParams()
    params.set("mozoId", selectedWaiterId)
    params.set("fechaInicio", filters.fechaInicio)
    params.set("fechaFin", filters.fechaFin)
    if (effectiveSedeId) params.set("sedeId", effectiveSedeId)

    const response = await fetch(`${API_URL}/reportes/mozos/kardex/pdf?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${currentUser.token}`,
      },
    })

    if (!response.ok) {
      let message = `Error ${response.status}`
      try {
        const data = await response.json()
        message = data?.message || data?.error || message
      } catch {
        message = await response.text()
      }
      throw new Error(message)
    }

    const blob = await response.blob()
    const objectUrl = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = objectUrl
    link.download = `kardex-${selectedWaiterId}-${filters.fechaInicio}-${filters.fechaFin}.pdf`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(objectUrl)
  }, [currentUser?.backendRole, currentUser?.sedeId, currentUser?.token, filters.fechaFin, filters.fechaInicio, filters.sedeId, selectedWaiterId])

  const refresh = useCallback(async () => {
    await fetchKardexData()
  }, [fetchKardexData])

  const generatePrintData = useCallback(() => {
    if (!selectedWaiter) return null

    return {
      titulo: `Kardex de Mozo - ${selectedWaiter.mozoNombre}`,
      fechaInicio: selectedWaiter.fechaInicio,
      fechaFin: selectedWaiter.fechaFin,
      sede: selectedWaiter.sedeNombre,
      resumen: {
        totalVentas: selectedWaiter.totalVentas,
        cantidadPedidos: selectedWaiter.cantidadPedidos,
        ticketPromedio: selectedWaiter.ticketPromedio,
        horasTrabajadas: Math.floor(selectedWaiter.duracionMinutos / 60),
      },
      pedidos: selectedWaiter.pedidos,
    }
  }, [selectedWaiter])

  return {
    kardexList,
    selectedWaiter,
    selectedWaiterId,
    isLoading,
    error,
    filters,
    ranking,
    statsGlobales,
    topWaiter,
    selectWaiter,
    updateFilters,
    setFilters,
    refresh,
    filterPedidos,
    generatePrintData,
    downloadPdf,
  }
}
