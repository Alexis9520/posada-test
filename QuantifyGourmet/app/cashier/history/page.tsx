"use client"

import { useEffect, useMemo, useState, useCallback } from "react"
import { Sidebar } from "@/components/sidebar"
import { Header } from "@/components/header"
import { usePOSStore } from "@/lib/store"
import { useSedes } from "@/hooks/useSedes"
import { usePerformance } from "@/app/contexts/PerformanceContext"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { toast } from "react-hot-toast"
import { cn } from "@/lib/utils"
import { API_URL } from "@/lib/config"
import { motion, AnimatePresence } from "framer-motion"
import {
  ChevronDown,
  ChevronUp,
  ArrowDownCircle,
  ArrowUpCircle,
  Wallet,
  Search,
  Calendar,
  X,
  TrendingUp,
  TrendingDown,
  DollarSign,
  CreditCard,
  Banknote,
  Smartphone,
  ShoppingBag,
  Clock,
  MapPin,
  User,
  Lock,
  Unlock,
  CheckCircle2,
  AlertCircle,
  Ban,
  MinusCircle,
  Download,
  Receipt,
  ArrowRightLeft,
  Building2,
  Eye,
  UtensilsCrossed
} from "lucide-react"

interface CajaSesionItem {
  id: string
  sedeNombre: string
  usuarioNombre: string
  estado: string
  modo: string
  montoApertura: number
  montoCierre?: number
  montoSistema?: number
  diferencia?: number
  fechaApertura: string
  fechaCierre?: string
}

interface EstadoCajaItem {
  totalVentas: number
  totalEfectivo: number
  totalDigitales: number
  totalTarjetas: number
  totalEntradas: number
  totalSalidas: number
  saldoEsperado: number
  cantidadPedidos: number
}

interface PedidoItem {
  productoNombre: string
  cantidad: number
  precioUnitario: number
  subtotal: number
}

interface PagoItem {
  id: string
  pedidoId: string
  pedidoCodigo: string
  metodoPago: string
  monto: number
  fechaPago: string
  items?: PedidoItem[]
}

interface MovimientoItem {
  id: string
  tipo: string
  concepto: string
  categoria: string
  monto: number
  notas?: string
  createdAt: string
}

interface AnulacionPedidoItem {
  pedidoId: string
  codigo: string
  tipo: "MESA" | "LLEVAR" | "DELIVERY"
  mesaNumero?: string
  clienteNombre?: string
  mozoNombre: string
  total: number
  motivoAnulacion?: string
  anuladoEn?: string
  anuladoPorNombre?: string
  horaCreacion: string
}

interface CajaDetailData {
  estado: EstadoCajaItem | null
  pagos: PagoItem[]
  movimientos: MovimientoItem[]
  anulaciones: AnulacionPedidoItem[]
}

const asRecord = (value: unknown): Record<string, unknown> | null => {
  if (typeof value === "object" && value !== null) {
    return value as Record<string, unknown>
  }
  return null
}

const asNumber = (value: unknown): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

const asString = (value: unknown): string | null => {
  return typeof value === "string" ? value : null
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05
    }
  }
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 100,
      damping: 15
    }
  }
}

