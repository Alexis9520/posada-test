"use client"

import { motion } from "framer-motion"
import {
  AlertTriangle,
  Clock,
  DollarSign,
  Package,
  ShoppingBag,
  Store,
  TrendingUp,
  Users,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { SemaforoEstado, WaiterKardex } from "../types/waiter.types"
import { TimelineItem } from "./TimelineItem"
import { useState } from "react"

interface KardexDetailProps {
  kardex: WaiterKardex
  searchTerm?: string
}

export function KardexDetail({ kardex, searchTerm = "" }: KardexDetailProps) {
  const [expandedPedidoId, setExpandedPedidoId] = useState<string | null>(null)

  // Filtrar pedidos si hay búsqueda
  const pedidosFiltrados = searchTerm
    ? kardex.pedidos.filter(p => 
        p.codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.mesaNumero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.items.some(i => i.productoNombre.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    : kardex.pedidos

  const toggleExpand = (pedidoId: string) => {
    setExpandedPedidoId(expandedPedidoId === pedidoId ? null : pedidoId)
  }

  // Formatear duración
  const horasTrabajadas = Math.floor(kardex.duracionMinutos / 60)
  const minutosRestantes = kardex.duracionMinutos % 60
  const duracionTexto = `${horasTrabajadas}h ${minutosRestantes}m`
  const semaforoConfig: Record<SemaforoEstado, { label: string; dot: string; badge: string }> = {
    VERDE: {
      label: "Estable",
      dot: "bg-success",
      badge: "bg-success/10 text-success border-success/30",
    },
    AMARILLO: {
      label: "Atencion",
      dot: "bg-warning",
      badge: "bg-warning/15 text-warning-foreground border-warning/40",
    },
    ROJO: {
      label: "Critico",
      dot: "bg-destructive",
      badge: "bg-destructive/10 text-destructive border-destructive/30",
    },
  }

  const actividadSerie = kardex.ventasPorHora.map((hora) => hora.ventas)
  const sparkline = buildSparkline(actividadSerie)
  const totalPedidosActividad = kardex.ventasPorHora.reduce((sum, hora) => sum + hora.pedidos, 0)
  const horaPico = kardex.ventasPorHora.reduce(
    (max, hora) => (hora.ventas > max.ventas ? hora : max),
    kardex.ventasPorHora[0],
  )
  const peakPoint = sparkline.points[horaPico?.hora ?? 0]

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="space-y-4"
    >
      <Card className="border-border shadow-card overflow-hidden">
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl gradient-brand flex items-center justify-center text-white font-bold text-2xl shadow-lg">
                {kardex.mozoAvatar}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground">{kardex.mozoNombre}</h2>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                  <Store className="h-4 w-4" />
                  <span>{kardex.sedeNombre}</span>
                  <span className="text-border">•</span>
                  <Clock className="h-4 w-4" />
                  <span>{kardex.horaInicio ? new Date(kardex.horaInicio).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" }) : "-"} a {kardex.horaFin ? new Date(kardex.horaFin).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" }) : "-"}</span>
                  <Badge variant="secondary" className="ml-2">{duracionTexto}</Badge>
                </div>
              </div>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-6 lg:grid-cols-5">
            <KPICard
              icon={DollarSign}
              label="Ventas"
              value={`S/ ${kardex.totalVentas.toFixed(2)}`}
              color="primary"
            />
            <KPICard
              icon={ShoppingBag}
              label="Pedidos"
              value={kardex.cantidadPedidos.toString()}
              sublabel={`${kardex.pedidosPorTipo.MESA} mesas`}
            />
            <KPICard
              icon={TrendingUp}
              label="Ticket"
              value={`S/ ${kardex.ticketPromedio.toFixed(2)}`}
            />
            <KPICard
              icon={Users}
              label="Mesas"
              value={kardex.mesasAtendidas.toString()}
            />
            <KPICard
              icon={Package}
              label="Items"
              value={kardex.cantidadItems.toString()}
            />
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-secondary/30 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Mix de pagos</p>
              <div className="mt-3 space-y-2">
                {kardex.mixPagos.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Sin pagos registrados.</p>
                ) : (
                  kardex.mixPagos.map((mix) => (
                    <div key={mix.metodo} className="flex items-center justify-between text-sm">
                      <span className="font-medium text-foreground">{mix.metodo.replaceAll("_", " ")}</span>
                      <span className="text-muted-foreground">{mix.cantidadPedidos} pedidos ({mix.porcentaje.toFixed(1)}%)</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-secondary/30 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Top productos</p>
              <div className="mt-3 space-y-2">
                {kardex.topProductos.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Sin productos registrados.</p>
                ) : (
                  kardex.topProductos.map((producto) => (
                    <div key={producto.productoNombre} className="flex items-center justify-between text-sm">
                      <span className="font-medium text-foreground truncate pr-2">{producto.productoNombre}</span>
                      <span className="text-muted-foreground">{producto.cantidad} und.</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border shadow-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-primary" />
            Semaforo operativo
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <SemaforoRow
            title="Ventas vs promedio 7d"
            estado={kardex.alertas.semaforoVentas}
            value={`${kardex.alertas.caidaVentasVs7dPorcentaje.toFixed(1)}% caida`}
            config={semaforoConfig}
          />
          <SemaforoRow
            title="Ticket vs promedio 7d"
            estado={kardex.alertas.semaforoTicket}
            value={`${kardex.alertas.caidaTicketVs7dPorcentaje.toFixed(1)}% caida`}
            config={semaforoConfig}
          />
          <SemaforoRow
            title="Inactividad"
            estado={kardex.alertas.semaforoRitmo}
            value={`${kardex.alertas.inactividadMinutos} min`}
            config={semaforoConfig}
          />

          {kardex.alertas.mensajes.length > 0 && (
            <div className="rounded-xl border border-warning/35 bg-warning/10 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-warning-foreground">Alertas activas</p>
              <ul className="mt-2 space-y-1 text-sm text-warning-foreground">
                {kardex.alertas.mensajes.map((mensaje) => (
                  <li key={mensaje}>- {mensaje}</li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border shadow-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Actividad por hora (compacta)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-border bg-secondary/30 px-3 py-2">
              <p className="font-semibold text-muted-foreground">Hora pico</p>
              <p className="text-sm font-bold text-foreground">{horaPico?.horaLabel ?? "-"}</p>
            </div>
            <div className="rounded-lg border border-border bg-secondary/30 px-3 py-2">
              <p className="font-semibold text-muted-foreground">Pedidos registrados</p>
              <p className="text-sm font-bold text-foreground">{totalPedidosActividad}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-secondary/10 px-3 py-2">
            <svg viewBox="0 0 640 56" className="h-14 w-full" role="img" aria-label="Actividad por hora">
              <path d={sparkline.areaPath} fill="hsl(var(--primary) / 0.15)" />
              <path d={sparkline.linePath} fill="none" stroke="hsl(var(--primary))" strokeWidth="2.5" strokeLinecap="round" />
              {peakPoint && (
                <circle cx={peakPoint.x} cy={peakPoint.y} r="3.2" fill="hsl(var(--primary))" />
              )}
            </svg>

            <div className="mt-1 grid grid-cols-5 text-[10px] font-medium text-muted-foreground">
              <span>00h</span>
              <span className="text-center">06h</span>
              <span className="text-center">12h</span>
              <span className="text-center">18h</span>
              <span className="text-right">23h</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h3 className="font-semibold text-foreground flex items-center gap-2">
          <Package className="h-4 w-4 text-primary" />
          Detalle de Pedidos ({pedidosFiltrados.length})
        </h3>
        
        {pedidosFiltrados.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground bg-card rounded-xl border border-border">
            No se encontraron pedidos con el término de búsqueda.
          </div>
        ) : (
          <div className="space-y-4">
            {pedidosFiltrados.map((pedido, idx) => (
              <TimelineItem
                key={pedido.id}
                pedido={pedido}
                isExpanded={expandedPedidoId === pedido.id}
                onToggle={() => toggleExpand(pedido.id)}
                index={idx}
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}

// Sub-componente para KPIs
function KPICard({
  icon: Icon,
  label,
  value,
  sublabel,
  color = "default"
}: {
  icon: React.ElementType
  label: string
  value: string
  sublabel?: string
  color?: "primary" | "default"
}) {
  return (
    <div className="p-3 bg-secondary/50 rounded-xl">
      <div className="flex items-center gap-2 mb-1">
        <Icon className={cn("h-4 w-4", color === "primary" ? "text-primary" : "text-muted-foreground")} />
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <p className={cn("text-lg font-bold", color === "primary" ? "text-primary" : "text-foreground")}>
        {value}
      </p>
      {sublabel && <p className="text-xs text-muted-foreground">{sublabel}</p>}
    </div>
  )
}

function SemaforoRow({
  title,
  estado,
  value,
  config,
}: {
  title: string
  estado: SemaforoEstado
  value: string
  config: Record<SemaforoEstado, { label: string; dot: string; badge: string }>
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2">
      <div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{value}</p>
      </div>

      <Badge className={cn("border", config[estado].badge)}>
        <span className={cn("mr-2 inline-block h-2 w-2 rounded-full", config[estado].dot)} />
        {config[estado].label}
      </Badge>
    </div>
  )
}

function buildSparkline(serie: number[]) {
  const width = 640
  const height = 56
  const padding = 6

  if (serie.length === 0) {
    return {
      points: [] as Array<{ x: number; y: number }>,
      linePath: "",
      areaPath: "",
    }
  }

  const min = Math.min(...serie)
  const max = Math.max(...serie)
  const range = max - min || 1
  const stepX = (width - padding * 2) / Math.max(serie.length - 1, 1)

  const points = serie.map((value, index) => {
    const x = padding + index * stepX
    const ratio = (value - min) / range
    const y = height - padding - ratio * (height - padding * 2)

    return { x, y }
  })

  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(" ")

  const first = points[0]
  const last = points[points.length - 1]
  const baseY = height - padding
  const areaPath = `${linePath} L ${last.x.toFixed(2)} ${baseY.toFixed(2)} L ${first.x.toFixed(2)} ${baseY.toFixed(2)} Z`

  return { points, linePath, areaPath }
}
