"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { usePOSStore } from "@/lib/store"
import { toast } from "react-hot-toast"
import { API_URL } from "@/lib/config"
import { parseApiError, isTokenError, handleAuthError } from "@/lib/auth-utils"

// ═══════════════════════════════════════════════════════
// TIPOS
// ═══════════════════════════════════════════════════════

export type PeriodoDashboard = "HOY" | "AYER" | "ULTIMOS_7_DIAS" | "ESTE_MES" | "RANGO"

export interface TendenciasKpi {
  ventas: number
  ordenes: number
  ticket: number
  ocupacion: number
}

export interface DashboardKpis {
  ventasTotales: number
  totalOrdenes: number
  ticketPromedio: number
  ocupacion: number
  tendencias: TendenciasKpi
  periodo: string
  sedeId: string | null
}

export interface VentaHora {
  hora: number
  ventas: number
  pedidos: number
}

export interface TopProducto {
  productoId: string
  nombre: string
  cantidadVendida: number
  totalGenerado: number
}

export interface TopMozo {
  mozoId: string
  nombre: string
  iniciales: string
  ventasTotal: number
  cantidadPedidos: number
  ticketPromedio: number
  rating: number
  turnover: number
}

export interface PicoDemanda {
  dia: string
  horas: number[]
}

export interface TipoPedido {
  tipo: string
  cantidad: number
  porcentaje: number
}

export interface MetodoPago {
  metodo: string
  monto: number
  porcentaje: number
}

export interface EstadoMesas {
  libres: number
  ocupadas: number
  reservadas: number
  total: number
  porcentajeOcupacion: number
}

export interface DashboardData {
  kpis: DashboardKpis | null
  ventasPorHora: VentaHora[]
  topProductos: TopProducto[]
  topMozos: TopMozo[]
  picosDemanda: PicoDemanda[]
  tiposPedido: TipoPedido[]
  metodosPago: MetodoPago[]
  estadoMesas: EstadoMesas | null
}

// Helper para parsear errores
function parseBackendError(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  return 'Error desconocido'
}

// ═══════════════════════════════════════════════════════
// HOOK PRINCIPAL
// ═══════════════════════════════════════════════════════

interface UseDashboardProps {
  sedeId: string | null
  periodo: PeriodoDashboard
  fechaInicio?: string // YYYY-MM-DD
  fechaFin?: string // YYYY-MM-DD
  pollingInterval?: number // ms, default 5 minutos
}

