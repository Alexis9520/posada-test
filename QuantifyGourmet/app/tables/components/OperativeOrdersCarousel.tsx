"use client"

import { memo, useMemo } from "react"
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel"
import { cn } from "@/lib/utils"
import type {
  PedidoOperativoActividadItemResponse,
  PedidoOperativoActividadResponse,
} from "@/app/tables/types/pedido"
import { AlertTriangle, Clock3 } from "lucide-react"

interface OperativeOrdersCarouselProps {
  pedidosMesa: PedidoOperativoActividadResponse[]
  pedidosLlevar: PedidoOperativoActividadResponse[]
  loading?: boolean
  error?: string | null
  wsConnected?: boolean
  onSelectPedido: (pedido: PedidoOperativoActividadResponse) => void
}

function formatAgeLabel(timestampActividad: string): string {
  const created = new Date(timestampActividad)
  const diffMinutes = Math.max(0, Math.floor((Date.now() - created.getTime()) / 60000))

  if (diffMinutes < 60) {
    return `hace ${diffMinutes} min`
  }

  const hours = Math.floor(diffMinutes / 60)
  const minutes = diffMinutes % 60

  if (minutes === 0) {
    return `hace ${hours} h`
  }

  return `hace ${hours} h ${minutes} min`
}

function getAgeToneClass(timestampActividad: string): string {
  const created = new Date(timestampActividad)
  const diffMinutes = Math.max(0, Math.floor((Date.now() - created.getTime()) / 60000))

  if (diffMinutes >= 35) {
    return "text-rose-700"
  }

  if (diffMinutes >= 15) {
    return "text-amber-700"
  }

  return "text-emerald-700"
}

function formatLlevarCode(rawCode: string): string {
  const normalized = rawCode.trim()

  if (normalized.length === 0) {
    return "L-SN"
  }

  if (normalized.includes("-")) {
    const code = normalized.split("-").at(-1)
    return `L-${code}`
  }

  return normalized.toUpperCase().startsWith("L") ? normalized : `L-${normalized}`
}

function formatOrderHeader(pedido: PedidoOperativoActividadResponse): string {
  if (pedido.tipoPedido === "MESA") {
    return `Mesa ${pedido.mesaNumero || "-"}`
  }

  if (pedido.tipoPedido === "LLEVAR") {
    return `Llevar ${formatLlevarCode(pedido.codigoPedido)}`
  }

  return `Delivery ${pedido.codigoPedido.trim() || "-"}`
}

function compactProductName(name: string): string {
  if (name.length <= 18) {
    return name
  }

  return `${name.slice(0, 15)}...`
}

function buildActivityCardBaseKey(pedido: PedidoOperativoActividadResponse): string {
  return [
    pedido.pedidoId,
    pedido.tipoPedido,
    pedido.tipoActividad,
    pedido.timestampActividad,
    pedido.activityId,
  ].join("-")
}

function buildTopPendingItemsCompact(items: PedidoOperativoActividadItemResponse[]): string {
  const grouped = new Map<string, number>()

  items
    .filter((item) => !item.esExtra && item.estadoCocina === "PENDIENTE")
    .forEach((item) => {
      const previous = grouped.get(item.productoNombre) ?? 0
      grouped.set(item.productoNombre, previous + item.cantidad)
    })

  const topItems = [...grouped.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)

  if (topItems.length === 0) {
    return "Sin pendientes de cocina"
  }

  const totalUnique = grouped.size
  const hiddenCount = Math.max(0, totalUnique - topItems.length)

  const compactList = topItems.map(([name, qty]) => `${compactProductName(name)} x${qty}`)

  if (hiddenCount > 0) {
    compactList.push(`... +${hiddenCount} mas`)
  }

  return compactList.join(", ")
}