export default function CashierHistoryPage() {
  const { currentUser } = usePOSStore()
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const { sedes } = useSedes()
  const { isPerformanceMode } = usePerformance()

  // Wrappers condicionales para modo de bajo rendimiento
  const KpiContainerWrapper = isPerformanceMode ? "div" : motion.div
  const KpiCardWrapper = isPerformanceMode ? "div" : motion.div
  const FilterWrapper = isPerformanceMode ? "div" : motion.div
  const SessionItemWrapper = isPerformanceMode ? "div" : motion.div
  const DetailWrapper = isPerformanceMode ? "div" : motion.div
  const AnimatePresenceWrapper = isPerformanceMode ? "div" : AnimatePresence

  const [selectedSedeId, setSelectedSedeId] = useState<string | undefined>(undefined)
  const [loading, setLoading] = useState(false)
  const [sessions, setSessions] = useState<CajaSesionItem[]>([])
  const [openSessionId, setOpenSessionId] = useState<string | null>(null)
  const [detailsBySession, setDetailsBySession] = useState<Record<string, CajaDetailData>>({})
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null)
  
  // Paginación
  const [visibleCount, setVisibleCount] = useState(10)

  // Estado para modal de detalle de pedido
  const [selectedPedido, setSelectedPedido] = useState<PagoItem | null>(null)
  const [pedidoItems, setPedidoItems] = useState<PedidoItem[]>([])
  const [loadingPedidoItems, setLoadingPedidoItems] = useState(false)

  // Filtros
  const [searchQuery, setSearchQuery] = useState("")
  const [filterEstado, setFilterEstado] = useState<string>("ALL")
  const [filterModo, setFilterModo] = useState<string>("ALL")
  const [dateRange, setDateRange] = useState<string>("ALL")
  const [showFilters, setShowFilters] = useState(false)

  const isAdminSistema = currentUser?.backendRole === "ADMIN_SISTEMA"
  const canViewHistory = currentUser?.backendRole === "ADMIN_SISTEMA" || currentUser?.backendRole === "ADMIN_SEDE"

  const formatMoney = (value: number | null | undefined) => `S/ ${Number(value || 0).toFixed(2)}`
  const formatDateTime = (value?: string) => {
    if (!value) return "-"
    return new Date(value).toLocaleString("es-PE", {
      timeZone: "America/Lima",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    })
  }

  const formatDate = (value?: string) => {
    if (!value) return "-"
    return new Date(value).toLocaleDateString("es-PE", {
      timeZone: "America/Lima",
      day: "2-digit",
      month: "short",
      year: "numeric"
    })
  }

  const differenceMeta = (diff: number | null | undefined) => {
    const value = Number(diff || 0)
    if (value === 0) return {
      label: "CUADRADO",
      cls: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
      icon: CheckCircle2,
      iconColor: "text-emerald-600"
    }
    if (value > 0) return {
      label: "SOBRANTE",
      cls: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800",
      icon: TrendingUp,
      iconColor: "text-blue-600"
    }
    return {
      label: "FALTANTE",
      cls: "bg-red-100 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800",
      icon: TrendingDown,
      iconColor: "text-red-600"
    }
  }

  const getEstadoMeta = (estado: string) => {
    switch (estado) {
      case "ABIERTA":
        return {
          label: "Abierta",
          cls: "bg-emerald-500 hover:bg-emerald-500 text-white border-transparent",
          icon: Unlock
        }
      case "CERRADA":
        return {
          label: "Cerrada",
          cls: "bg-slate-600 hover:bg-slate-600 text-white dark:bg-slate-700 border-transparent",
          icon: Lock
        }
      case "ARQUEADA":
        return {
          label: "Arqueada",
          cls: "bg-amber-500 hover:bg-amber-500 text-white border-transparent",
          icon: CheckCircle2
        }
      default:
        return {
          label: estado,
          cls: "bg-gray-500 text-white",
          icon: MinusCircle
        }
    }
  }

  const getMetodoPagoIcon = (metodo: string) => {
    switch (metodo) {
      case "EFECTIVO":
        return <Banknote className="h-4 w-4" />
      case "YAPE":
      case "PLIN":
        return <Smartphone className="h-4 w-4" />
      case "PAGO_CONTRA_ENTREGA":
        return <ShoppingBag className="h-4 w-4" />
      default:
        return <CreditCard className="h-4 w-4" />
    }
  }

  const getMetodoPagoColor = (metodo: string) => {
    switch (metodo) {
      case "EFECTIVO":
        return "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300"
      case "YAPE":
        return "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300"
      case "PLIN":
        return "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300"
      case "PAGO_CONTRA_ENTREGA":
        return "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300"
      default:
        return "bg-gray-100 text-gray-700"
    }
  }

  const getCategoriaColor = (categoria: string) => {
    const colors: Record<string, string> = {
      "RETIRO_PROVEEDOR": "bg-amber-100 text-amber-700 border-amber-200",
      "GASTO_OPERATIVO": "bg-orange-100 text-orange-700 border-orange-200",
      "COMPRA_URGENTE": "bg-red-100 text-red-700 border-red-200",
      "DEPOSITO_BANCO": "bg-blue-100 text-blue-700 border-blue-200",
      "AJUSTE": "bg-violet-100 text-violet-700 border-violet-200",
      "OTRO": "bg-gray-100 text-gray-700 border-gray-200"
    }
    return colors[categoria] || colors["OTRO"]
  }

  const getTipoPedidoLabel = (tipo: string, mesaNumero?: string, clienteNombre?: string) => {
    if (tipo === "MESA") return `Mesa ${mesaNumero || "-"}`
    if (tipo === "DELIVERY") return clienteNombre || "Delivery"
    return "Para llevar"
  }

  useEffect(() => {
    if (isAdminSistema && sedes.length > 0 && !selectedSedeId) {
      setSelectedSedeId(sedes[0].id)
    }
  }, [isAdminSistema, sedes, selectedSedeId])

  const effectiveSedeId = useMemo(() => {
    if (isAdminSistema) return selectedSedeId
    return currentUser?.sedeId
  }, [currentUser?.sedeId, isAdminSistema, selectedSedeId])

  useEffect(() => {
    if (!canViewHistory || !effectiveSedeId || !currentUser?.token) return

    const fetchSessions = async () => {
      setLoading(true)
      try {
        const res = await fetch(`${API_URL}/caja/sede/${effectiveSedeId}`, {
          headers: { Authorization: `Bearer ${currentUser.token}` },
        })
        if (!res.ok) throw new Error(await res.text())
        const data = await res.json()
        const ordered = [...data].sort(
          (a, b) => new Date(b.fechaApertura).getTime() - new Date(a.fechaApertura).getTime(),
        )
        setSessions(ordered)
        if (ordered.length > 0 && !openSessionId) {
          setOpenSessionId(ordered[0].id)
        }
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Error"
        toast.error(`No se pudo cargar historial: ${message}`)
      } finally {
        setLoading(false)
      }
    }

    void fetchSessions()
  }, [canViewHistory, currentUser?.token, effectiveSedeId, openSessionId])

  const loadDetail = useCallback(async (sessionId: string) => {
    if (!currentUser?.token) return
    if (detailsBySession[sessionId]) return

    setLoadingDetailId(sessionId)
    try {
      const [estadoRes, pagosRes, movimientosRes, anulacionesRes] = await Promise.all([
        fetch(`${API_URL}/caja/${sessionId}/estado`, { headers: { Authorization: `Bearer ${currentUser.token}` } }),
        fetch(`${API_URL}/caja/${sessionId}/pagos`, { headers: { Authorization: `Bearer ${currentUser.token}` } }),
        fetch(`${API_URL}/caja/${sessionId}/movimientos`, { headers: { Authorization: `Bearer ${currentUser.token}` } }),
        fetch(`${API_URL}/caja/${sessionId}/pedidos-anulados`, { headers: { Authorization: `Bearer ${currentUser.token}` } }),
      ])

      if (!estadoRes.ok || !pagosRes.ok || !movimientosRes.ok || !anulacionesRes.ok) {
        throw new Error("No se pudo cargar detalle de caja")
      }

      const detail: CajaDetailData = {
        estado: await estadoRes.json(),
        pagos: await pagosRes.json(),
        movimientos: await movimientosRes.json(),
        anulaciones: await anulacionesRes.json(),
      }
      setDetailsBySession((prev) => ({ ...prev, [sessionId]: detail }))
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Error cargando detalle"
      toast.error(message)
    } finally {
      setLoadingDetailId(null)
    }
  }, [currentUser?.token, detailsBySession])

  useEffect(() => {
    if (openSessionId) void loadDetail(openSessionId)
  }, [openSessionId, loadDetail])

  // Filtrar sesiones
  const filteredSessions = useMemo(() => {
    return sessions.filter(session => {
      // Búsqueda
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        const matchesSearch =
          session.usuarioNombre.toLowerCase().includes(query) ||
          session.sedeNombre.toLowerCase().includes(query) ||
          session.id.toLowerCase().includes(query)
        if (!matchesSearch) return false
      }

      // Filtro estado
      if (filterEstado !== "ALL" && session.estado !== filterEstado) return false

      // Filtro modo
      if (filterModo !== "ALL" && session.modo !== filterModo) return false

      // Filtro fecha
      if (dateRange !== "ALL") {
        const sessionDate = new Date(session.fechaApertura)
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        switch (dateRange) {
          case "TODAY":
            if (sessionDate.toDateString() !== today.toDateString()) return false
            break
          case "YESTERDAY":
            const yesterday = new Date(today)
            yesterday.setDate(yesterday.getDate() - 1)
            if (sessionDate.toDateString() !== yesterday.toDateString()) return false
            break
          case "WEEK":
            const weekAgo = new Date(today)
            weekAgo.setDate(weekAgo.getDate() - 7)
            if (sessionDate < weekAgo) return false
            break
          case "MONTH":
            const monthAgo = new Date(today)
            monthAgo.setDate(monthAgo.getDate() - 30)
            if (sessionDate < monthAgo) return false
            break
        }
      }

      return true
    })
  }, [sessions, searchQuery, filterEstado, filterModo, dateRange])

  // KPIs de sesiones filtradas
  const filteredKpis = useMemo(() => {
    const totalVentas = filteredSessions.reduce((sum, s) => sum + (s.montoSistema || 0), 0)
    const totalAperturas = filteredSessions.reduce((sum, s) => sum + s.montoApertura, 0)
    const sesionesCuadradas = filteredSessions.filter(s => (s.diferencia || 0) === 0).length
    const sesionesConDiferencia = filteredSessions.filter(s => (s.diferencia || 0) !== 0).length
    const promedioVentas = filteredSessions.length > 0 ? totalVentas / filteredSessions.length : 0

    return {
      totalVentas,
      totalAperturas,
      sesionesCuadradas,
      sesionesConDiferencia,
      promedioVentas,
      totalSesiones: filteredSessions.length
    }
  }, [filteredSessions])

  const clearFilters = () => {
    setSearchQuery("")
    setFilterEstado("ALL")
    setFilterModo("ALL")
    setDateRange("ALL")
  }

  // Función para cargar detalle de items de un pedido
  const loadPedidoItems = async (pedidoId: string) => {
    if (!currentUser?.token) return
    setLoadingPedidoItems(true)
    try {
      const res = await fetch(`${API_URL}/pedidos/${pedidoId}`, {
        headers: { Authorization: `Bearer ${currentUser.token}` }
      })
      
      if (!res.ok) throw new Error("Error al cargar pedido")
      
      const data: unknown = await res.json()
      const payload = asRecord(data) ?? {}
      const rawItems = (payload.items ?? payload.detalles ?? payload.pedidoDetalles) as unknown[] | undefined

      setPedidoItems((rawItems ?? []).map((rawItem) => {
        const item = asRecord(rawItem) ?? {}
        const product = asRecord(item.producto)
        const cantidad = asNumber(item.cantidad)
        const precioUnitario = asNumber(item.precioUnitario ?? item.productoPrecio ?? item.precio)
        const subtotal = asNumber(item.subtotal) || cantidad * precioUnitario

        return {
          productoNombre: asString(item.productoNombre) || asString(product?.nombre) || "Producto",
          cantidad,
          precioUnitario,
          subtotal,
        }
      }))
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error desconocido"
      toast.error(`Error al cargar pedido: ${msg}`)
      setPedidoItems([])
    } finally {
      setLoadingPedidoItems(false)
    }
  }

  const handleViewPedidoDetail = async (pago: PagoItem) => {
    setSelectedPedido(pago)

    const pagoWithAliases = pago as PagoItem & {
      pedido?: { id?: string }
      idPedido?: string
      ordenId?: string
    }

    const pid =
      pagoWithAliases.pedidoId ??
      pagoWithAliases.pedido?.id ??
      pagoWithAliases.idPedido ??
      pagoWithAliases.ordenId

    if (!pid) {
      toast.error("Este pago no tiene ID de pedido asociado")
      setPedidoItems([])
      return
    }
    await loadPedidoItems(pid)
  }

  const hasActiveFilters = searchQuery || filterEstado !== "ALL" || filterModo !== "ALL" || dateRange !== "ALL"

  if (!canViewHistory) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar isMobileOpen={isMobileSidebarOpen} onMobileClose={() => setIsMobileSidebarOpen(false)} />
        <div className="flex flex-1 flex-col">
          <Header onMobileMenuToggle={() => setIsMobileSidebarOpen((s) => !s)} />
          <main className="flex-1 p-6">
            <Card className="border-dashed">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-amber-500" />
                  Sin permisos
                </CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground">
                Solo ADMIN_SEDE y ADMIN_SISTEMA pueden ver el historial de cajas.
              </CardContent>
            </Card>
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar isMobileOpen={isMobileSidebarOpen} onMobileClose={() => setIsMobileSidebarOpen(false)} />
      <div className="flex flex-1 flex-col min-w-0">
        <Header onMobileMenuToggle={() => setIsMobileSidebarOpen((s) => !s)} />
        <main className="flex-1 overflow-auto">
          <div className="p-4 lg:p-6 space-y-6">
            {/* Header con título y selector de sede */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Historial de Cajas</h1>
                <p className="text-muted-foreground mt-1">
                  Gestiona y visualiza todas las sesiones de caja
                </p>
              </div>
              {isAdminSistema && (
                <div className="w-full sm:w-[280px]">
                  <Select value={selectedSedeId} onValueChange={setSelectedSedeId}>
                    <SelectTrigger className="h-10">
                      <Building2 className="h-4 w-4 mr-2 text-muted-foreground" />
                      <SelectValue placeholder="Selecciona sede" />
                    </SelectTrigger>
                    <SelectContent>
                      {sedes.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.nombre}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {/* Dashboard de KPIs */}
            <KpiContainerWrapper
              {...(!isPerformanceMode && { variants: containerVariants, initial: "hidden", animate: "visible" })}
              className="grid grid-cols-2 lg:grid-cols-4 gap-3"
            >
              <KpiCardWrapper {...(!isPerformanceMode && { variants: itemVariants })}>
                <Card className="border-l-4 border-l-emerald-500 overflow-hidden">
                  <CardContent className="p-3 sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] sm:text-sm font-medium text-muted-foreground leading-tight">Total Ventas</p>
                        <p className="text-lg sm:text-2xl font-bold mt-0.5 truncate">{formatMoney(filteredKpis.totalVentas)}</p>
                      </div>
                      <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center shrink-0">
                        <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600" />
                      </div>
                    </div>
                    <p className="text-[10px] sm:text-xs text-muted-foreground mt-1.5">
                      {filteredKpis.totalSesiones} sesiones
                    </p>
                  </CardContent>
                </Card>
              </KpiCardWrapper>

              <KpiCardWrapper {...(!isPerformanceMode && { variants: itemVariants })}>
                <Card className="border-l-4 border-l-blue-500 overflow-hidden">
                  <CardContent className="p-3 sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] sm:text-sm font-medium text-muted-foreground leading-tight">Promedio/Sesión</p>
                        <p className="text-lg sm:text-2xl font-bold mt-0.5 truncate">{formatMoney(filteredKpis.promedioVentas)}</p>
                      </div>
                      <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center shrink-0">
                        <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                      </div>
                    </div>
                    <p className="text-[10px] sm:text-xs text-muted-foreground mt-1.5">
                      Venta promedio
                    </p>
                  </CardContent>
                </Card>
              </KpiCardWrapper>

              <KpiCardWrapper {...(!isPerformanceMode && { variants: itemVariants })}>
                <Card className="border-l-4 border-l-emerald-500 overflow-hidden">
                  <CardContent className="p-3 sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] sm:text-sm font-medium text-muted-foreground leading-tight">Cuadradas</p>
                        <p className="text-lg sm:text-2xl font-bold mt-0.5">{filteredKpis.sesionesCuadradas}</p>
                      </div>
                      <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600" />
                      </div>
                    </div>
                    <p className="text-[10px] sm:text-xs text-emerald-600 mt-1.5">
                      {filteredKpis.totalSesiones > 0 ? Math.round((filteredKpis.sesionesCuadradas / filteredKpis.totalSesiones) * 100) : 0}% del total
                    </p>
                  </CardContent>
                </Card>
              </KpiCardWrapper>

              <KpiCardWrapper {...(!isPerformanceMode && { variants: itemVariants })}>
                <Card className="border-l-4 border-l-amber-500 overflow-hidden">
                  <CardContent className="p-3 sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] sm:text-sm font-medium text-muted-foreground leading-tight">Discrepancias</p>
                        <p className="text-lg sm:text-2xl font-bold mt-0.5">{filteredKpis.sesionesConDiferencia}</p>
                      </div>
                      <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-amber-100 dark:bg-amber-950 flex items-center justify-center shrink-0">
                        <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-amber-600" />
                      </div>
                    </div>
                    <p className="text-[10px] sm:text-xs text-amber-600 mt-1.5">
                      Requieren revisión
                    </p>
                  </CardContent>
                </Card>
              </KpiCardWrapper>
            </KpiContainerWrapper>

            {/* Barra de búsqueda y filtros */}
            <Card className="overflow-hidden">
              <CardContent className="p-4">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Buscar por usuario, sede o ID..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 h-10"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery("")}
                          className="absolute right-3 top-1/2 -translate-y-1/2"
                        >
                          <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                        </button>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => setShowFilters(!showFilters)}
                      className={cn(
                        "h-10 gap-2",
                        hasActiveFilters && "border-amber-500 text-amber-600"
                      )}
                    >
                      <Calendar className="h-4 w-4" />
                      Filtrar fecha
                      {hasActiveFilters && (
                        <Badge variant="secondary" className="ml-1 h-5 px-1.5">
                          {[filterEstado, filterModo, dateRange].filter(f => f !== "ALL").length + (searchQuery ? 1 : 0)}
                        </Badge>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        // Exportar a CSV
                        const csv = [
                          ["Código", "Método", "Monto", "Fecha"],
                          ...filteredSessions.flatMap(s => {
                            const detail = detailsBySession[s.id]
                            return detail?.pagos?.map(p => [
                              p.pedidoCodigo,
                              p.metodoPago,
                              p.monto,
                              p.fechaPago
                            ]) || []
                          })
                        ].map(row => row.join(",")).join("\n")
                        
                        const blob = new Blob([csv], { type: "text/csv" })
                        const url = window.URL.createObjectURL(blob)
                        const a = document.createElement("a")
                        a.href = url
                        a.download = `historial-ventas-${new Date().toISOString().split("T")[0]}.csv`
                        a.click()
                        window.URL.revokeObjectURL(url)
                        toast.success("Historial exportado")
                      }}
                      className="h-10 gap-2"
                    >
                      <Download className="h-4 w-4" />
                      Exportar
                    </Button>
                    {hasActiveFilters && (
                      <Button variant="ghost" onClick={clearFilters} className="h-10 gap-2">
                        <X className="h-4 w-4" />
                        Limpiar
                      </Button>
                    )}
                  </div>

                  <AnimatePresenceWrapper {...(!isPerformanceMode && { mode: "wait" })}>
                    {showFilters && (
                      <FilterWrapper
                        {...(!isPerformanceMode && {
                          initial: { height: 0, opacity: 0 },
                          animate: { height: "auto", opacity: 1 },
                          exit: { height: 0, opacity: 0 },
                          transition: { duration: 0.2 }
                        })}
                        className="overflow-hidden"
                      >
                        <Separator className="my-3" />
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                              Estado
                            </label>
                            <Select value={filterEstado} onValueChange={setFilterEstado}>
                              <SelectTrigger className="h-9">
                                <SelectValue placeholder="Todos los estados" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="ALL">Todos</SelectItem>
                                <SelectItem value="ABIERTA">Abierta</SelectItem>
                                <SelectItem value="CERRADA">Cerrada</SelectItem>
                                <SelectItem value="ARQUEADA">Arqueada</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                              Modo
                            </label>
                            <Select value={filterModo} onValueChange={setFilterModo}>
                              <SelectTrigger className="h-9">
                                <SelectValue placeholder="Todos los modos" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="ALL">Todos</SelectItem>
                                <SelectItem value="LIBRE">Libre</SelectItem>
                                <SelectItem value="RESERVADO">Reservado</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                              Período
                            </label>
                            <Select value={dateRange} onValueChange={setDateRange}>
                              <SelectTrigger className="h-9">
                                <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                                <SelectValue placeholder="Todo el tiempo" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="ALL">Todo el tiempo</SelectItem>
                                <SelectItem value="TODAY">Hoy</SelectItem>
                                <SelectItem value="YESTERDAY">Ayer</SelectItem>
                                <SelectItem value="WEEK">Últimos 7 días</SelectItem>
                                <SelectItem value="MONTH">Últimos 30 días</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </FilterWrapper>
                    )}
                  </AnimatePresenceWrapper>

                  {hasActiveFilters && (
                    <div className="flex flex-wrap gap-2">
                      {searchQuery && (
                        <Badge variant="secondary" className="gap-1">
                          Búsqueda: {searchQuery}
                          <button onClick={() => setSearchQuery("")}>
                            <X className="h-3 w-3 ml-1" />
                          </button>
                        </Badge>
                      )}
                      {filterEstado !== "ALL" && (
                        <Badge variant="secondary" className="gap-1">
                          Estado: {filterEstado}
                          <button onClick={() => setFilterEstado("ALL")}>
                            <X className="h-3 w-3 ml-1" />
                          </button>
                        </Badge>
                      )}
                      {filterModo !== "ALL" && (
                        <Badge variant="secondary" className="gap-1">
                          Modo: {filterModo}
                          <button onClick={() => setFilterModo("ALL")}>
                            <X className="h-3 w-3 ml-1" />
                          </button>
                        </Badge>
                      )}
                      {dateRange !== "ALL" && (
                        <Badge variant="secondary" className="gap-1">
                          {dateRange === "TODAY" ? "Hoy" :
                           dateRange === "YESTERDAY" ? "Ayer" :
                           dateRange === "WEEK" ? "Últimos 7 días" :
                           dateRange === "MONTH" ? "Últimos 30 días" : dateRange}
                          <button onClick={() => setDateRange("ALL")}>
                            <X className="h-3 w-3 ml-1" />
                          </button>
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Lista de sesiones */}
            <div className="space-y-3">
              {loading ? (
                // Skeleton loaders
                Array.from({ length: 3 }).map((_, i) => (
                  <Card key={i} className="overflow-hidden">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-1/3" />
                          <Skeleton className="h-3 w-1/4" />
                          <div className="grid grid-cols-4 gap-2 mt-4">
                            <Skeleton className="h-16" />
                            <Skeleton className="h-16" />
                            <Skeleton className="h-16" />
                            <Skeleton className="h-16" />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : filteredSessions.length === 0 ? (
                <Card className="border-dashed">
                  <CardContent className="p-8 text-center">
                    <div className="h-16 w-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                      <Receipt className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="font-semibold text-lg">No se encontraron sesiones</h3>
                    <p className="text-muted-foreground mt-1">
                      {hasActiveFilters
                        ? "Intenta ajustar los filtros de búsqueda"
                        : "No hay sesiones de caja registradas para esta sede"}
                    </p>
                    {hasActiveFilters && (
                      <Button variant="outline" onClick={clearFilters} className="mt-4">
                        Limpiar filtros
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <AnimatePresenceWrapper {...(!isPerformanceMode && { mode: "popLayout" })}>
                  {filteredSessions.slice(0, visibleCount).map((session) => {
                    const estadoMeta = getEstadoMeta(session.estado)
                    const diffMeta = differenceMeta(session.diferencia)
                    const DiffIcon = diffMeta.icon
                    const EstadoIcon = estadoMeta.icon
                    const isOpen = openSessionId === session.id
                    const detail = detailsBySession[session.id]

                    return (
                      <SessionItemWrapper
                        key={session.id}
                        {...(!isPerformanceMode && {
                          variants: itemVariants,
                          initial: "hidden",
                          animate: "visible",
                          exit: { opacity: 0, scale: 0.95 },
                          layout: true
                        })}
                      >
                        <Card className={cn(
                          "overflow-hidden transition-all duration-200",
                          isOpen ? "ring-2 ring-primary/20 shadow-lg" : "hover:shadow-md"
                        )}>
                          <button
                            type="button"
                            className="w-full text-left"
                            onClick={() => setOpenSessionId(isOpen ? null : session.id)}
                          >
                            <CardContent className="p-4 lg:p-5">
                              {/* Header de la sesión */}
                              <div className="flex items-start gap-4">
                                {/* Avatar del usuario */}
                                <div className="hidden sm:flex h-12 w-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 items-center justify-center shrink-0">
                                  <User className="h-6 w-6 text-primary" />
                                </div>

                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h3 className="font-semibold text-base lg:text-lg">
                                        {session.usuarioNombre}
                                      </h3>
                                      <Badge className={cn("gap-1", estadoMeta.cls)}>
                                        <EstadoIcon className="h-3 w-3" />
                                        {estadoMeta.label}
                                      </Badge>
                                      <Badge variant="outline" className="text-[10px]">
                                        {session.modo}
                                      </Badge>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                      <Clock className="h-4 w-4" />
                                      <span>{formatDateTime(session.fechaApertura)}</span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                      <MapPin className="h-3.5 w-3.5" />
                                      {session.sedeNombre}
                                    </span>
                                    {session.fechaCierre && (
                                      <span className="flex items-center gap-1">
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        Cerrado: {formatDate(session.fechaCierre)}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Toggle icon */}
                                <div className="shrink-0">
                                  {isOpen ? (
                                    <ChevronUp className="h-5 w-5 text-muted-foreground" />
                                  ) : (
                                    <ChevronDown className="h-5 w-5 text-muted-foreground" />
                                  )}
                                </div>
                              </div>

                              {/* Cards de montos */}
                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
                                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 dark:border-blue-800 dark:bg-blue-950/30">
                                  <div className="flex items-center gap-2 mb-1">
                                    <div className="h-6 w-6 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                                      <Wallet className="h-3 w-3 text-blue-600" />
                                    </div>
                                    <p className="text-[10px] uppercase tracking-wider text-blue-600 dark:text-blue-300 font-medium">Apertura</p>
                                  </div>
                                  <p className="text-lg font-bold text-blue-800 dark:text-blue-200">{formatMoney(session.montoApertura)}</p>
                                </div>

                                <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-3 dark:border-violet-800 dark:bg-violet-950/30">
                                  <div className="flex items-center gap-2 mb-1">
                                    <div className="h-6 w-6 rounded-full bg-violet-100 dark:bg-violet-900 flex items-center justify-center">
                                      <DollarSign className="h-3 w-3 text-violet-600" />
                                    </div>
                                    <p className="text-[10px] uppercase tracking-wider text-violet-600 dark:text-violet-300 font-medium">Sistema</p>
                                  </div>
                                  <p className="text-lg font-bold text-violet-800 dark:text-violet-200">{formatMoney(session.montoSistema)}</p>
                                </div>

                                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
                                  <div className="flex items-center gap-2 mb-1">
                                    <div className="h-6 w-6 rounded-full bg-amber-100 dark:bg-amber-900 flex items-center justify-center">
                                      <Lock className="h-3 w-3 text-amber-600" />
                                    </div>
                                    <p className="text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-300 font-medium">Cierre</p>
                                  </div>
                                  <p className="text-lg font-bold text-amber-800 dark:text-amber-200">{formatMoney(session.montoCierre)}</p>
                                </div>

                                <div className={cn("rounded-xl border p-3", diffMeta.cls)}>
                                  <div className="flex items-center gap-2 mb-1">
                                    <div className={cn("h-6 w-6 rounded-full flex items-center justify-center", diffMeta.iconColor.replace("text-", "bg-").replace("600", "100").replace("300", "900"))}>
                                      <DiffIcon className={cn("h-3 w-3", diffMeta.iconColor)} />
                                    </div>
                                    <p className="text-[10px] uppercase tracking-wider font-medium opacity-80">{diffMeta.label}</p>
                                  </div>
                                  <p className="text-lg font-bold">{formatMoney(session.diferencia)}</p>
                                </div>
                              </div>
                            </CardContent>
                          </button>

                          {/* Detalle expandible */}
                          <AnimatePresenceWrapper {...(!isPerformanceMode && { mode: "wait" })}>
                            {isOpen && (
                              <DetailWrapper
                                {...(!isPerformanceMode && {
                                  initial: { height: 0, opacity: 0 },
                                  animate: { height: "auto", opacity: 1 },
                                  exit: { height: 0, opacity: 0 },
                                  transition: { duration: 0.2 }
                                })}
                              >
                                <Separator />
                                <CardContent className="p-4 lg:p-5 bg-muted/30 dark:bg-muted/10">
                                  {loadingDetailId === session.id ? (
                                    <div className="space-y-3">
                                      <Skeleton className="h-8 w-48" />
                                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                                        <Skeleton className="h-20" />
                                        <Skeleton className="h-20" />
                                        <Skeleton className="h-20" />
                                        <Skeleton className="h-20" />
                                      </div>
                                    </div>
                                  ) : (
                                    <Tabs defaultValue="estado" className="space-y-4">
                                      <TabsList className="grid grid-cols-4 w-full lg:w-[560px] bg-background">
                                        <TabsTrigger value="estado" className="gap-2">
                                          <Wallet className="h-4 w-4" />
                                          <span className="hidden sm:inline">Estado</span>
                                        </TabsTrigger>
                                        <TabsTrigger value="pagos" className="gap-2">
                                          <Receipt className="h-4 w-4" />
                                          <span className="hidden sm:inline">Pagos</span>
                                          {detail?.pagos?.length > 0 && (
                                            <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                                              {detail.pagos.length}
                                            </Badge>
                                          )}
                                        </TabsTrigger>
                                        <TabsTrigger value="anulaciones" className="gap-2">
                                          <Ban className="h-4 w-4" />
                                          <span className="hidden sm:inline">Anulaciones</span>
                                          {detail?.anulaciones?.length > 0 && (
                                            <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                                              {detail.anulaciones.length}
                                            </Badge>
                                          )}
                                        </TabsTrigger>
                                        <TabsTrigger value="movimientos" className="gap-2">
                                          <ArrowRightLeft className="h-4 w-4" />
                                          <span className="hidden sm:inline">Movimientos</span>
                                          {detail?.movimientos?.length > 0 && (
                                            <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                                              {detail.movimientos.length}
                                            </Badge>
                                          )}
                                        </TabsTrigger>
                                      </TabsList>

                                      <TabsContent value="estado" className="space-y-4 mt-4">
                                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                                          <div className="rounded-xl bg-background p-4 border">
                                            <div className="flex items-center gap-2 text-muted-foreground mb-2">
                                              <DollarSign className="h-4 w-4" />
                                              <span className="text-xs font-medium">Total Ventas</span>
                                            </div>
                                            <p className="text-xl font-bold">{formatMoney(detail?.estado?.totalVentas)}</p>
                                          </div>

                                          <div className="rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 p-4 border border-emerald-200 dark:border-emerald-800">
                                            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-300 mb-2">
                                              <ArrowUpCircle className="h-4 w-4" />
                                              <span className="text-xs font-medium">Entradas</span>
                                            </div>
                                            <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300">{formatMoney(detail?.estado?.totalEntradas)}</p>
                                          </div>

                                          <div className="rounded-xl bg-red-50/50 dark:bg-red-950/20 p-4 border border-red-200 dark:border-red-800">
                                            <div className="flex items-center gap-2 text-red-600 dark:text-red-300 mb-2">
                                              <ArrowDownCircle className="h-4 w-4" />
                                              <span className="text-xs font-medium">Salidas</span>
                                            </div>
                                            <p className="text-xl font-bold text-red-700 dark:text-red-300">{formatMoney(detail?.estado?.totalSalidas)}</p>
                                          </div>

                                          <div className="rounded-xl bg-violet-50/50 dark:bg-violet-950/20 p-4 border border-violet-200 dark:border-violet-800">
                                            <div className="flex items-center gap-2 text-violet-600 dark:text-violet-300 mb-2">
                                              <Wallet className="h-4 w-4" />
                                              <span className="text-xs font-medium">Saldo Esperado</span>
                                            </div>
                                            <p className="text-xl font-bold text-violet-700 dark:text-violet-300">{formatMoney(detail?.estado?.saldoEsperado)}</p>
                                          </div>
                                        </div>

                                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                                          <div className="rounded-xl bg-background p-4 border">
                                            <div className="flex items-center gap-2 text-muted-foreground mb-2">
                                              <Banknote className="h-4 w-4" />
                                              <span className="text-xs font-medium">Efectivo</span>
                                            </div>
                                            <p className="text-lg font-bold">{formatMoney(detail?.estado?.totalEfectivo)}</p>
                                          </div>

                                          <div className="rounded-xl bg-background p-4 border">
                                            <div className="flex items-center gap-2 text-muted-foreground mb-2">
                                              <Smartphone className="h-4 w-4" />
                                              <span className="text-xs font-medium">Digitales</span>
                                            </div>
                                            <p className="text-lg font-bold">{formatMoney(detail?.estado?.totalDigitales)}</p>
                                          </div>

                                          <div className="rounded-xl bg-background p-4 border">
                                            <div className="flex items-center gap-2 text-muted-foreground mb-2">
                                              <CreditCard className="h-4 w-4" />
                                              <span className="text-xs font-medium">Tarjetas</span>
                                            </div>
                                            <p className="text-lg font-bold">{formatMoney(detail?.estado?.totalTarjetas)}</p>
                                          </div>
                                        </div>

                                        <div className="rounded-xl bg-background p-4 border">
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                              <ShoppingBag className="h-4 w-4" />
                                              <span className="text-xs font-medium">Pedidos Cobrados</span>
                                            </div>
                                            <p className="text-2xl font-bold">{detail?.estado?.cantidadPedidos ?? 0}</p>
                                          </div>
                                        </div>
                                      </TabsContent>

                                      <TabsContent value="pagos" className="mt-4">
                                        {(!detail?.pagos || detail.pagos.length === 0) ? (
                                          <div className="text-center py-8 text-muted-foreground">
                                            <Receipt className="h-12 w-12 mx-auto mb-3 opacity-50" />
                                            <p>Sin pagos registrados en esta sesión</p>
                                          </div>
                                        ) : (
                                          <ScrollArea className="h-[300px] rounded-xl border bg-background">
                                            <div className="divide-y">
                                              {detail.pagos.map((pago) => (
                                                <div
                                                  key={pago.id}
                                                  className="p-3 hover:bg-muted/50 transition-colors flex items-center justify-between gap-4"
                                                >
                                                  <div className="flex items-center gap-3 min-w-0">
                                                    <div className={cn(
                                                      "h-9 w-9 rounded-full flex items-center justify-center shrink-0",
                                                      getMetodoPagoColor(pago.metodoPago).split(" ")[0]
                                                    )}>
                                                      {getMetodoPagoIcon(pago.metodoPago)}
                                                    </div>
                                                    <div className="min-w-0">
                                                      <p className="font-medium text-sm truncate">{pago.pedidoCodigo}</p>
                                                      <p className="text-xs text-muted-foreground">
                                                        {formatDateTime(pago.fechaPago)}
                                                      </p>
                                                    </div>
                                                  </div>
                                                  <div className="flex items-center gap-2 shrink-0">
                                                    <Button
                                                      variant="ghost"
                                                      size="icon"
                                                      className="h-8 w-8"
                                                      onClick={() => handleViewPedidoDetail(pago)}
                                                      title="Ver detalle de productos"
                                                    >
                                                      <Eye className="h-4 w-4" />
                                                    </Button>
                                                    <div className="text-right">
                                                      <p className="font-bold">{formatMoney(pago.monto)}</p>
                                                    </div>
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          </ScrollArea>
                                        )}
                                      </TabsContent>

                                      <TabsContent value="anulaciones" className="mt-4">
                                        {(!detail?.anulaciones || detail.anulaciones.length === 0) ? (
                                          <div className="text-center py-8 text-muted-foreground">
                                            <Ban className="h-12 w-12 mx-auto mb-3 opacity-50" />
                                            <p>Sin pedidos anulados en esta sesión</p>
                                          </div>
                                        ) : (
                                          <ScrollArea className="h-[300px] rounded-xl border bg-background">
                                            <div className="divide-y">
                                              {detail.anulaciones.map((anulacion) => (
                                                <div key={anulacion.pedidoId} className="p-3 hover:bg-muted/50 transition-colors">
                                                  <div className="flex items-start justify-between gap-3">
                                                    <div className="min-w-0">
                                                      <div className="flex items-center gap-2 flex-wrap">
                                                        <p className="font-semibold text-sm">{anulacion.codigo}</p>
                                                        <Badge variant="outline" className="text-[10px] h-5 border-red-200 bg-red-50 text-red-700">
                                                          Anulado
                                                        </Badge>
                                                      </div>
                                                      <p className="text-xs text-muted-foreground mt-1">
                                                        {getTipoPedidoLabel(anulacion.tipo, anulacion.mesaNumero, anulacion.clienteNombre)}
                                                      </p>

                                                      <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2">
                                                        <p className="text-[10px] uppercase tracking-wide text-red-700 font-semibold">Motivo</p>
                                                        <p className="text-xs text-red-800 mt-1 leading-relaxed">
                                                          {anulacion.motivoAnulacion || "Sin motivo registrado"}
                                                        </p>
                                                      </div>

                                                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                                        <span className="inline-flex items-center gap-1">
                                                          <User className="h-3.5 w-3.5" />
                                                          {anulacion.anuladoPorNombre || "Sin usuario"}
                                                        </span>
                                                        <span className="inline-flex items-center gap-1">
                                                          <Clock className="h-3.5 w-3.5" />
                                                          {formatDateTime(anulacion.anuladoEn)}
                                                        </span>
                                                      </div>
                                                    </div>

                                                    <div className="text-right shrink-0">
                                                      <p className="text-sm font-extrabold text-primary">{formatMoney(anulacion.total)}</p>
                                                      <p className="text-[10px] text-muted-foreground mt-1 truncate max-w-28">
                                                        {anulacion.mozoNombre}
                                                      </p>
                                                    </div>
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          </ScrollArea>
                                        )}
                                      </TabsContent>

                                      <TabsContent value="movimientos" className="mt-4">
                                        {(!detail?.movimientos || detail.movimientos.length === 0) ? (
                                          <div className="text-center py-8 text-muted-foreground">
                                            <ArrowRightLeft className="h-12 w-12 mx-auto mb-3 opacity-50" />
                                            <p>Sin movimientos registrados en esta sesión</p>
                                          </div>
                                        ) : (
                                          <ScrollArea className="h-[300px] rounded-xl border bg-background">
                                            <div className="divide-y">
                                              {detail.movimientos.map((mov) => (
                                                <div
                                                  key={mov.id}
                                                  className="p-3 hover:bg-muted/50 transition-colors"
                                                >
                                                  <div className="flex items-start justify-between gap-4">
                                                    <div className="flex items-start gap-3 min-w-0">
                                                      <div className={cn(
                                                        "h-9 w-9 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                                                        mov.tipo === "ENTRADA"
                                                          ? "bg-emerald-100 dark:bg-emerald-900"
                                                          : "bg-red-100 dark:bg-red-900"
                                                      )}>
                                                        {mov.tipo === "ENTRADA" ? (
                                                          <ArrowUpCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                                        ) : (
                                                          <ArrowDownCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                                                        )}
                                                      </div>
                                                      <div className="min-w-0">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                          <p className="font-medium text-sm">{mov.concepto}</p>
                                                          <Badge variant="outline" className={cn("text-[10px]", getCategoriaColor(mov.categoria))}>
                                                            {mov.categoria.replace(/_/g, " ")}
                                                          </Badge>
                                                        </div>
                                                        <p className="text-xs text-muted-foreground mt-1">
                                                          {formatDateTime(mov.createdAt)}
                                                        </p>
                                                        {mov.notas && (
                                                          <p className="text-xs text-muted-foreground mt-1 italic">
                                                            &ldquo;{mov.notas}&rdquo;
                                                          </p>
                                                        )}
                                                      </div>
                                                    </div>
                                                    <div className={cn(
                                                      "font-bold shrink-0",
                                                      mov.tipo === "ENTRADA"
                                                        ? "text-emerald-600 dark:text-emerald-400"
                                                        : "text-red-600 dark:text-red-400"
                                                    )}>
                                                      {mov.tipo === "ENTRADA" ? "+" : "-"}
                                                      {formatMoney(mov.monto).replace("S/ ", "")}
                                                    </div>
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          </ScrollArea>
                                        )}
                                      </TabsContent>
                                    </Tabs>
                                  )}
                                </CardContent>
                              </DetailWrapper>
                            )}
                          </AnimatePresenceWrapper>
                        </Card>
                      </SessionItemWrapper>
                    )
                  })}
                </AnimatePresenceWrapper>
              )}
              
              {/* Botón Cargar más */}
              {filteredSessions.length > visibleCount && (
                <div className="flex justify-center pt-4">
                  <Button
                    variant="outline"
                    onClick={() => setVisibleCount(prev => prev + 10)}
                    className="gap-2"
                  >
                    Cargar más
                    <Badge variant="secondary">
                      {filteredSessions.length - visibleCount} restantes
                    </Badge>
                  </Button>
                </div>
              )}
            </div>

            {/* Footer info */}
            <Card className="bg-gradient-to-r from-orange-50/80 via-amber-50/80 to-yellow-50/80 border-orange-200/60 dark:from-orange-950/30 dark:via-amber-950/20 dark:to-yellow-950/30 dark:border-orange-900/40">
              <CardContent className="p-4 flex items-start gap-3 text-sm">
                <div className="h-8 w-8 rounded-full bg-orange-100 dark:bg-orange-900/50 flex items-center justify-center shrink-0">
                  <Wallet className="h-4 w-4 text-orange-600 dark:text-orange-300" />
                </div>
                <div>
                  <p className="font-semibold text-orange-800 dark:text-orange-200">Guía de arqueo</p>
                  <p className="text-orange-700 dark:text-orange-300 text-xs mt-1 leading-relaxed">
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"></span>Apertura</span>{" "}
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-violet-500"></span>Sistema</span>{" "}
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500"></span>Cierre</span>{" "}
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span>Cuadrado</span>{" "}
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"></span>Sobrante</span>{" "}
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span>Faltante</span>
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>

      {/* Modal/Sheet de detalle del pedido */}
      <Sheet open={!!selectedPedido} onOpenChange={() => setSelectedPedido(null)}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <UtensilsCrossed className="h-5 w-5" />
              Detalle del Pedido
            </SheetTitle>
            <SheetDescription>
              {selectedPedido?.pedidoCodigo}
            </SheetDescription>
          </SheetHeader>
          
          <div className="mt-6 space-y-4">
            {loadingPedidoItems ? (
              <div className="space-y-2">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
            ) : pedidoItems.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Receipt className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No se encontraron productos</p>
              </div>
            ) : (
              <>
                <ScrollArea className="h-[400px] rounded-xl border">
                  <div className="divide-y">
                    {pedidoItems.map((item, idx) => (
                      <div key={idx} className="p-3 flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{item.productoNombre}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.cantidad} x S/ {item.precioUnitario.toFixed(2)}
                          </p>
                        </div>
                        <p className="font-bold text-sm">S/ {item.subtotal.toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
                
                <div className="rounded-xl bg-muted p-4 space-y-2">
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span className="text-orange-500">S/ {pedidoItems.reduce((sum, i) => sum + i.subtotal, 0).toFixed(2)}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
