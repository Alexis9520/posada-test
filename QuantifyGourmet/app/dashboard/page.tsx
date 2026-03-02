"use client"

import { useState, ElementType } from "react"
import { Sidebar } from "@/components/sidebar"
import { Header } from "@/components/header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Receipt,
  Users,
  Clock,
  MapPin,
  Flame,
  Award,
  CreditCard,
  Smartphone,
  Banknote,
  ChefHat,
  Table,
  PackageOpen,
  Bike,
  RefreshCw,
  Zap,
  UtensilsCrossed,
} from "lucide-react"
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from "recharts"
import { cn } from "@/lib/utils"
import { useDashboard, PeriodoDashboard } from "@/hooks/useDashboard"
import { useSedes } from "@/hooks/useSedes"
import { KPICard } from "./components/KPICard"
import { ProductItem } from "./components/ProductItem"
import { MesaStatusBadge } from "./components/MesaStatusBadge"
import { HeatmapCell } from "./components/HeatmapCell"

// ═══════════════════════════════════════════════════════
// CONFIGURACIÓN
// ═══════════════════════════════════════════════════════

const PERIODOS = [
  { value: "HOY", label: "Hoy" },
  { value: "AYER", label: "Ayer" },
  { value: "ULTIMOS_7_DIAS", label: "7 días" },
  { value: "ESTE_MES", label: "Este mes" },
]

const CHART_COLORS = {
  primary: "#FFA142",
  secondary: "#FF6B35",
  tertiary: "#FFD93D",
}

const TIPO_PEDIDO_CONFIG: Record<string, { color: string; icon: ElementType }> = {
  MESA: { color: "#FFA142", icon: Table },
  LLEVAR: { color: "#FF6B35", icon: PackageOpen },
  DELIVERY: { color: "#FFD93D", icon: Bike },
}

const METODO_PAGO_CONFIG: Record<string, { color: string; icon: ElementType }> = {
  EFECTIVO: { color: "bg-emerald-500", icon: Banknote },
  YAPE: { color: "bg-purple-500", icon: Smartphone },
  PLIN: { color: "bg-green-500", icon: Smartphone },
  TARJETA_DEBITO: { color: "bg-blue-500", icon: CreditCard },
  TARJETA_CREDITO: { color: "bg-indigo-500", icon: CreditCard },
}

const HEATMAP_HORAS = ["12p", "2p", "4p", "6p", "8p", "10p", "12a", "2a"]

// ═══════════════════════════════════════════════════════
// COMPONENTE PRINCIPAL
// ═══════════════════════════════════════════════════════

