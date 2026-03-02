"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { AlertCircle, Ban, Search, User, Clock3, Wallet, FileText } from "lucide-react"
import type { CancelledItemAudit, CancelledOrderAudit } from "../types/cashier.types"

interface AuditoriaTurnoViewProps {
  cancelledOrders: CancelledOrderAudit[]
  cancelledItems: CancelledItemAudit[]
  isLoading?: boolean
}

const formatMoney = (value: number) => `S/ ${value.toFixed(2)}`

const formatDateTime = (value?: string) => {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "-"
  return date.toLocaleString("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function AuditoriaTurnoView({ cancelledOrders, cancelledItems, isLoading = false }: AuditoriaTurnoViewProps) {
  const [search, setSearch] = useState("")

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return cancelledOrders

    return cancelledOrders.filter((order) => {
      return [
        order.codigo,
        order.tipo,
        order.mesaNumero,
        order.clienteNombre,
        order.mozoNombre,
        order.motivoAnulacion,
        order.anuladoPorNombre,
      ].some((value) => value?.toLowerCase().includes(query))
    })
  }, [cancelledOrders, search])

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return cancelledItems

    return cancelledItems.filter((item) => {
      return [
        item.codigo,
        item.tipo,
        item.mesaNumero,
        item.mozoNombre,
        item.productoNombre,
        item.motivoAnulacion,
        item.anuladoPorNombre,
      ].some((value) => value?.toLowerCase().includes(query))
    })
  }, [cancelledItems, search])

  const summary = useMemo(() => {
    return {
      totalPedidos: filteredOrders.length,
      totalMonto: filteredOrders.reduce((acc, order) => acc + order.total, 0),
      totalItems: filteredItems.length,
      totalMontoItems: filteredItems.reduce((acc, item) => acc + item.subtotalAnulado, 0),
    }
  }, [filteredItems, filteredOrders])

  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="h-20 rounded-xl border bg-card animate-pulse" />
          <div className="h-20 rounded-xl border bg-card animate-pulse" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="h-20 rounded-xl border bg-card animate-pulse" />
          <div className="h-20 rounded-xl border bg-card animate-pulse" />
        </div>
        <div className="h-10 rounded-xl border bg-card animate-pulse" />
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={`audit-skeleton-${idx}`} className="h-32 rounded-xl border bg-card animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Card className="rounded-xl border-red-200 bg-red-50/70">
          <CardContent className="p-3 sm:p-4">
            <p className="text-xs text-red-700">Pedidos anulados</p>
            <p className="text-xl font-bold text-red-700 mt-0.5">{summary.totalPedidos}</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-amber-200 bg-amber-50/70">
          <CardContent className="p-3 sm:p-4">
            <p className="text-xs text-amber-700">Monto anulado</p>
            <p className="text-xl font-bold text-amber-700 mt-0.5">{formatMoney(summary.totalMonto)}</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-violet-200 bg-violet-50/70">
          <CardContent className="p-3 sm:p-4">
            <p className="text-xs text-violet-700">Items anulados</p>
            <p className="text-xl font-bold text-violet-700 mt-0.5">{summary.totalItems}</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-fuchsia-200 bg-fuchsia-50/70">
          <CardContent className="p-3 sm:p-4">
            <p className="text-xs text-fuchsia-700">Monto items anulados</p>
            <p className="text-xl font-bold text-fuchsia-700 mt-0.5">{formatMoney(summary.totalMontoItems)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="relative">
        <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por pedido, mesa, cliente o motivo"
          className="pl-9 h-10"
        />
      </div>

      {filteredOrders.length === 0 ? (
        <Card className="rounded-xl border-dashed">
          <CardContent className="p-6 text-center text-muted-foreground">
            <Ban className="h-10 w-10 mx-auto mb-2 opacity-50" />
            <p className="font-medium">Sin anulaciones en este turno</p>
            <p className="text-xs mt-1">Cuando se anule un pedido aparecera aqui con su motivo.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => (
            <Card key={order.pedidoId} className="rounded-xl border border-border bg-card">
              <CardHeader className="p-3 sm:p-4 pb-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <CardTitle className="text-base font-bold truncate">{order.codigo}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {order.tipo === "MESA"
                        ? `Mesa ${order.mesaNumero || "-"}`
                        : order.tipo === "DELIVERY"
                          ? order.clienteNombre || "Delivery"
                          : "Para llevar"}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <Badge className="bg-red-100 text-red-700 border-red-200">Anulado</Badge>
                    <p className="text-lg font-extrabold text-primary mt-1">{formatMoney(order.total)}</p>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-3 sm:p-4 pt-0 space-y-2.5">
                <div className="rounded-lg border border-red-200 bg-red-50 p-2.5">
                  <p className="text-[11px] uppercase tracking-wide text-red-700 font-semibold">Motivo</p>
                  <p className="text-sm text-red-800 mt-1 leading-snug">
                    {order.motivoAnulacion || "Sin motivo registrado"}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <p className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" />
                    <span>Anulado por: {order.anuladoPorNombre || "-"}</span>
                  </p>
                  <p className="inline-flex items-center gap-1.5">
                    <Clock3 className="h-3.5 w-3.5" />
                    <span>{formatDateTime(order.anuladoEn)}</span>
                  </p>
                  <p className="inline-flex items-center gap-1.5">
                    <Wallet className="h-3.5 w-3.5" />
                    <span>Mozo: {order.mozoNombre}</span>
                  </p>
                  <p className="inline-flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" />
                    <span>Creado: {formatDateTime(order.horaCreacion)}</span>
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card className="rounded-xl border border-border bg-card">
        <CardHeader className="p-3 sm:p-4 pb-2">
          <CardTitle className="text-sm font-bold">Items anulados del turno</CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          {filteredItems.length === 0 ? (
            <p className="text-xs text-muted-foreground">Sin items anulados en este turno.</p>
          ) : (
            <div className="space-y-2">
              {filteredItems.map((item) => (
                <div key={item.itemId} className="rounded-lg border border-violet-200 bg-violet-50/40 p-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-violet-900">{item.cantidadAnulada}x {item.productoNombre}</p>
                      <p className="text-xs text-violet-700 mt-0.5">Pedido {item.codigo} · {item.tipo}</p>
                    </div>
                    <p className="text-sm font-bold text-violet-800">{formatMoney(item.subtotalAnulado)}</p>
                  </div>
                  <p className="text-xs text-violet-700 mt-1">Motivo: {item.motivoAnulacion || "Sin motivo registrado"}</p>
                  <p className="text-[11px] text-violet-600 mt-1">
                    {item.anuladoPorNombre || "Usuario"} · {formatDateTime(item.anuladoEn)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {filteredOrders.length > 0 && (
        <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
          <AlertCircle className="h-3.5 w-3.5" />
          Mostrando {filteredOrders.length} registro(s) de anulacion del turno actual.
        </p>
      )}
    </div>
  )
}
