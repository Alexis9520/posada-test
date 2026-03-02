"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { usePerformance } from "@/app/contexts/PerformanceContext"
import { usePOSStore } from "@/lib/store"
import { toast } from "react-hot-toast"
import {
  ShoppingBag,
  Calculator,
  TrendingUp,
  Download,
  Lock,
  Wallet,
  CreditCard,
  Smartphone,
  Building2,
  Banknote,
  BarChart3,
  ArrowDownCircle,
  ArrowUpCircle,
  Receipt,
  Eye,
  UtensilsCrossed,
  ChevronDown,
  ChevronRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type {
  CashSession,
  Transaction,
  SalesByHour,
  PaymentMethodSummary,
  CashMovement,
  CashierPaymentGroup,
  OperacionCobroResumen,
  PedidoCobroResumen,
} from "../types/cashier.types"
import { API_URL } from "@/lib/config"

interface ResumenViewProps {
  session: CashSession
  transactions: Transaction[]
  groupedPayments: CashierPaymentGroup[]
  movements: CashMovement[]
  salesByHour: SalesByHour[]
  paymentSummary: PaymentMethodSummary[]
  pendingOrdersCount?: number
  onCloseCash: () => void
  onPrintSaleTicket?: (pedidoId: string, pedidoCodigo?: string) => Promise<boolean>
  onPrintOperationTicket?: (operacionPagoId: string) => Promise<boolean>
}

export function ResumenView({
  session,
  transactions,
  groupedPayments,
  movements,
  salesByHour,
  paymentSummary,
  pendingOrdersCount = 0,
  onCloseCash,
  onPrintSaleTicket,
  onPrintOperationTicket,
}: ResumenViewProps) {
  const [activeTab, setActiveTab] = useState("general")
  const router = useRouter()
  const { isPerformanceMode } = usePerformance()
  const { currentUser } = usePOSStore()
  
  // Detectar si es mozo (solo ve historial de ventas)
  const isWaiter = currentUser?.role === "waiter" || currentUser?.backendRole === "MOZO"
  
  // Paginación
  const [visibleCount, setVisibleCount] = useState(10)
  const [expandedPedidos, setExpandedPedidos] = useState<Set<string>>(new Set())
  
  const [resumenByPedidoId, setResumenByPedidoId] = useState<Record<string, PedidoCobroResumen>>({})
  const [selectedPedidoResumen, setSelectedPedidoResumen] = useState<PedidoCobroResumen | null>(null)
  const [selectedOperacion, setSelectedOperacion] = useState<OperacionCobroResumen | null>(null)
  const [loadingResumenPedido, setLoadingResumenPedido] = useState(false)
  
  // API_URL importado desde lib/config para usar el proxy correctamente

  const maxSales = salesByHour.length > 0 ? Math.max(...salesByHour.map(s => s.ventas)) : 0
  const hasSalesData = salesByHour.some((entry) => entry.ventas > 0)
  const movimientosOrdenados = [...movements].sort((a, b) => {
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0
    return bTime - aTime
  })
  const totalEntradasMovimientos = movimientosOrdenados
    .filter((mov) => mov.tipo === "ENTRADA")
    .reduce((sum, mov) => sum + mov.monto, 0)
  const totalSalidasMovimientos = movimientosOrdenados
    .filter((mov) => mov.tipo === "SALIDA")
    .reduce((sum, mov) => sum + mov.monto, 0)
  const totalEntradas = session.totalEntradas ?? totalEntradasMovimientos
  const totalSalidas = session.totalSalidas ?? totalSalidasMovimientos
  const totalEfectivo = session.totalEfectivo ?? 0
  const balanceMovimientos = totalEntradas - totalSalidas
  const expectedCashAmount = session.montoSistema ?? (session.montoApertura + totalEfectivo + totalEntradas - totalSalidas)

  // Calcular estadísticas por método
  const totalTransacciones = paymentSummary.reduce((acc, p) => acc + p.cantidad, 0)
  const promedioPorTransaccion = session.totalVentas / (totalTransacciones || 1)

  const hasPendingOrders = pendingOrdersCount > 0

  const groupedFallback: CashierPaymentGroup[] = transactions.reduce((acc, tx) => {
    const key = tx.pedidoId
    if (!key) return acc
    const found = acc.find((g) => g.pedidoId === key)
    const fecha = tx.fechaPago || new Date().toISOString()
    if (!found) {
      acc.push({
        pedidoId: key,
        pedidoCodigo: tx.pedidoCodigo,
        totalPagadoPedido: tx.monto,
        cantidadPagos: 1,
        fechaPrimerPago: fecha,
        fechaUltimoPago: fecha,
        pagos: [{
          id: tx.id,
          pedidoId: tx.pedidoId,
          pedidoCodigo: tx.pedidoCodigo,
          monto: tx.monto,
          propina: 0,
          metodoPago: tx.metodoPago,
          referencia: tx.referencia,
          fechaPago: fecha,
          operacionPagoId: tx.operacionPagoId || tx.id,
          vuelto: undefined,
        }],
      })
      return acc
    }
    found.pagos.push({
      id: tx.id,
      pedidoId: tx.pedidoId,
      pedidoCodigo: tx.pedidoCodigo,
      monto: tx.monto,
      propina: 0,
      metodoPago: tx.metodoPago,
      referencia: tx.referencia,
      fechaPago: fecha,
      operacionPagoId: tx.operacionPagoId || tx.id,
      vuelto: undefined,
    })
    found.totalPagadoPedido += tx.monto
    found.cantidadPagos += 1
    if (new Date(fecha).getTime() < new Date(found.fechaPrimerPago).getTime()) {
      found.fechaPrimerPago = fecha
    }
    if (new Date(fecha).getTime() > new Date(found.fechaUltimoPago).getTime()) {
      found.fechaUltimoPago = fecha
    }
    return acc
  }, [] as CashierPaymentGroup[])

  const groupedSales = (groupedPayments.length > 0 ? groupedPayments : groupedFallback)
    .map((grupo) => ({
      ...grupo,
      pagos: [...grupo.pagos].sort((a, b) => new Date(b.fechaPago).getTime() - new Date(a.fechaPago).getTime()),
    }))
    .sort((a, b) => new Date(b.fechaUltimoPago).getTime() - new Date(a.fechaUltimoPago).getTime())

  const togglePedido = (pedidoId: string) => {
    setExpandedPedidos((prev) => {
      const next = new Set(prev)
      if (next.has(pedidoId)) {
        next.delete(pedidoId)
      } else {
        next.add(pedidoId)
      }
      return next
    })
  }

  const formatMovementDate = (value?: string) => {
    if (!value) return "--"
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) return value
    return parsed.toLocaleString("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
  }

  // Wrappers condicionales para modo de bajo rendimiento
  const ContainerWrapper = isPerformanceMode ? "div" : motion.div
  const CardWrapper = isPerformanceMode ? "div" : motion.div
  const BarWrapper = isPerformanceMode ? "div" : motion.div

  const asRecord = (value: unknown): Record<string, unknown> => {
    return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {}
  }

  const mapResumenPedido = (data: unknown): PedidoCobroResumen => {
    const source = asRecord(data)
    const pedido = asRecord(source.pedido)
    const operaciones = Array.isArray(source.operaciones) ? source.operaciones : []

    return {
    pedido: {
      ...pedido,
      mesaNumero: pedido.mesaNumero ?? undefined,
    },
    total: Number(source.total ?? 0),
    totalPagado: Number(source.totalPagado ?? 0),
    totalPendiente: Number(source.totalPendiente ?? 0),
    operaciones: operaciones.map((operacionRaw) => {
      const operacion = asRecord(operacionRaw)
      const metodosRaw = Array.isArray(operacion.metodos) ? operacion.metodos : []
      const itemsRaw = Array.isArray(operacion.items) ? operacion.items : []

      return {
        operacionPagoId: String(operacion.operacionPagoId),
        fechaOperacion: String(operacion.fechaOperacion),
        totalOperacion: Number(operacion.totalOperacion ?? 0),
        propina: Number(operacion.propina ?? 0),
        vuelto: Number(operacion.vuelto ?? 0),
        metodos: metodosRaw.map((metodoRaw) => {
          const metodo = asRecord(metodoRaw)
          return {
            pagoId: String(metodo.pagoId),
            metodoPago: metodo.metodoPago,
            monto: Number(metodo.monto ?? 0),
            referencia: metodo.referencia ?? undefined,
            montoRecibido: metodo.montoRecibido != null ? Number(metodo.montoRecibido) : undefined,
            vuelto: metodo.vuelto != null ? Number(metodo.vuelto) : undefined,
          }
        }),
        items: itemsRaw.map((itemRaw) => {
          const item = asRecord(itemRaw)
          return {
            pagoDetalleItemId: String(item.pagoDetalleItemId),
            pedidoDetalleId: String(item.pedidoDetalleId),
            productoNombre: String(item.productoNombre || "Producto"),
            cantidad: Number(item.cantidad ?? 0),
            precioUnitario: Number(item.precioUnitario ?? 0),
            monto: Number(item.monto ?? 0),
            notas: item.notas ?? undefined,
          }
        }),
      }
    }),
  }
  }

  const loadResumenPedido = async (pedidoId: string): Promise<PedidoCobroResumen | null> => {
    if (!currentUser?.token) {
      toast.error("No hay sesión activa")
      return null
    }

    const cached = resumenByPedidoId[pedidoId]
    if (cached) return cached

    setLoadingResumenPedido(true)
    try {
      const response = await fetch(`${API_URL}/pedidos/${pedidoId}/resumen-cobros`, {
        headers: { Authorization: `Bearer ${currentUser.token}` },
      })
      if (!response.ok) {
        throw new Error(`Error ${response.status}`)
      }

      const data = await response.json()
      const mapped = mapResumenPedido(data)
      setResumenByPedidoId((prev) => ({ ...prev, [pedidoId]: mapped }))
      return mapped
    } catch {
      toast.error("No se pudo cargar el resumen de cobros")
      return null
    } finally {
      setLoadingResumenPedido(false)
    }
  }

  const handleViewPedido = async (pedidoId: string) => {
    const resumen = await loadResumenPedido(pedidoId)
    if (resumen) {
      setSelectedPedidoResumen(resumen)
    }
  }

  const handleViewPago = async (pedidoId: string, operacionPagoId: string) => {
    const resumen = await loadResumenPedido(pedidoId)
    if (!resumen) return

    const operacion = resumen.operaciones.find((op) => op.operacionPagoId === operacionPagoId)
    if (!operacion) {
      toast.error("No se encontró el detalle de la operación")
      return
    }

    setSelectedOperacion(operacion)
  }

  // Función para exportar a CSV
  const exportToCSV = () => {
    const csv = [
      ["Código", "Método", "Monto", "Items", "Hora", "Mozo", "Estado"],
      ...transactions.map(t => [
        t.pedidoCodigo,
        t.metodoPago,
        t.monto,
        t.items,
        t.hora,
        t.mozoNombre,
        t.estadoPago
      ])
    ].map(row => row.join(",")).join("\n")
    
    const blob = new Blob([csv], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `ventas-turno-${session.fechaApertura.split("T")[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
    toast.success("Ventas exportadas")
  }

  return (
    <ContainerWrapper
      {...(!isPerformanceMode && { initial: { opacity: 0, y: 20 } })}
      {...(!isPerformanceMode && { animate: { opacity: 1, y: 0 } })}
      {...(!isPerformanceMode && { exit: { opacity: 0, y: -20 } })}
      className={cn("space-y-4", !isWaiter && "pb-24 md:pb-20")}
    >
      {/* Header Cards - Solo para no-mozos */}
      {!isWaiter && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          <CardWrapper {...(!isPerformanceMode && { initial: { opacity: 0, y: 20 } })} {...(!isPerformanceMode && { animate: { opacity: 1, y: 0 } })} {...(!isPerformanceMode && { transition: { delay: 0.1 } })}>
            <Card className="border-border shadow-card overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Saldo Inicial</p>
                    <p className="text-2xl font-bold text-foreground mt-1">S/ {session.montoApertura.toFixed(2)}</p>
                  </div>
                  <div className="p-3 bg-secondary rounded-xl"><Wallet className="h-6 w-6 text-muted-foreground" /></div>
                </div>
              </CardContent>
            </Card>
          </CardWrapper>

          <CardWrapper {...(!isPerformanceMode && { initial: { opacity: 0, y: 20 } })} {...(!isPerformanceMode && { animate: { opacity: 1, y: 0 } })} {...(!isPerformanceMode && { transition: { delay: 0.2 } })}>
            <Card className="border-border shadow-card overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Ventas en Turno</p>
                    <p className="text-2xl font-bold text-primary mt-1">S/ {session.totalVentas.toFixed(2)}</p>
                    <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                      <TrendingUp className="h-3 w-3" />
                      <span>Efectivo + Contra entrega: S/ {totalEfectivo.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="p-3 bg-primary/10 rounded-xl"><ShoppingBag className="h-6 w-6 text-primary" /></div>
                </div>
              </CardContent>
            </Card>
          </CardWrapper>

          <CardWrapper {...(!isPerformanceMode && { initial: { opacity: 0, y: 20 } })} {...(!isPerformanceMode && { animate: { opacity: 1, y: 0 } })} {...(!isPerformanceMode && { transition: { delay: 0.3 } })}>
            <Card className="border-border shadow-card overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Efectivo Esperado en Caja</p>
                    <p className="text-2xl font-bold text-foreground mt-1">S/ {expectedCashAmount.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Apertura {session.montoApertura.toFixed(2)} + Efectivo/Contra entrega {totalEfectivo.toFixed(2)} + Entradas {totalEntradas.toFixed(2)} - Salidas {totalSalidas.toFixed(2)}
                    </p>
                  </div>
                  <div className="p-3 bg-secondary rounded-xl"><Calculator className="h-6 w-6 text-muted-foreground" /></div>
                </div>
              </CardContent>
            </Card>
          </CardWrapper>
        </div>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className={cn("grid w-full h-auto", isWaiter ? "grid-cols-1" : "grid-cols-3")}>
          <TabsTrigger value="general" className="text-xs md:text-sm">
            {isWaiter ? "Historial de Ventas" : "General"}
          </TabsTrigger>
          {!isWaiter && (
            <>
              <TabsTrigger value="metodos" className="text-xs md:text-sm">Por Metodo</TabsTrigger>
              <TabsTrigger value="movimientos" className="text-xs md:text-sm">Movimientos</TabsTrigger>
            </>
          )}
        </TabsList>

        {/* ============================================
            TAB 1: GENERAL 
            - Historial de transacciones
            - Gráfico de ventas por hora
        ============================================ */}
        <TabsContent value="general" className="space-y-4 mt-4">
          <div className={cn("grid gap-4", isWaiter ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-2")}>
            {/* Gráfico de ventas - Solo para no-mozos */}
            {!isWaiter && (
              <Card className="border-border shadow-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Ventas por Hora</CardTitle>
                  <CardDescription>Rendimiento del turno</CardDescription>
                </CardHeader>
                <CardContent>
                  {salesByHour.length === 0 ? (
                    <div className="h-[200px] rounded-xl border border-dashed border-border flex items-center justify-center text-sm text-muted-foreground">
                      Sin datos de ventas por hora
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Maximo por hora: S/ {maxSales.toFixed(2)}</span>
                        <span>{hasSalesData ? "Con ventas registradas" : "Sin ventas en este turno"}</span>
                      </div>

                      <div className="w-full overflow-x-auto pb-1">
                        <div
                          className="h-[220px] flex items-end gap-2"
                          style={{ width: `${Math.max(salesByHour.length * 34, 720)}px` }}
                        >
                          {salesByHour.map((data, i) => {
                            const barHeight = maxSales > 0
                              ? Math.max((data.ventas / maxSales) * 150, data.ventas > 0 ? 8 : 2)
                              : 2

                            return (
                              <div key={data.hora} className="w-6 shrink-0 h-full flex flex-col justify-end items-center gap-1">
                                <div className="w-full h-[170px] flex items-end rounded-md bg-secondary/30 overflow-hidden">
                                  <BarWrapper
                                    className={cn(
                                      "w-full rounded-t-sm",
                                      data.ventas > 0
                                        ? "bg-gradient-to-t from-primary to-orange-400"
                                        : "bg-muted"
                                    )}
                                    title={`S/ ${data.ventas.toFixed(2)} - ${data.hora}`}
                                    {...(!isPerformanceMode && { initial: { height: 0 } })}
                                    {...(!isPerformanceMode && { animate: { height: `${barHeight}px` } })}
                                    {...(!isPerformanceMode && { transition: { delay: i * 0.02, duration: 0.35 } })}
                                    style={isPerformanceMode ? { height: `${barHeight}px` } : undefined}
                                  />
                                </div>
                                <span className="text-[10px] text-muted-foreground">{data.horaLabel}</span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Métodos de pago resumen - Solo para no-mozos */}
            {!isWaiter && (
              <Card className="border-border shadow-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Por Método de Pago</CardTitle>
                <CardDescription>Distribución del ingreso</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {paymentSummary.map((item, idx) => (
                  <CardWrapper key={item.metodo} {...(!isPerformanceMode && { initial: { opacity: 0, x: -20 } })} {...(!isPerformanceMode && { animate: { opacity: 1, x: 0 } })} {...(!isPerformanceMode && { transition: { delay: idx * 0.1 } })} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                        {item.nombre}
                      </span>
                      <div className="flex items-center gap-4">
                        <span className="font-bold">S/ {item.monto.toFixed(2)}</span>
                        <span className="text-xs text-muted-foreground w-8 text-right">{item.porcentaje}%</span>
                      </div>
                    </div>
                    <Progress value={item.porcentaje} className="h-2" />
                  </CardWrapper>
                ))}
              </CardContent>
            </Card>
            )}
          </div>

          {/* Lista agrupada por pedido */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-foreground">Historial de Ventas</h3>
                <p className="text-sm text-muted-foreground">
                  Mostrando {Math.min(visibleCount, groupedSales.length)} de {groupedSales.length} pedidos agrupados
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="h-9" onClick={exportToCSV}>
                  <Download className="h-4 w-4 mr-2" />Exportar
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              {groupedSales.slice(0, visibleCount).map((grupo, i) => {
                const expanded = expandedPedidos.has(grupo.pedidoId)
                return (
                <CardWrapper
                  key={grupo.pedidoId}
                  {...(!isPerformanceMode && { initial: { opacity: 0, scale: 0.95 } })}
                  {...(!isPerformanceMode && { animate: { opacity: 1, scale: 1 } })}
                  {...(!isPerformanceMode && { transition: { delay: i * 0.05 } })}
                >
                  <Card className="border-border shadow-sm">
                    <CardContent className="p-0">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => togglePedido(grupo.pedidoId)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault()
                            togglePedido(grupo.pedidoId)
                          }
                        }}
                        className="w-full flex cursor-pointer items-center justify-between p-4 hover:bg-secondary/30 transition-colors"
                      >
                        <div className="flex items-center gap-3 text-left">
                          {expanded ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                          <div>
                            <p className="font-mono text-xs font-bold text-muted-foreground">{grupo.pedidoCodigo}</p>
                            <p className="text-xs text-muted-foreground">{grupo.cantidadPagos} pago(s) - ult. {new Date(grupo.fechaUltimoPago).toLocaleString("es-PE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-base md:text-lg font-bold text-foreground">S/ {grupo.totalPagadoPedido.toFixed(2)}</p>
                          <div className="mt-2 flex flex-wrap justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-[11px]"
                              onClick={(event) => {
                                event.stopPropagation()
                                void handleViewPedido(grupo.pedidoId)
                              }}
                            >
                              <Eye className="h-3.5 w-3.5 mr-1" />
                              Ver pedido
                            </Button>
                            {onPrintSaleTicket && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-[11px]"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  void onPrintSaleTicket(grupo.pedidoId, grupo.pedidoCodigo)
                                }}
                              >
                                Reimprimir pedido
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>

                      {expanded && (
                        <div className="px-4 pb-4 space-y-2 border-t border-dashed border-border/70">
                          {grupo.pagos.map((pago) => (
                            <div key={pago.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-secondary/20 rounded-md p-3">
                              <div className="flex items-center gap-2 text-xs font-medium">
                                <Badge variant="outline" className="border-0 bg-background">
                                  {pago.metodoPago?.replaceAll("_", " ") || "MIXTO"}
                                </Badge>
                                <span className="text-muted-foreground">{new Date(pago.fechaPago).toLocaleString("es-PE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                                {pago.referencia && <span className="text-muted-foreground truncate max-w-[180px]">Ref: {pago.referencia}</span>}
                              </div>
                              <div className="flex items-center gap-2 justify-between sm:justify-end">
                                <span className="font-semibold">S/ {Number(pago.monto).toFixed(2)}</span>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 px-2 text-[11px]"
                                  onClick={() => {
                                    void handleViewPago(grupo.pedidoId, pago.operacionPagoId)
                                  }}
                                >
                                  <Eye className="h-3.5 w-3.5 mr-1" />
                                  Ver pago
                                </Button>
                                {onPrintOperationTicket && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 px-2 text-[11px]"
                                    onClick={() => {
                                      void onPrintOperationTicket(pago.operacionPagoId)
                                    }}
                                  >
                                    Reimprimir pago
                                  </Button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </CardWrapper>
                )})}
            </div>

            {/* Botón Cargar más */}
            {groupedSales.length > visibleCount && (
              <div className="flex justify-center pt-4">
                <Button
                  variant="outline"
                  onClick={() => setVisibleCount(prev => prev + 10)}
                  className="gap-2"
                >
                  Cargar más
                  <Badge variant="secondary">
                    {groupedSales.length - visibleCount} restantes
                  </Badge>
                </Button>
              </div>
            )}

            <div className="flex items-center justify-center pt-4">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-muted-foreground"
                onClick={() => router.push("/cashier/history")}
              >
                Ver historial completo
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* ============================================
            TAB 2: POR MÉTODO
            - Detalle completo por método de pago
            - Estadísticas: ticket promedio, cantidad, etc.
        ============================================ */}
        <TabsContent value="metodos" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {paymentSummary.map((metodo, idx) => {
              const Icon = metodo.icon === "Banknote" ? Banknote :
                metodo.icon === "Smartphone" ? Smartphone :
                  metodo.icon === "CreditCard" ? CreditCard : Building2
              const isHex = typeof metodo.color === "string" && metodo.color.startsWith("#")
              const bgClass = !isHex ? metodo.color.replace("text-", "bg-").replace("600", "100") : ""
              const bgStyle = isHex ? { backgroundColor: `${metodo.color}1A` } : undefined
              const iconClass = !isHex ? metodo.color : ""
              const iconStyle = isHex ? { color: metodo.color } : undefined

              return (
                <CardWrapper
                  key={metodo.metodo}
                  {...(!isPerformanceMode && { initial: { opacity: 0, y: 20 } })}
                  {...(!isPerformanceMode && { animate: { opacity: 1, y: 0 } })}
                  {...(!isPerformanceMode && { transition: { delay: idx * 0.1 } })}
                >
                  <Card className="border-border shadow-card hover:shadow-card-hover transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className={cn("p-3 rounded-xl", bgClass)} style={bgStyle}>
                            <Icon className={cn("h-6 w-6", iconClass)} style={iconStyle} />
                          </div>
                          <div>
                            <h3 className="font-bold text-foreground">{metodo.nombre}</h3>
                            <p className="text-xs text-muted-foreground">{metodo.cantidad} transacciones</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xl md:text-2xl font-bold text-foreground">S/ {metodo.monto.toFixed(2)}</p>
                          <Badge variant="outline" className="text-xs">{metodo.porcentaje}% del total</Badge>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center">
                        <div className="p-2 bg-secondary/50 rounded-lg">
                          <p className="text-xs text-muted-foreground">Ticket Prom.</p>
                          <p className="font-bold text-foreground">S/ {(metodo.cantidad > 0 ? metodo.monto / metodo.cantidad : 0).toFixed(2)}</p>
                        </div>
                        <div className="p-2 bg-secondary/50 rounded-lg">
                          <p className="text-xs text-muted-foreground">Transacciones</p>
                          <p className="font-bold text-foreground">{metodo.cantidad}</p>
                        </div>
                        <div className="p-2 bg-secondary/50 rounded-lg">
                          <p className="text-xs text-muted-foreground">% del Total</p>
                          <p className="font-bold text-foreground">{metodo.porcentaje}%</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </CardWrapper>
              )
            })}
          </div>

          {/* Resumen comparativo */}
          <Card className="border-border shadow-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Análisis Comparativo
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 p-3 bg-secondary/30 rounded-lg">
                  <span className="text-muted-foreground">Método más usado</span>
                  <div className="text-right min-w-0">
                    <span className="font-bold text-foreground">{paymentSummary[0]?.nombre}</span>
                    <p className="text-xs text-muted-foreground">{paymentSummary[0]?.cantidad} transacciones</p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 p-3 bg-secondary/30 rounded-lg">
                  <span className="text-muted-foreground">Mayor ingreso</span>
                  <div className="text-right min-w-0">
                    <span className="font-bold text-foreground">{paymentSummary.sort((a, b) => b.monto - a.monto)[0]?.nombre}</span>
                    <p className="text-xs text-muted-foreground">S/ {paymentSummary.sort((a, b) => b.monto - a.monto)[0]?.monto.toFixed(2)}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                  <span className="text-muted-foreground">Ticket promedio general</span>
                  <span className="font-bold text-foreground">S/ {promedioPorTransaccion.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================
            TAB 3: MOVIMIENTOS
            - Lista de entradas/salidas de caja del turno actual
        ============================================ */}
        <TabsContent value="movimientos" className="space-y-4 mt-4">
          <Card className="border-border shadow-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Receipt className="h-5 w-5 text-primary" />
                Movimientos de Caja
              </CardTitle>
              <CardDescription>
                Registro de entradas y salidas de la caja actual.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 bg-green-50 rounded-xl border border-green-200">
                  <p className="text-xs text-green-700 mb-1">Total Entradas</p>
                  <p className="text-xl font-bold text-green-700">S/ {totalEntradas.toFixed(2)}</p>
                </div>
                <div className="p-4 bg-red-50 rounded-xl border border-red-200">
                  <p className="text-xs text-red-700 mb-1">Total Salidas</p>
                  <p className="text-xl font-bold text-red-700">S/ {totalSalidas.toFixed(2)}</p>
                </div>
                <div className="p-4 bg-secondary/30 rounded-xl border border-border/60">
                  <p className="text-xs text-muted-foreground mb-1">Balance Movimientos</p>
                  <p className={cn("text-xl font-bold", balanceMovimientos >= 0 ? "text-green-700" : "text-red-700")}>
                    S/ {balanceMovimientos.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
                <p className="text-xs text-primary/80 font-medium">
                  Fuente oficial: backend. Estos totales vienen de <code>/caja/{session.id}/estado</code> y se usan para el cierre.
                </p>
              </div>

              {movimientosOrdenados.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center">
                  <Receipt className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                  <p className="font-medium text-foreground">Sin movimientos registrados</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Los movimientos que registres desde el boton &quot;Movimiento&quot; apareceran aqui.
                  </p>
                </div>
              ) : (
                <ScrollArea className="h-[420px] pr-3">
                  <div className="space-y-3">
                    {movimientosOrdenados.map((mov) => {
                      const isEntrada = mov.tipo === "ENTRADA"
                      const MovementIcon = isEntrada ? ArrowDownCircle : ArrowUpCircle
                      return (
                        <div
                          key={mov.id}
                          className={cn(
                            "rounded-xl border p-4 flex items-start justify-between gap-3",
                            isEntrada ? "border-green-200 bg-green-50/60" : "border-red-200 bg-red-50/60"
                          )}
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">{mov.concepto}</p>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <Badge
                                variant="outline"
                                className={cn(
                                  "text-[10px] uppercase",
                                  isEntrada ? "text-green-700 border-green-300" : "text-red-700 border-red-300"
                                )}
                              >
                                {mov.tipo}
                              </Badge>
                              <Badge variant="secondary" className="text-[10px] uppercase">
                                {mov.categoria.replaceAll("_", " ")}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-2">
                              {formatMovementDate(mov.createdAt)} · {mov.realizadoPorNombre}
                            </p>
                            {mov.notas && (
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{mov.notas}</p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <div className="inline-flex items-center gap-1.5">
                              <MovementIcon className={cn("h-4 w-4", isEntrada ? "text-green-700" : "text-red-700")} />
                              <p className={cn("text-lg font-bold", isEntrada ? "text-green-700" : "text-red-700")}>
                                {isEntrada ? "+" : "-"}S/ {mov.monto.toFixed(2)}
                              </p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Botón cerrar caja (solo para no-mozos) */}
      {!isWaiter && (
        <CardWrapper
          className="fixed z-40 left-4 right-4 bottom-4 md:left-auto md:right-6 md:bottom-6"
          {...(!isPerformanceMode && { initial: { opacity: 0, y: 16 } })}
          {...(!isPerformanceMode && { animate: { opacity: 1, y: 0 } })}
          {...(!isPerformanceMode && { transition: { delay: 0.3 } })}
        >
          <div className="rounded-2xl border border-border/60 bg-background/95 backdrop-blur-sm p-2 shadow-xl">
            <Button
              size="lg"
              onClick={onCloseCash}
              disabled={hasPendingOrders}
              className="w-full md:w-auto md:min-w-[220px] bg-gradient-to-r from-red-500 to-red-600 hover:opacity-90 shadow-lg shadow-red-500/20 disabled:opacity-60"
            >
              <Lock className="mr-2 h-5 w-5" />
              {hasPendingOrders ? `Pendientes: ${pendingOrdersCount}` : "Cerrar Caja"}
            </Button>
          </div>
        </CardWrapper>
      )}

      <Sheet open={!!selectedPedidoResumen} onOpenChange={() => setSelectedPedidoResumen(null)}>
        <SheetContent className="w-full sm:max-w-lg flex flex-col">
          <SheetHeader className="pb-4 border-b px-6 pr-14">
            <SheetTitle className="flex items-center gap-2 text-lg pr-2">
              <UtensilsCrossed className="h-5 w-5 text-primary flex-shrink-0" />
              <span className="truncate">General del Pedido</span>
            </SheetTitle>
            <SheetDescription className="font-mono text-xs truncate">
              {selectedPedidoResumen?.pedido.codigo}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-hidden py-4">
            {loadingResumenPedido && !selectedPedidoResumen ? (
              <div className="space-y-3">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
            ) : !selectedPedidoResumen ? (
              <div className="text-center py-8 text-muted-foreground">
                <Receipt className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No hay datos para este pedido</p>
              </div>
            ) : (
              <div className="h-full space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-secondary/40 p-2">
                    <p className="text-[11px] text-muted-foreground">Total</p>
                    <p className="font-semibold">S/ {selectedPedidoResumen.total.toFixed(2)}</p>
                  </div>
                  <div className="rounded-lg bg-green-50 p-2">
                    <p className="text-[11px] text-green-700">Pagado</p>
                    <p className="font-semibold text-green-700">S/ {selectedPedidoResumen.totalPagado.toFixed(2)}</p>
                  </div>
                  <div className="rounded-lg bg-amber-50 p-2">
                    <p className="text-[11px] text-amber-700">Pendiente</p>
                    <p className="font-semibold text-amber-700">S/ {selectedPedidoResumen.totalPendiente.toFixed(2)}</p>
                  </div>
                </div>

                <ScrollArea className="h-[58vh] rounded-xl border p-3">
                  <div className="space-y-3">
                    {selectedPedidoResumen.operaciones.map((operacion) => (
                      <div key={operacion.operacionPagoId} className="rounded-lg border bg-background p-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs text-muted-foreground">
                            {new Date(operacion.fechaOperacion).toLocaleString("es-PE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                          </p>
                          <p className="font-semibold">S/ {operacion.totalOperacion.toFixed(2)}</p>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {operacion.metodos.map((m) => m.metodoPago.replaceAll("_", " ")).join(" + ")}
                        </p>
                        <div className="mt-2 flex justify-end">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => setSelectedOperacion(operacion)}
                          >
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            Ver pago
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={!!selectedOperacion} onOpenChange={() => setSelectedOperacion(null)}>
        <SheetContent className="w-full sm:max-w-md flex flex-col">
          <SheetHeader className="pb-4 border-b px-6 pr-14">
            <SheetTitle className="flex items-center gap-2 text-lg pr-2">
              <Receipt className="h-5 w-5 text-primary flex-shrink-0" />
              <span className="truncate">Detalle de Pago</span>
            </SheetTitle>
            <SheetDescription className="text-xs">
              Operación {selectedOperacion?.operacionPagoId.slice(0, 8)}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-hidden py-4 space-y-4">
            {selectedOperacion && (
              <>
                <div className="rounded-xl bg-muted/40 p-3 text-sm space-y-1">
                  <div className="flex justify-between"><span>Fecha</span><span>{new Date(selectedOperacion.fechaOperacion).toLocaleString("es-PE")}</span></div>
                  <div className="flex justify-between"><span>Total operación</span><span className="font-semibold">S/ {selectedOperacion.totalOperacion.toFixed(2)}</span></div>
                  {selectedOperacion.propina > 0 && <div className="flex justify-between"><span>Propina</span><span>S/ {selectedOperacion.propina.toFixed(2)}</span></div>}
                  {selectedOperacion.vuelto > 0 && <div className="flex justify-between"><span>Vuelto</span><span>S/ {selectedOperacion.vuelto.toFixed(2)}</span></div>}
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Métodos</p>
                  <div className="space-y-2">
                    {selectedOperacion.metodos.map((metodo) => (
                      <div key={metodo.pagoId} className="rounded-lg border p-2 text-sm">
                        <div className="flex items-center justify-between">
                          <span>{metodo.metodoPago.replaceAll("_", " ")}</span>
                          <span className="font-semibold">S/ {metodo.monto.toFixed(2)}</span>
                        </div>
                        {metodo.referencia && <p className="text-xs text-muted-foreground">Ref: {metodo.referencia}</p>}
                      </div>
                    ))}
                  </div>
                </div>

                <ScrollArea className="flex-1 rounded-xl border p-2">
                  <div className="space-y-2">
                    {selectedOperacion.items.map((item) => (
                      <div key={item.pagoDetalleItemId} className="rounded-md bg-secondary/20 p-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium truncate">{item.productoNombre}</p>
                          <p className="text-sm font-semibold">S/ {item.monto.toFixed(2)}</p>
                        </div>
                        <p className="text-xs text-muted-foreground">{item.cantidad} x S/ {item.precioUnitario.toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>

                {onPrintOperationTicket && selectedOperacion && (
                  <Button
                    className="w-full"
                    onClick={() => {
                      void onPrintOperationTicket(selectedOperacion.operacionPagoId)
                    }}
                  >
                    Reimprimir pago
                  </Button>
                )}
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </ContainerWrapper>
  )
}