export function useDashboard({
  sedeId,
  periodo,
  fechaInicio,
  fechaFin,
  pollingInterval = 300000, // 5 minutos
}: UseDashboardProps) {
  const { currentUser, isHydrated } = usePOSStore()
  const [data, setData] = useState<DashboardData>({
    kpis: null,
    ventasPorHora: [],
    topProductos: [],
    topMozos: [],
    picosDemanda: [],
    tiposPedido: [],
    metodosPago: [],
    estadoMesas: null,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  
  // Ref para el intervalo de polling
  const pollingRef = useRef<NodeJS.Timeout | null>(null)

  const token = currentUser?.token

  const getHeaders = useCallback(() => ({
    "Authorization": `Bearer ${token || ""}`,
    "Content-Type": "application/json",
  }), [token])

  /**
   * Helper para manejar respuestas de API con verificación de errores de auth
   */
  const handleResponse = useCallback(async <T>(response: Response): Promise<T> => {
    if (!response.ok) {
      const { code, message, status } = await parseApiError(response)
      
      // Si es error de token, manejarlo
      if (isTokenError(code || undefined)) {
        handleAuthError(code || undefined, message)
        throw new Error(`Auth Error: ${code} - ${message}`)
      }
      
      // Para otros errores, lanzar excepción normal
      throw new Error(`Error ${status}: ${message}`)
    }
    
    return await response.json()
  }, [])

  // ═══════════════════════════════════════════════════════
  // FETCH FUNCTIONS
  // ═══════════════════════════════════════════════════════

  const fetchKpis = useCallback(async (): Promise<DashboardKpis | null> => {
    if (!token) return null

    const params = new URLSearchParams()
    if (sedeId) params.append("sedeId", sedeId)
    params.append("periodo", periodo)
    if (periodo === "RANGO" && fechaInicio && fechaFin) {
      params.append("fechaInicio", fechaInicio)
      params.append("fechaFin", fechaFin)
    }

    const response = await fetch(`${API_URL}/dashboard/kpis?${params}`, {
      headers: getHeaders(),
    })

    return await handleResponse(response)
  }, [token, sedeId, periodo, fechaInicio, fechaFin, getHeaders, handleResponse])

  const fetchVentasPorHora = useCallback(async (): Promise<VentaHora[]> => {
    if (!token) return []

    const params = new URLSearchParams()
    if (sedeId) params.append("sedeId", sedeId)
    params.append("periodo", periodo)
    if (periodo === "RANGO" && fechaInicio && fechaFin) {
      params.append("fechaInicio", fechaInicio)
      params.append("fechaFin", fechaFin)
    }

    const response = await fetch(`${API_URL}/dashboard/ventas-por-hora-periodo?${params}`, {
      headers: getHeaders(),
    })

    return await handleResponse(response)
  }, [token, sedeId, periodo, fechaInicio, fechaFin, getHeaders, handleResponse])

  const fetchTopProductos = useCallback(async (): Promise<TopProducto[]> => {
    if (!token) return []

    const { fechaInicio: inicio, fechaFin: fin } = calcularRangoFechas(periodo, fechaInicio, fechaFin)
    
    const params = new URLSearchParams()
    if (sedeId) params.append("sedeId", sedeId)
    params.append("fechaInicio", inicio)
    params.append("fechaFin", fin)
    params.append("limit", "6")

    const response = await fetch(`${API_URL}/dashboard/top-productos?${params}`, {
      headers: getHeaders(),
    })

    return await handleResponse(response)
  }, [token, sedeId, periodo, fechaInicio, fechaFin, getHeaders, handleResponse])

  const fetchTopMozos = useCallback(async (): Promise<TopMozo[]> => {
    if (!token) return []

    const { fechaInicio: inicio, fechaFin: fin } = calcularRangoFechas(periodo, fechaInicio, fechaFin)
    
    const params = new URLSearchParams()
    if (sedeId) params.append("sedeId", sedeId)
    params.append("fechaInicio", inicio)
    params.append("fechaFin", fin)
    params.append("limit", "4")

    const response = await fetch(`${API_URL}/dashboard/top-mozos?${params}`, {
      headers: getHeaders(),
    })

    return await handleResponse(response)
  }, [token, sedeId, periodo, fechaInicio, fechaFin, getHeaders, handleResponse])

  const fetchPicosDemanda = useCallback(async (): Promise<PicoDemanda[]> => {
    if (!token) return []

    const params = new URLSearchParams()
    if (sedeId) params.append("sedeId", sedeId)
    params.append("dias", "30")

    const response = await fetch(`${API_URL}/dashboard/picos-demanda?${params}`, {
      headers: getHeaders(),
    })

    return await handleResponse(response)
  }, [token, sedeId, getHeaders, handleResponse])

  const fetchTiposPedido = useCallback(async (): Promise<TipoPedido[]> => {
    if (!token) return []

    const { fechaInicio: inicio, fechaFin: fin } = calcularRangoFechas(periodo, fechaInicio, fechaFin)
    
    const params = new URLSearchParams()
    if (sedeId) params.append("sedeId", sedeId)
    params.append("fechaInicio", inicio)
    params.append("fechaFin", fin)

    const response = await fetch(`${API_URL}/dashboard/tipos-pedido?${params}`, {
      headers: getHeaders(),
    })

    return await handleResponse(response)
  }, [token, sedeId, periodo, fechaInicio, fechaFin, getHeaders, handleResponse])

  const fetchMetodosPago = useCallback(async (): Promise<MetodoPago[]> => {
    if (!token) return []

    const { fechaInicio: inicio, fechaFin: fin } = calcularRangoFechas(periodo, fechaInicio, fechaFin)
    
    const params = new URLSearchParams()
    if (sedeId) params.append("sedeId", sedeId)
    params.append("fechaInicio", inicio)
    params.append("fechaFin", fin)

    const response = await fetch(`${API_URL}/dashboard/metodos-pago?${params}`, {
      headers: getHeaders(),
    })

    return await handleResponse(response)
  }, [token, sedeId, periodo, fechaInicio, fechaFin, getHeaders, handleResponse])

  const fetchEstadoMesas = useCallback(async (): Promise<EstadoMesas | null> => {
    if (!token) return null

    const params = new URLSearchParams()
    if (sedeId) params.append("sedeId", sedeId)

    const response = await fetch(`${API_URL}/dashboard/estado-mesas?${params}`, {
      headers: getHeaders(),
    })

    return await handleResponse(response)
  }, [token, sedeId, getHeaders, handleResponse])

  // ═══════════════════════════════════════════════════════
  // FETCH ALL DATA
  // ═══════════════════════════════════════════════════════

  const fetchAllData = useCallback(async () => {
    if (!isHydrated || !token) return

    setLoading(true)
    setError(null)

    try {
      const [
        kpis,
        ventasPorHora,
        topProductos,
        topMozos,
        picosDemanda,
        tiposPedido,
        metodosPago,
        estadoMesas,
      ] = await Promise.all([
        fetchKpis(),
        fetchVentasPorHora(),
        fetchTopProductos(),
        fetchTopMozos(),
        fetchPicosDemanda(),
        fetchTiposPedido(),
        fetchMetodosPago(),
        fetchEstadoMesas(),
      ])

      setData({
        kpis,
        ventasPorHora: ventasPorHora || [],
        topProductos: topProductos || [],
        topMozos: topMozos || [],
        picosDemanda: picosDemanda || [],
        tiposPedido: tiposPedido || [],
        metodosPago: metodosPago || [],
        estadoMesas,
      })
      
      setLastUpdated(new Date())
    } catch (err: unknown) {
      const errorMsg = parseBackendError(err)
      setError(errorMsg)
      toast.error("Error al cargar dashboard: " + errorMsg)
    } finally {
      setLoading(false)
    }
  }, [
    isHydrated,
    token,
    fetchKpis,
    fetchVentasPorHora,
    fetchTopProductos,
    fetchTopMozos,
    fetchPicosDemanda,
    fetchTiposPedido,
    fetchMetodosPago,
    fetchEstadoMesas,
  ])

  // ═══════════════════════════════════════════════════════
  // EFFECTS
  // ═══════════════════════════════════════════════════════

  // Cargar datos iniciales y cuando cambien los parámetros
  useEffect(() => {
    if (isHydrated && token) {
      fetchAllData()
    }
  }, [isHydrated, token, sedeId, periodo, fechaInicio, fechaFin, fetchAllData])

  // Configurar polling
  useEffect(() => {
    if (!isHydrated || !token || pollingInterval <= 0) return

    // Limpiar intervalo anterior
    if (pollingRef.current) {
      clearInterval(pollingRef.current)
    }

    // Crear nuevo intervalo
    pollingRef.current = setInterval(() => {
      fetchAllData()
    }, pollingInterval)

    // Cleanup
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current)
      }
    }
  }, [isHydrated, token, pollingInterval, fetchAllData])

  return {
    data,
    loading,
    error,
    lastUpdated,
    refresh: fetchAllData,
  }
}