const OperativeCard = memo(function OperativeCard({
  pedido,
  onOpenOrder,
}: {
  pedido: PedidoOperativoActividadResponse
  onOpenOrder: () => void
}) {
  const headerLabel = formatOrderHeader(pedido)
  const ageLabel = formatAgeLabel(pedido.timestampActividad)
  const pendientesLabel = `Pendientes: ${pedido.itemStats.pendientesCocina}`
  const hasAdendaNueva = pedido.tipoActividad === "ADENDA"
  const keyItemsLabel = buildTopPendingItemsCompact(pedido.items)
  const lineLabel = `${headerLabel} - ${ageLabel}. ${pendientesLabel}. Items clave: ${keyItemsLabel}`

  return (
    <button
      type="button"
      onClick={onOpenOrder}
      className={cn(
        "relative flex w-full flex-col items-start gap-1 rounded-lg border px-3 py-2 text-left text-foreground transition",
        "border-border/70 bg-card",
        "hover:border-primary/55 hover:bg-primary/[0.06]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-1",
        pedido.urgente && "border-rose-300 bg-rose-50/75 hover:bg-rose-50"
      )}
      title={lineLabel}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <p className="min-w-0 truncate text-sm font-semibold text-foreground">{headerLabel} · {ageLabel}</p>
        <span className={cn("inline-flex shrink-0 items-center gap-1 text-xs font-semibold", getAgeToneClass(pedido.timestampActividad))}>
          <Clock3 className="h-3.5 w-3.5" />
          {pedido.urgente ? "Urgente" : "Activo"}
        </span>
      </div>

      <div className="flex w-full items-center gap-2">
        <span className="inline-flex h-5 shrink-0 items-center rounded-md border border-amber-200 bg-amber-50 px-2 text-xs font-semibold text-amber-900">
          {pendientesLabel}
        </span>
        {hasAdendaNueva ? (
          <span className="inline-flex h-5 shrink-0 items-center rounded-md border border-violet-200 bg-violet-50 px-2 text-xs font-semibold text-violet-800">
            Agregado reciente
          </span>
        ) : null}
      </div>

      <p className="w-full truncate text-xs font-medium text-foreground/85">Items clave: {keyItemsLabel}</p>

      {pedido.urgente ? <AlertTriangle className="absolute right-2 top-2.5 h-3.5 w-3.5 shrink-0 text-rose-600" /> : null}
    </button>
  )
})

function OperativeCombinedContent({
  pedidos,
  loading,
  onSelectPedido,
}: {
  pedidos: PedidoOperativoActividadResponse[]
  loading?: boolean
  onSelectPedido: (pedido: PedidoOperativoActividadResponse) => void
}) {
  const pedidosWithKeys = useMemo(() => {
    const seenBaseKeys = new Map<string, number>()

    return pedidos.map((pedido) => {
      const baseKey = buildActivityCardBaseKey(pedido)
      const seenCount = seenBaseKeys.get(baseKey) ?? 0
      seenBaseKeys.set(baseKey, seenCount + 1)

      const stableKey = seenCount === 0 ? baseKey : `${baseKey}-${seenCount + 1}`

      return {
        pedido,
        stableKey,
      }
    })
  }, [pedidos])

  if (loading) {
    return (
      <div className="h-16 rounded-md border border-dashed border-border/70 px-3 text-sm leading-[64px] text-muted-foreground">
        Cargando cola operativa...
      </div>
    )
  }

  if (pedidos.length === 0) {
    return (
      <div className="h-16 rounded-md border border-dashed border-border/70 px-3 text-sm leading-[64px] text-muted-foreground">
        Sin actividades activas (mesa o llevar)
      </div>
    )
  }

  return (
    <Carousel opts={{ align: "start", dragFree: true }}>
      <CarouselContent>
        {pedidosWithKeys.map(({ pedido, stableKey }) => (
          <CarouselItem key={stableKey} className="basis-[95%] sm:basis-[76%] lg:basis-[56%] xl:basis-[42%]">
            <OperativeCard
              pedido={pedido}
              onOpenOrder={() => onSelectPedido(pedido)}
            />
          </CarouselItem>
        ))}
      </CarouselContent>
    </Carousel>
  )
}

export const OperativeOrdersCarousel = memo(function OperativeOrdersCarousel({
  pedidosMesa,
  pedidosLlevar,
  loading,
  error,
  wsConnected,
  onSelectPedido,
}: OperativeOrdersCarouselProps) {
  const pedidosCombinados = useMemo(() => {
    return [...pedidosMesa, ...pedidosLlevar].sort((a, b) => {
      const timeA = new Date(a.timestampActividad).getTime()
      const timeB = new Date(b.timestampActividad).getTime()

      if (timeA === timeB) {
        return a.activityId.localeCompare(b.activityId)
      }

      return timeA - timeB
    })
  }, [pedidosLlevar, pedidosMesa])

  return (
    <div className="space-y-1.5 rounded-lg border border-border/55 bg-muted/15 p-1.5">
      <div className="flex items-center justify-between px-1 text-[10px]">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Cola operacional</p>
        <span className={cn("inline-flex items-center gap-1", wsConnected ? "text-emerald-600" : "text-amber-600")}>
          <Clock3 className="h-3 w-3" />
          {wsConnected ? "En vivo" : "Polling"}
        </span>
      </div>

      <OperativeCombinedContent pedidos={pedidosCombinados} loading={loading} onSelectPedido={onSelectPedido} />

      {error ? <p className="truncate px-1 text-[10px] text-amber-600">{error}</p> : null}
    </div>
  )
})