export default function DashboardPage() {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [sedeSeleccionada, setSedeSeleccionada] = useState<string | null>(null)
  const [periodo, setPeriodo] = useState<PeriodoDashboard>("HOY")
  const [hoveredSlice, setHoveredSlice] = useState<number | null>(null)

  const { sedes, loading: loadingSedes } = useSedes()
  const {
    data: dashboardData,
    loading: loadingDashboard,
    error,
    lastUpdated,
    refresh
  } = useDashboard({
    sedeId: sedeSeleccionada,
    periodo: periodo,
    pollingInterval: 300000,
  })

  // Preparar datos para KPIs
  const kpisData = dashboardData.kpis ? [
    {
      id: "ventas",
      title: "Ventas Totales",
      value: dashboardData.kpis.ventasTotales,
      trend: dashboardData.kpis.tendencias.ventas,
      trendUp: dashboardData.kpis.tendencias.ventas >= 0,
      icon: DollarSign,
      prefix: "S/ ",
      suffix: "",
      decimals: 2,
      color: "from-orange-500 to-amber-500",
    },
    {
      id: "ordenes",
      title: "Total Órdenes",
      value: dashboardData.kpis.totalOrdenes,
      trend: dashboardData.kpis.tendencias.ordenes,
      trendUp: dashboardData.kpis.tendencias.ordenes >= 0,
      icon: ShoppingBag,
      prefix: "",
      suffix: "",
      decimals: 0,
      color: "from-blue-500 to-cyan-500",
    },
    {
      id: "ticket",
      title: "Ticket Promedio",
      value: dashboardData.kpis.ticketPromedio,
      trend: dashboardData.kpis.tendencias.ticket,
      trendUp: dashboardData.kpis.tendencias.ticket >= 0,
      icon: Receipt,
      prefix: "S/ ",
      suffix: "",
      decimals: 2,
      color: "from-emerald-500 to-teal-500",
    },
    {
      id: "ocupacion",
      title: "Ocupación",
      value: Math.round(dashboardData.kpis.ocupacion),
      trend: dashboardData.kpis.tendencias.ocupacion,
      trendUp: dashboardData.kpis.tendencias.ocupacion >= 0,
      icon: Users,
      prefix: "",
      suffix: "%",
      decimals: 0,
      color: "from-violet-500 to-purple-500",
    },
  ] : []

  // Transformar datos para gráficos
  const ventasPorHoraData = dashboardData.ventasPorHora
    .sort((a, b) => a.hora - b.hora)
    .map((v) => ({
      hora: `${v.hora.toString().padStart(2, "0")}:00`,
      ventas: Number(v.ventas) || 0,
      pedidos: Number(v.pedidos) || 0,
    }))

  const topProductosData = dashboardData.topProductos
    .slice(0, 5)
    .map((p) => ({
      id: p.productoId,
      nombre: p.nombre,
      vendidos: p.cantidadVendida,
    }))

  const tiposPedidoData = dashboardData.tiposPedido.map((tipo) => {
    const config = TIPO_PEDIDO_CONFIG[tipo.tipo] || { color: CHART_COLORS.primary, icon: PackageOpen }
    return {
      name: tipo.tipo.charAt(0) + tipo.tipo.slice(1).toLowerCase(),
      value: tipo.cantidad,
      color: config.color,
      icon: config.icon,
    }
  })

  const metodosPagoData = dashboardData.metodosPago.map((metodo) => {
    const config = METODO_PAGO_CONFIG[metodo.metodo] || { color: "bg-slate-500", icon: CreditCard }
    return {
      metodo: metodo.metodo.replace(/_/g, " "),
      monto: metodo.monto,
      porcentaje: metodo.porcentaje,
      icon: config.icon,
      color: config.color,
    }
  })

  const estadoMesas = dashboardData.estadoMesas || {
    libres: 0,
    ocupadas: 0,
    reservadas: 0,
    total: 0,
  }

  const maxVendidos = Math.max(1, ...topProductosData.map((p) => p.vendidos))
  const maxHeatmap = Math.max(1, ...dashboardData.picosDemanda.flatMap(d => d.horas))
  const picoVentas = ventasPorHoraData.reduce<{ hora: string; ventas: number } | null>((acc, item) => {
    if (!acc || item.ventas > acc.ventas) return { hora: item.hora, ventas: item.ventas }
    return acc
  }, null)

  return (
    <div className="flex h-screen bg-background">
      <Sidebar
        isMobileOpen={isMobileSidebarOpen}
        onMobileClose={() => setIsMobileSidebarOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <Header onMobileMenuToggle={() => setIsMobileSidebarOpen((s) => !s)} />

        <main className="flex-1 overflow-auto p-3 sm:p-4 lg:p-6 scrollbar-thin">
          {/* Header con filtros */}
          <div className="flex flex-col gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="p-1.5 sm:p-2 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl shadow-lg shadow-orange-500/20">
                <ChefHat className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground leading-tight">Dashboard</h1>
                <p className="text-muted-foreground text-[10px] sm:text-xs flex items-center gap-1">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500"></span>
                  </span>
                  En vivo
                </p>
              </div>
            </div>

            {/* Filtros */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
              <Select
                value={sedeSeleccionada || "all"}
                onValueChange={(value) => setSedeSeleccionada(value === "all" ? null : value)}
                disabled={loadingSedes}
              >
                <SelectTrigger className="w-full sm:w-[220px] lg:w-[280px] h-9 sm:h-10 bg-card border-border">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                    <SelectValue placeholder={loadingSedes ? "Cargando..." : "Todas las sedes"} />
                  </div>
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value="all">Todas las sedes</SelectItem>
                  {sedes.map((sede) => (
                    <SelectItem key={sede.id} value={sede.id}>{sede.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Tabs value={periodo} onValueChange={(v) => setPeriodo(v as PeriodoDashboard)} className="w-full sm:w-auto">
                <TabsList className="w-full sm:w-auto bg-card border border-border p-1 h-9 sm:h-10">
                  {PERIODOS.map((p) => (
                    <TabsTrigger
                      key={p.value}
                      value={p.value}
                      className="flex-1 sm:flex-none data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-orange-500 data-[state=active]:text-primary-foreground text-foreground text-[10px] sm:text-xs px-2 sm:px-3"
                    >
                      {p.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
          </div>

          {error && (
            <Card className="mb-6 border-red-200 bg-red-50/70">
              <CardContent className="p-4 text-sm text-red-700">
                No se pudo cargar completamente el dashboard: {error}
              </CardContent>
            </Card>
          )}

          {/* KPIs Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
            {loadingDashboard ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="bg-card border-border">
                  <CardContent className="p-3 sm:p-4 lg:p-6">
                    <div className="flex justify-between items-start">
                      <div className="space-y-2">
                        <Skeleton className="h-3 sm:h-4 w-16 sm:w-20" />
                        <Skeleton className="h-5 sm:h-6 lg:h-8 w-20 sm:w-24 lg:w-32" />
                      </div>
                      <Skeleton className="h-8 w-8 rounded-xl" />
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              kpisData.map((kpi) => (
                <KPICard key={kpi.id} data={kpi} />
              ))
            )}
          </div>

          {/* Gráficos principales */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6">
            {/* Ventas por Hora */}
            <Card className="bg-card border-border shadow-card hover:shadow-card-hover transition-shadow duration-300 overflow-hidden">
              <CardHeader className="p-4 sm:p-6 pb-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-orange-100 rounded-lg shrink-0">
                      <TrendingUp className="h-5 w-5 text-orange-600" />
                    </div>
                    <div className="min-w-0">
                      <CardTitle className="text-foreground text-base sm:text-lg truncate">Ventas por Hora</CardTitle>
                      <CardDescription className="text-muted-foreground text-xs truncate">Rendimiento horario</CardDescription>
                    </div>
                  </div>
                  {picoVentas && (
                    <Badge variant="outline" className="border-orange-200 text-orange-700 bg-orange-50 text-[10px] sm:text-xs whitespace-nowrap">
                      <Flame className="h-3 w-3 mr-1 shrink-0" />
                      <span className="hidden sm:inline">Pico: </span>{picoVentas.hora}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-2 sm:p-6 pt-0">
                <div className="h-[180px] sm:h-[250px] lg:h-[300px] w-full mt-2">
                  {ventasPorHoraData.some((v) => v.ventas > 0) ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={ventasPorHoraData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorVentas" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.4} />
                            <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis
                          dataKey="hora"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                          tickFormatter={(value) => `${value}`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "12px",
                            fontSize: "12px"
                          }}
                          formatter={(value: number) => [`S/ ${value.toLocaleString()}`, "Ventas"]}
                        />
                        <Area
                          type="monotone"
                          dataKey="ventas"
                          stroke={CHART_COLORS.primary}
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#colorVentas)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                      Sin ventas registradas para la fecha seleccionada.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Top Productos */}
            <Card className="bg-card border-border shadow-card hover:shadow-card-hover transition-shadow duration-300">
              <CardHeader className="p-4 sm:p-6 pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-amber-100 rounded-lg">
                      <UtensilsCrossed className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <CardTitle className="text-foreground text-base sm:text-lg">Productos Estrella</CardTitle>
                      <CardDescription className="text-muted-foreground text-xs">Los más vendidos</CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                <div className="space-y-3 sm:space-y-4">
                  {topProductosData.length > 0 ? (
                    topProductosData.map((producto, index) => (
                      <ProductItem
                        key={producto.id}
                        producto={producto}
                        index={index}
                        maxVendidos={maxVendidos}
                      />
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">Sin ventas de productos en el periodo.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Segunda fila: Mozos + Picos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6">
            {/* Top Mozos */}
            <Card className="bg-card border-border shadow-card hover:shadow-card-hover transition-shadow duration-300">
              <CardHeader className="p-4 sm:p-6 pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Award className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <CardTitle className="text-foreground text-base sm:text-lg">Top Mozos</CardTitle>
                      <CardDescription className="text-muted-foreground text-xs">Los mejores del día</CardDescription>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-[10px] sm:text-xs">
                    {dashboardData.topMozos.length} activos
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-3 sm:p-6">
                <div className="space-y-2 sm:space-y-3">
                  {dashboardData.topMozos.length > 0 ? (
                    dashboardData.topMozos.slice(0, 4).map((mozo, index) => (
                      <div
                        key={mozo.mozoId}
                        className="flex items-center gap-2 sm:gap-4 p-2 sm:p-3 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-all duration-300 group cursor-pointer"
                      >
                        {/* Ranking */}
                        <div className={cn(
                          "w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold shadow-md shrink-0",
                          index === 0 ? "bg-gradient-to-br from-yellow-400 to-yellow-600 text-white" :
                            index === 1 ? "bg-gradient-to-br from-gray-300 to-gray-500 text-white" :
                              index === 2 ? "bg-gradient-to-br from-amber-600 to-amber-800 text-white" :
                                "bg-muted text-muted-foreground"
                        )}>
                          {index + 1}
                        </div>

                        {/* Avatar */}
                        <Avatar className="h-8 w-8 sm:h-10 sm:w-10 border-2 border-white shadow-sm shrink-0">
                          <AvatarFallback className="bg-gradient-to-br from-primary to-orange-600 text-primary-foreground text-xs font-bold">
                            {mozo.iniciales}
                          </AvatarFallback>
                        </Avatar>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-foreground text-sm truncate group-hover:text-primary transition-colors">
                            {mozo.nombre}
                          </p>
                          <div className="flex items-center gap-2 sm:gap-3 text-[10px] sm:text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <ShoppingBag className="h-3 w-3" />
                              {mozo.cantidadPedidos}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {mozo.turnover.toFixed(1)}m
                            </span>
                          </div>
                        </div>

                        {/* Ventas */}
                        <div className="text-right shrink-0">
                          <p className="font-bold text-sm sm:text-lg text-foreground">S/ {mozo.ventasTotal.toLocaleString()}</p>
                          <div className="flex items-center justify-end gap-0.5">
                            <span className="text-amber-400 text-[10px] sm:text-xs">★</span>
                            <span className="text-[10px] sm:text-xs text-muted-foreground">{mozo.rating.toFixed(1)}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">Sin datos de mozos en el periodo.</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Heatmap de Picos */}
            <Card className="bg-card border-border shadow-card hover:shadow-card-hover transition-shadow duration-300">
              <CardHeader className="p-4 sm:p-6 pb-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-rose-100 rounded-lg">
                      <Zap className="h-5 w-5 text-rose-600" />
                    </div>
                    <div>
                      <CardTitle className="text-foreground text-base sm:text-lg">Picos de Demanda</CardTitle>
                      <CardDescription className="text-muted-foreground text-xs">Intensidad por día y hora</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground bg-secondary/50 px-2 py-1 rounded-full w-fit">
                    <span>Low</span>
                    <div className="flex gap-0.5">
                      <div className="w-2.5 h-2.5 rounded-sm bg-secondary" />
                      <div className="w-2.5 h-2.5 rounded-sm bg-red-500" />
                    </div>
                    <span>Max</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-3 sm:p-6">
                <div className="overflow-x-auto pb-2 scrollbar-thin">
                  <div className="min-w-[320px] sm:min-w-[400px]">
                    {/* Headers */}
                    <div className="grid grid-cols-[45px_repeat(8,1fr)] gap-1 sm:gap-1.5 mb-2">
                      <div />
                      {HEATMAP_HORAS.map((hora) => (
                        <div key={hora} className="text-center text-[10px] text-muted-foreground font-medium">
                          {hora}
                        </div>
                      ))}
                    </div>
                    {/* Filas */}
                    {dashboardData.picosDemanda.length > 0 ? (
                      dashboardData.picosDemanda.map((fila) => (
                        <div key={fila.dia} className="grid grid-cols-[45px_repeat(8,1fr)] gap-1 sm:gap-1.5 mb-1">
                          <div className="text-[10px] text-foreground font-bold flex items-center">
                            {fila.dia}
                          </div>
                          {HEATMAP_HORAS.map((hora, idx) => {
                            const valor = fila.horas[idx] || 0
                            return (
                              <HeatmapCell
                                key={`${fila.dia}-${hora}`}
                                value={valor}
                                max={maxHeatmap}
                                day={fila.dia}
                                hour={hora}
                              />
                            )
                          })}
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">Sin picos de demanda para mostrar.</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tercera fila: Estado Mesas + Tipos Pedido + Métodos Pago */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Estado de Mesas */}
            <Card className="bg-card border-border shadow-card hover:shadow-card-hover transition-shadow duration-300">
              <CardHeader className="p-4 sm:p-6 pb-2">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Table className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <CardTitle className="text-foreground text-base sm:text-lg">Estado de Mesas</CardTitle>
                    <CardDescription className="text-muted-foreground text-xs">Disponibilidad en tiempo real</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                {/* Circular progress */}
                <div className="flex items-center justify-center mb-4 sm:mb-6">
                  <div className="relative w-24 h-24 sm:w-32 sm:h-32">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="50%"
                        cy="50%"
                        r="42%"
                        stroke="hsl(var(--secondary))"
                        strokeWidth="12"
                        fill="none"
                      />
                      <circle
                        cx="50%"
                        cy="50%"
                        r="42%"
                        stroke="#10B981"
                        strokeWidth="12"
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={`${estadoMesas.total > 0 ? (estadoMesas.libres / estadoMesas.total) * 377 : 0} 377`}
                        className="transition-all duration-1000"
                      />
                      <circle
                        cx="50%"
                        cy="50%"
                        r="42%"
                        stroke="#FFA142"
                        strokeWidth="12"
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={`${estadoMesas.total > 0 ? (estadoMesas.ocupadas / estadoMesas.total) * 377 : 0} 377`}
                        strokeDashoffset={-(estadoMesas.total > 0 ? (estadoMesas.libres / estadoMesas.total) * 377 : 0)}
                        className="transition-all duration-1000"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xl sm:text-3xl font-bold text-foreground">
                        {estadoMesas.ocupadas}/{estadoMesas.total}
                      </span>
                      <span className="text-[10px] sm:text-xs text-muted-foreground">mesas</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <MesaStatusBadge estado="libre" count={estadoMesas.libres} total={estadoMesas.total} />
                  <MesaStatusBadge estado="ocupada" count={estadoMesas.ocupadas} total={estadoMesas.total} />
                </div>
              </CardContent>
            </Card>

            {/* Tipos de Pedido */}
            <Card className="bg-card border-border shadow-card hover:shadow-card-hover transition-shadow duration-300">
              <CardHeader className="p-4 sm:p-6 pb-2">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <PackageOpen className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <CardTitle className="text-foreground text-base sm:text-lg">Tipos de Pedido</CardTitle>
                    <CardDescription className="text-muted-foreground text-xs">Canales de venta</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-3 sm:p-6">
                {tiposPedidoData.length > 0 ? (
                  <>
                    <div className="h-[140px] sm:h-[180px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={tiposPedidoData}
                            cx="50%"
                            cy="50%"
                            innerRadius={35}
                            outerRadius={60}
                            paddingAngle={5}
                            dataKey="value"
                            onMouseEnter={(_, index) => setHoveredSlice(index)}
                            onMouseLeave={() => setHoveredSlice(null)}
                          >
                            {tiposPedidoData.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={entry.color}
                                strokeWidth={hoveredSlice === index ? 3 : 0}
                                stroke="white"
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "hsl(var(--card))",
                              border: "1px solid hsl(var(--border))",
                              borderRadius: "12px",
                              fontSize: "12px"
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-2 mt-2">
                      {tiposPedidoData.map((tipo, index) => {
                        const Icon = tipo.icon
                        return (
                          <div
                            key={tipo.name}
                            className={cn(
                              "flex items-center justify-between p-2 rounded-lg transition-all duration-300",
                              hoveredSlice === index ? "bg-secondary shadow-sm" : "hover:bg-secondary/50"
                            )}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div
                                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0"
                                style={{ backgroundColor: `${tipo.color}20` }}
                              >
                                <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" style={{ color: tipo.color }} />
                              </div>
                              <p className="text-xs sm:text-sm font-medium text-foreground truncate">{tipo.name}</p>
                            </div>
                            <p className="font-bold text-xs sm:text-sm text-foreground shrink-0">{tipo.value}</p>
                          </div>
                        )
                      })}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">Sin tipos de pedido para el periodo.</p>
                )}
              </CardContent>
            </Card>

            {/* Métodos de Pago */}
            <Card className="bg-card border-border shadow-card hover:shadow-card-hover transition-shadow duration-300">
              <CardHeader className="p-4 sm:p-6 pb-2">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-emerald-100 rounded-lg">
                    <CreditCard className="h-5 w-5 text-emerald-600" />
                  </div>
                  <div>
                    <CardTitle className="text-foreground text-base sm:text-lg">Métodos de Pago</CardTitle>
                    <CardDescription className="text-muted-foreground text-xs">Preferencias de clientes</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                <div className="space-y-3">
                  {metodosPagoData.length > 0 ? (
                    metodosPagoData.slice(0, 5).map((metodo, index) => {
                      const Icon = metodo.icon
                      return (
                        <div key={metodo.metodo} className="group">
                          <div className="flex items-center gap-3">
                            <div className={cn("p-2 rounded-lg bg-opacity-10 shrink-0", metodo.color)}>
                              <Icon className={cn("h-3.5 w-3.5 sm:h-4 sm:w-4", metodo.color.replace("bg-", "text-"))} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1 gap-2">
                                <span className="text-xs sm:text-sm font-medium text-foreground truncate">{metodo.metodo}</span>
                                <span className="text-xs sm:text-sm font-bold text-foreground shrink-0">S/ {metodo.monto}</span>
                              </div>
                              <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                                <div
                                  className={cn("h-full rounded-full transition-all duration-700", metodo.color)}
                                  style={{ width: `${metodo.porcentaje}%`, transitionDelay: `${index * 100}ms` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <p className="text-sm text-muted-foreground">Sin métodos de pago para el periodo.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Footer */}
          <div className="mt-6 sm:mt-8 text-center text-xs text-muted-foreground">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {lastUpdated ? (
                  <>Actualizado: {lastUpdated.toLocaleTimeString("es-PE")}</>
                ) : (
                  "Cargando..."
                )}
              </span>
              <button
                onClick={refresh}
                disabled={loadingDashboard}
                className="flex items-center gap-1 hover:text-foreground transition-colors disabled:opacity-50"
              >
                <RefreshCw className={cn("h-3 w-3", loadingDashboard && "animate-spin")} />
                Refrescar
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