// ═══════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════

function calcularRangoFechas(
  periodo: PeriodoDashboard,
  fechaInicio?: string,
  fechaFin?: string
): { fechaInicio: string; fechaFin: string } {
  const hoy = new Date()
  const formatDate = (date: Date) => date.toISOString().split('T')[0]

  switch (periodo) {
    case "HOY":
      return { fechaInicio: formatDate(hoy), fechaFin: formatDate(hoy) }
    
    case "AYER": {
      const ayer = new Date(hoy)
      ayer.setDate(ayer.getDate() - 1)
      return { fechaInicio: formatDate(ayer), fechaFin: formatDate(ayer) }
    }
    
    case "ULTIMOS_7_DIAS": {
      const hace7Dias = new Date(hoy)
      hace7Dias.setDate(hace7Dias.getDate() - 6)
      return { fechaInicio: formatDate(hace7Dias), fechaFin: formatDate(hoy) }
    }
    
    case "ESTE_MES": {
      const primerDiaMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1)
      const ultimoDiaMes = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)
      return { 
        fechaInicio: formatDate(primerDiaMes), 
        fechaFin: formatDate(ultimoDiaMes) 
      }
    }
    
    case "RANGO":
      if (fechaInicio && fechaFin) {
        return { fechaInicio, fechaFin }
      }
      // Si no hay fechas, default a hoy
      return { fechaInicio: formatDate(hoy), fechaFin: formatDate(hoy) }
    
    default:
      return { fechaInicio: formatDate(hoy), fechaFin: formatDate(hoy) }
  }
}
