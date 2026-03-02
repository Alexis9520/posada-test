"use client"

import { useState, useCallback, useEffect } from "react"
import { toast } from "react-hot-toast"
import { usePOSStore } from "@/lib/store"
import { API_URL } from "@/lib/config"
import type {
  CashSession,
  CashMode,
  Order,
  Payment,
  Transaction,
  PaymentMethod,
  ProcessPaymentInput,
  CloseCashData,
  SalesByHour,
  PaymentMethodSummary,
  CashMovement,
  MixedPaymentMethodDetail,
  CancelledItemAudit,
  CancelledOrderAudit,
  CashierPaymentGroup,
  CashierPaymentItem,
  CashierGroupedPaymentsResponse,
} from "../types/cashier.types"
import {
  MOCK_ORDERS,
  MOCK_CASH_SESSION,
  MOCK_TRANSACTIONS,
  MOCK_SALES_BY_HOUR,
  MOCK_PAYMENT_SUMMARY,
  MOCK_CASH_MOVEMENTS,
} from "../data/mockData"

// ============================================
// HOOK: useCashRegister
// Maneja todo el estado y lógica de la caja
// Conectado al backend
// ============================================

interface UseCashRegisterOptions {
  userId?: string
  sedeId?: string
  enableMock?: boolean
}

interface BackendError {
  message?: string
  error?: string
  status?: number
}

interface EditOrderPayload {
  clienteNombre?: string
  clienteTelefono?: string
  clienteDireccion?: string
  notas?: string
}

type JsonRecord = Record<string, unknown>

function asRecord(value: unknown): JsonRecord {
  if (typeof value === "object" && value !== null) return value as JsonRecord
  return {}
}

function normalizeOrderType(rawType: string | undefined): Order["tipo"] {
  const value = (rawType || "MESA").toUpperCase()
  if (value === "DELIVERY") return "DELIVERY"
  if (value === "LLEVAR" || value === "PARA_LLEVAR") return "LLEVAR"
  return "MESA"
}

function parseBackendError(error: unknown): string {
  if (typeof error === "object" && error !== null) {
    const parsed = error as { message?: string; error?: string }
    if (parsed.message) return parsed.message
    if (parsed.error) return parsed.error
  }
  if (typeof error === "string") return error
  return "Error desconocido"
}

export function useCashRegister({ userId, sedeId, enableMock = false }: UseCashRegisterOptions) {
  console.log("🚀 useCashRegister - API_URL:", API_URL)
  const { currentUser, isHydrated } = usePOSStore()
  const token = currentUser?.token
  const resolvedUserId = userId ?? currentUser?.id ?? ""
  const resolvedSedeId = sedeId ?? currentUser?.sedeId ?? ""
  
  console.log("👤 User:", { 
    id: resolvedUserId, 
    sedeId: resolvedSedeId,
    hasToken: !!token,
    isHydrated 
  })

  // Estados principales
  const [session, setSession] = useState<CashSession | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [groupedPayments, setGroupedPayments] = useState<CashierPaymentGroup[]>([])
  const [salesByHour, setSalesByHour] = useState<SalesByHour[]>([])
  const [paymentSummary, setPaymentSummary] = useState<PaymentMethodSummary[]>([])
  const [movements, setMovements] = useState<CashMovement[]>([])
  const [cancelledOrdersCurrentShift, setCancelledOrdersCurrentShift] = useState<CancelledOrderAudit[]>([])
  const [cancelledItemsCurrentShift, setCancelledItemsCurrentShift] = useState<CancelledItemAudit[]>([])
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isAuditLoading, setIsAuditLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Estados UI
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [lastPayment, setLastPayment] = useState<Payment | null>(null)

  // Estado para validación de apertura (una caja por día)
  const [canOpenToday, setCanOpenToday] = useState<boolean>(true)
  const [cannotOpenReason, setCannotOpenReason] = useState<string | null>(null)
  const [todaySession, setTodaySession] = useState<CashSession | null>(null)

  const getHeaders = useCallback(
    () => ({
      Authorization: `Bearer ${token || ""}`,
      "Content-Type": "application/json",
    }),
    [token],
  )

  const mapCashSession = useCallback((rawData: unknown): CashSession => {
    const data = asRecord(rawData)
    return {
      id: data.id,
      sedeId: data.sedeId,
      sedeNombre: data.sedeNombre,
      usuarioId: data.usuarioId,
      usuarioNombre: data.usuarioNombre,
      montoApertura: Number(data.montoApertura ?? 0),
      montoCierre: data.montoCierre != null ? Number(data.montoCierre) : undefined,
      montoSistema: data.montoSistema != null ? Number(data.montoSistema) : undefined,
      diferencia: data.diferencia != null ? Number(data.diferencia) : undefined,
      fechaApertura: data.fechaApertura,
      fechaCierre: data.fechaCierre ?? undefined,
      estado: data.estado,
      modo: data.modo || "LIBRE",
      totalVentas: Number(data.totalVentas ?? 0),
      totalEfectivo: data.totalEfectivo != null ? Number(data.totalEfectivo) : undefined,
      totalTarjetas: data.totalTarjetas != null ? Number(data.totalTarjetas) : undefined,
      totalDigitales: data.totalDigitales != null ? Number(data.totalDigitales) : undefined,
      totalEntradas: data.totalEntradas != null ? Number(data.totalEntradas) : undefined,
      totalSalidas: data.totalSalidas != null ? Number(data.totalSalidas) : undefined,
      cantidadTransacciones: Number(data.cantidadTransacciones ?? 0),
    }
  }, [])

  const mapOrder = useCallback((rawOrder: unknown): Order => {
    const order = asRecord(rawOrder)
    const itemsRaw = Array.isArray(order.items) ? order.items : []
    return {
      id: order.id,
      codigo: order.codigo,
      tipo: normalizeOrderType(order.tipo),
      sedeOrigenId: order.sedeOrigenId ?? order.sedeId,
      sedeId: order.sedeId ?? order.sedeOrigenId,
      mesaId: order.mesaId ?? undefined,
      mesaNumero: order.mesaNumero ?? undefined,
      mozoId: order.mozoId,
      mozoNombre: order.mozoNombre,
      // Backend usa sedeOrigenNombre, fallback a sedeNombre para compatibilidad
      sedeNombre: order.sedeOrigenNombre ?? order.sedeNombre ?? "Sede",
      clienteNombre: order.clienteNombre ?? undefined,
      clienteTelefono: order.clienteTelefono ?? undefined,
      clienteDireccion: order.clienteDireccion ?? undefined,
      // Backend retorna items como lista de PedidoDetalleResponse
      items: itemsRaw
        ? itemsRaw.map((rawItem) => {
            const item = asRecord(rawItem)
            return {
              id: item.id,
              productoId: item.productoId,
              productoNombre: item.productoNombre,
              cantidad: item.cantidad,
              precioUnitario: Number(item.productoPrecio ?? 0),
              productoPrecio: Number(item.productoPrecio ?? 0),
              subtotal: Number(item.subtotal ?? 0),
              // Campos para pago parcial
              cantidadPagada: item.cantidadPagada ?? 0,
              cantidadPendiente: item.cantidadPendiente ?? item.cantidad,
              subtotalPagado: item.subtotalPagado ?? 0,
              subtotalPendiente: item.subtotalPendiente ?? Number(item.subtotal ?? 0),
              notas: item.notas ?? undefined,
              tipo: item.tipo,
              estadoCocina: item.estadoCocina,
              sedeCocinaId: item.sedeCocinaId ?? undefined,
              sedeCocinaNombre: item.sedeCocinaNombre ?? undefined,
            }
          })
        : [],
      subtotal: Number(order.subtotal ?? 0),
      descuento: Number(order.descuento ?? 0),
      impuestos: Number(order.impuestos ?? 0), // El backend no envía este campo (0 por defecto)
      total: Number(order.total ?? 0),
      estado: order.estado,
      horaCreacion: order.horaCreacion,
      horaEnvioCocina: order.horaEnvioCocina ?? undefined,
      horaListo: order.horaListo ?? undefined,
      horaEntrega: order.horaEntrega ?? undefined,
      horaCierre: order.horaCierre ?? undefined,
      notas: order.notas ?? undefined,
    }
  }, [])

  const mapCancelledOrderAudit = useCallback((rawItem: unknown): CancelledOrderAudit => {
    const item = asRecord(rawItem)
    return {
      pedidoId: item.pedidoId,
      codigo: item.codigo,
      tipo: normalizeOrderType(item.tipo),
      mesaNumero: item.mesaNumero ?? undefined,
      clienteNombre: item.clienteNombre ?? undefined,
      mozoNombre: item.mozoNombre,
      total: Number(item.total ?? 0),
      motivoAnulacion: item.motivoAnulacion ?? undefined,
      anuladoEn: item.anuladoEn ?? undefined,
      anuladoPorNombre: item.anuladoPorNombre ?? undefined,
      horaCreacion: item.horaCreacion,
    }
  }, [])

  const mapCancelledItemAudit = useCallback((rawItem: unknown): CancelledItemAudit => {
    const item = asRecord(rawItem)
    return {
      pedidoId: item.pedidoId,
      codigo: item.codigo,
      tipo: normalizeOrderType(item.tipo),
      mesaNumero: item.mesaNumero ?? undefined,
      mozoNombre: item.mozoNombre,
      itemId: item.itemId,
      itemPadreId: item.itemPadreId ?? undefined,
      productoNombre: item.productoNombre,
      cantidadAnulada: Number(item.cantidadAnulada ?? 0),
      subtotalAnulado: Number(item.subtotalAnulado ?? 0),
      motivoAnulacion: item.motivoAnulacion ?? undefined,
      anuladoEn: item.anuladoEn ?? undefined,
      anuladoPorNombre: item.anuladoPorNombre ?? undefined,
      horaCreacionPedido: item.horaCreacionPedido,
    }
  }, [])

  const mapPayment = useCallback(
    (rawData: unknown, order: Order, payload: ProcessPaymentInput): Payment => {
      const data = asRecord(rawData)
      const metodoPagoSimple = payload.tipo === "SIMPLE" ? payload.metodoPago : null
      const montoRecibidoSimple = payload.tipo === "SIMPLE" ? payload.montoRecibido : 0
      // Manejar fechaPago que puede venir como string ISO o array [year, month, day, hour, minute, second]
      let fechaPago: string
      if (Array.isArray(data.fechaPago)) {
        // Formato [2024, 1, 15, 10, 30, 0] -> "2024-01-15T10:30:00"
        const [year, month, day, hour = 0, minute = 0, second = 0] = data.fechaPago
        fechaPago = new Date(year, month - 1, day, hour, minute, second).toISOString()
      } else if (typeof data.fechaPago === 'string') {
        fechaPago = data.fechaPago
      } else {
        fechaPago = new Date().toISOString()
      }

      // Mapear vuelto del backend (BigDecimal -> number)
      let vuelto: number | undefined
      if (data.vuelto !== undefined && data.vuelto !== null) {
        vuelto = Number(data.vuelto)
      } else if (payload.tipo === "SIMPLE" && metodoPagoSimple === "EFECTIVO") {
        vuelto = Math.max(0, montoRecibidoSimple - order.total)
      }

      // Calcular montoRecibido si no viene del backend
      // Para EFECTIVO: es lo que dio el cliente (montoRecibido param)
      // Para otros métodos (Yape/Plin): es igual al monto total
      let montoRecibidoFinal: number
      if (data.montoRecibido !== undefined && data.montoRecibido !== null) {
        montoRecibidoFinal = Number(data.montoRecibido)
      } else if (payload.tipo === "SIMPLE" && metodoPagoSimple === "EFECTIVO") {
        montoRecibidoFinal = montoRecibidoSimple
      } else if (payload.tipo === "MIXTO") {
        montoRecibidoFinal = Number(data.monto ?? order.total)
      } else {
        montoRecibidoFinal = Number(data.monto ?? order.total)
      }

      const detallesBackend = Array.isArray(data.detalles) ? data.detalles : []
      const detalles: MixedPaymentMethodDetail[] | undefined = detallesBackend.length > 0
        ? detallesBackend.map((rawDetalle) => {
            const detalle = asRecord(rawDetalle)
            const metodoPago = (detalle.metodoPago ?? null) as PaymentMethod | null
            return {
              metodoPago: metodoPago ?? "EFECTIVO",
              monto: Number(detalle.monto ?? 0),
              referencia: detalle.referencia ?? undefined,
              montoRecibido: metodoPago === "EFECTIVO" && detalle.vuelto != null
                ? Number(detalle.monto ?? 0) + Number(detalle.vuelto ?? 0)
                : undefined,
            }
          })
        : undefined

      return {
        id: data.id ?? `pay-${Date.now()}`,
        pedidoId: data.pedidoId ?? order.id,
        operacionPagoId: data.operacionPagoId ?? undefined,
        cajaSesionId: data.cajaSesionId ?? session?.id ?? "",
        monto: Number(data.monto ?? order.total),
        propina: Number(data.propina ?? 0),
        metodoPago: (data.metodoPago ?? metodoPagoSimple ?? null) as PaymentMethod | null,
        referencia: data.referencia ?? undefined,
        estado: "COMPLETADO",
        montoRecibido: payload.tipo === "MIXTO" ? undefined : montoRecibidoFinal,
        vuelto: vuelto,
        esPagoMixto: Boolean(data.esPagoMixto ?? payload.tipo === "MIXTO"),
        detalles,
        registradoPorId: data.registradoPorId ?? resolvedUserId,
        registradoPor: data.registradoPor ?? resolvedUserId,
        fechaPago: fechaPago,
      }
    },
    [resolvedUserId, session?.id],
  )

  // ============================================
  // MOCK DATA INICIAL (opcional)
  // ============================================
  useEffect(() => {
    if (enableMock && !session) {
      setIsLoading(true)
      setTimeout(() => {
        setSession(MOCK_CASH_SESSION)
        setOrders(MOCK_ORDERS)
        setTransactions(MOCK_TRANSACTIONS)
        setGroupedPayments([])
        setSalesByHour(MOCK_SALES_BY_HOUR)
        setPaymentSummary(MOCK_PAYMENT_SUMMARY)
        setMovements(MOCK_CASH_MOVEMENTS)
        setCancelledOrdersCurrentShift([])
        setIsLoading(false)
      }, 800)
    }
  }, [enableMock, session])

  // ============================================
  // FETCHERS
  // ============================================

  const fetchPendingOrders = useCallback(
    async (sessionId: string) => {
      if (!token || !isHydrated) return
      if (!sessionId || !resolvedSedeId) return

      // Backend: GET /api/v1/pedidos/sede/{sedeId}/pendientes-pago
      const response = await fetch(`${API_URL}/pedidos/sede/${resolvedSedeId}/pendientes-pago`, {
        headers: getHeaders(),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || `Error ${response.status}`)
      }

      const data = await response.json()
      // El backend retorna List<PedidoResponse> directo o envuelto
      const ordersList = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : [])
      setOrders(ordersList.map(mapOrder))
    },
    [getHeaders, mapOrder, resolvedSedeId, token, isHydrated],
  )

  const fetchTransactions = useCallback(
    async (sessionId: string) => {
      if (!token || !isHydrated) return
      if (!sessionId) return

      const toPaymentItem = (rawPago: unknown): CashierPaymentItem => {
        const pago = asRecord(rawPago)
        return {
          id: String(pago.id),
          pedidoId: String(pago.pedidoId),
          pedidoCodigo: String(pago.pedidoCodigo || `PAGO-${String(pago.id).slice(-6)}`),
          monto: Number(pago.monto ?? 0),
          propina: Number(pago.propina ?? 0),
          metodoPago: (pago.metodoPago ?? null) as PaymentMethod | null,
          referencia: pago.referencia ?? undefined,
          vuelto: pago.vuelto != null ? Number(pago.vuelto) : undefined,
          fechaPago: String(pago.fechaPago ?? new Date().toISOString()),
          operacionPagoId: String(pago.operacionPagoId ?? ""),
        }
      }

      const toGroup = (rawGrupo: unknown): CashierPaymentGroup => {
        const grupo = asRecord(rawGrupo)
        const pagos = Array.isArray(grupo?.pagos) ? grupo.pagos.map(toPaymentItem) : []
        return {
          pedidoId: String(grupo.pedidoId),
          pedidoCodigo: String(grupo.pedidoCodigo || `PED-${String(grupo.pedidoId).slice(-6)}`),
          totalPagadoPedido: Number(grupo.totalPagadoPedido ?? 0),
          cantidadPagos: Number(grupo.cantidadPagos ?? pagos.length),
          fechaPrimerPago: String(grupo.fechaPrimerPago ?? pagos[pagos.length - 1]?.fechaPago ?? new Date().toISOString()),
          fechaUltimoPago: String(grupo.fechaUltimoPago ?? pagos[0]?.fechaPago ?? new Date().toISOString()),
          pagos,
        }
      }

      let groupedSource: CashierPaymentGroup[] = []

      try {
        const groupedRes = await fetch(`${API_URL}/caja/${sessionId}/pagos?view=grouped`, {
          headers: getHeaders(),
        })

        if (!groupedRes.ok) {
          throw new Error(`Grouped payments unavailable (${groupedRes.status})`)
        }

        const groupedData: CashierGroupedPaymentsResponse = await groupedRes.json()
        groupedSource = Array.isArray(groupedData?.grupos) ? groupedData.grupos.map(toGroup) : []
      } catch (groupedError) {
        console.warn("[useCashRegister] grouped view failed, fallback to flat", groupedError)

        const flatRes = await fetch(`${API_URL}/caja/${sessionId}/pagos?view=flat`, {
          headers: getHeaders(),
        })

        if (!flatRes.ok) {
          const errorText = await flatRes.text()
          throw new Error(errorText || `Error ${flatRes.status}`)
        }

        const flatData = await flatRes.json()
        const pagosList = Array.isArray(flatData) ? flatData : (Array.isArray(flatData?.data) ? flatData.data : [])

        const groupedMap = new Map<string, CashierPaymentGroup>()
        pagosList
          .filter((pago) => asRecord(pago).pedidoId)
          .forEach((pago) => {
            const item = toPaymentItem(pago)
            const key = item.pedidoId
            const existing = groupedMap.get(key)
            if (!existing) {
              groupedMap.set(key, {
                pedidoId: item.pedidoId,
                pedidoCodigo: item.pedidoCodigo,
                totalPagadoPedido: item.monto,
                cantidadPagos: 1,
                fechaPrimerPago: item.fechaPago,
                fechaUltimoPago: item.fechaPago,
                pagos: [item],
              })
              return
            }

            existing.pagos.push(item)
            existing.totalPagadoPedido += item.monto
            existing.cantidadPagos += 1
            if (new Date(item.fechaPago).getTime() < new Date(existing.fechaPrimerPago).getTime()) {
              existing.fechaPrimerPago = item.fechaPago
            }
            if (new Date(item.fechaPago).getTime() > new Date(existing.fechaUltimoPago).getTime()) {
              existing.fechaUltimoPago = item.fechaPago
            }
          })

        groupedSource = Array.from(groupedMap.values())
      }

      const groupedNormalized = groupedSource
        .map((grupo) => ({
          ...grupo,
          pagos: [...grupo.pagos].sort((a, b) => new Date(b.fechaPago).getTime() - new Date(a.fechaPago).getTime()),
        }))
        .sort((a, b) => new Date(b.fechaUltimoPago).getTime() - new Date(a.fechaUltimoPago).getTime())

      setGroupedPayments(groupedNormalized)

      const transactionsMapped: Transaction[] = groupedNormalized
        .flatMap((grupo) =>
          grupo.pagos.map((pago) => ({
            id: pago.id,
            pedidoId: pago.pedidoId,
            operacionPagoId: pago.operacionPagoId,
            pedidoCodigo: grupo.pedidoCodigo,
            sedeId: resolvedSedeId,
            sedeNombre: session?.sedeNombre || "Sede",
            sedeTipo: "POLLERIA",
            mozoId: "",
            mozoNombre: "Cajero",
            tipo: "MESA",
            metodoPago: (pago.metodoPago ?? "EFECTIVO") as PaymentMethod,
            estadoPago: "COMPLETADO",
            hora: new Date(pago.fechaPago).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" }),
            fechaPago: pago.fechaPago,
            monto: Number(pago.monto ?? 0),
            items: 0,
            referencia: pago.referencia,
          }))
        )
        .sort((a, b) => new Date(b.fechaPago || 0).getTime() - new Date(a.fechaPago || 0).getTime())

      setTransactions(transactionsMapped)

      // Resumen por método de pago y ventas por hora calculado con datos reales del turno
      const totalVentasTurno = transactionsMapped.reduce((acc, tx) => acc + Number(tx.monto || 0), 0)
      const byMethod = transactionsMapped.reduce((acc: Record<string, { cantidad: number; monto: number }>, tx) => {
        const metodo = tx.metodoPago || "EFECTIVO"
        if (!acc[metodo]) acc[metodo] = { cantidad: 0, monto: 0 }
        acc[metodo].cantidad += 1
        acc[metodo].monto += Number(tx.monto || 0)
        return acc
      }, {} as Record<string, { cantidad: number; monto: number }>)

      const methodMeta: Record<string, { nombre: string; icon: string; color: string }> = {
        EFECTIVO: { nombre: "Efectivo", icon: "banknote", color: "#22c55e" },
        YAPE: { nombre: "Yape", icon: "smartphone", color: "#7c3aed" },
        PLIN: { nombre: "Plin", icon: "smartphone", color: "#2563eb" },
        PAGO_CONTRA_ENTREGA: { nombre: "Contra Entrega", icon: "credit-card", color: "#0ea5e9" },
      }

      const paymentMethods: PaymentMethodSummary[] = Object.entries(methodMeta).map(([metodo, meta]) => {
        const data = byMethod[metodo] || { cantidad: 0, monto: 0 }
        return {
          metodo: metodo as PaymentMethod,
          nombre: meta.nombre,
          cantidad: data.cantidad,
          monto: data.monto,
          porcentaje: totalVentasTurno > 0 ? Math.round((data.monto / totalVentasTurno) * 100) : 0,
          icon: meta.icon,
          color: meta.color,
        }
      })
      setPaymentSummary(paymentMethods)

      const byHour = transactionsMapped.reduce((acc: Record<number, { ventas: number; pedidos: number }>, tx) => {
        const date = new Date(tx.fechaPago || Date.now())
        const hour = Number.isNaN(date.getHours()) ? new Date().getHours() : date.getHours()
        if (!acc[hour]) acc[hour] = { ventas: 0, pedidos: 0 }
        acc[hour].ventas += Number(tx.monto || 0)
        acc[hour].pedidos += 1
        return acc
      }, {} as Record<number, { ventas: number; pedidos: number }>)

      const salesData: SalesByHour[] = Array.from({ length: 24 }, (_, hour) => {
        const data = byHour[hour] || { ventas: 0, pedidos: 0 }
        return {
          hora: `${hour.toString().padStart(2, "0")}:00`,
          horaLabel: `${hour.toString().padStart(2, "0")}h`,
          ventas: Number(data.ventas.toFixed(2)),
          pedidos: data.pedidos,
        }
      })
      setSalesByHour(salesData)
    },
    [getHeaders, resolvedSedeId, token, isHydrated, session?.sedeNombre],
  )

  const fetchStats = useCallback(
    async (sessionId: string) => {
      if (!token || !isHydrated) return
      if (!sessionId) return

      // Backend: GET /api/v1/caja/{cajaId}/estado
      const response = await fetch(`${API_URL}/caja/${sessionId}/estado`, {
        headers: getHeaders(),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || `Error ${response.status}`)
      }

      const estado = await response.json()
      
      // Totales de turno reales para cards del resumen
      setSession((prev) =>
        prev
          ? {
              ...prev,
              totalVentas: Number(estado.totalVentas || 0),
              totalEfectivo: Number(estado.totalEfectivo || 0),
              totalTarjetas: Number(estado.totalTarjetas || 0),
              totalDigitales: Number(estado.totalDigitales || 0),
              totalEntradas: Number(estado.totalEntradas || 0),
              totalSalidas: Number(estado.totalSalidas || 0),
              cantidadTransacciones: Number(estado.cantidadPedidos || 0),
              montoSistema: Number(estado.saldoEsperado || 0),
            }
          : prev,
      )
    },
    [getHeaders, token, isHydrated],
  )

  const fetchMovements = useCallback(
    async (sessionId: string) => {
      if (!token || !isHydrated) return
      if (!sessionId) return

      const response = await fetch(`${API_URL}/caja/${sessionId}/movimientos`, {
        headers: getHeaders(),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || `Error ${response.status}`)
      }

      const data = await response.json()
      const movimientosList = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : [])

      setMovements(
        movimientosList
          .map((rawMov) => {
            const mov = asRecord(rawMov)
            return {
              id: mov.id,
              cajaSesionId: sessionId,
              tipo: mov.tipo,
              categoria: mov.categoria,
              concepto: mov.concepto,
              monto: Number(mov.monto ?? 0),
              realizadoPorId: mov.realizadoPorId ?? "",
              realizadoPorNombre: mov.realizadoPor ?? mov.realizadoPorNombre ?? "Usuario",
              notas: mov.notas ?? undefined,
              createdAt: mov.createdAt,
            }
          })
          .sort((a, b) => {
            const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0
            const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0
            return bTime - aTime
          })
      )
    },
    [getHeaders, isHydrated, token],
  )

  const fetchCancelledOrders = useCallback(
    async (sessionId: string) => {
      if (!token || !isHydrated || !sessionId) return

      setIsAuditLoading(true)
      try {
        const response = await fetch(`${API_URL}/caja/${sessionId}/pedidos-anulados`, {
          headers: getHeaders(),
        })

        if (!response.ok) {
          const errorText = await response.text()
          throw new Error(errorText || `Error ${response.status}`)
        }

        const data = await response.json()
        const list = Array.isArray(data) ? data : []
        setCancelledOrdersCurrentShift(list.map(mapCancelledOrderAudit))
      } catch (err) {
        console.error("Error al cargar pedidos anulados", err)
        setCancelledOrdersCurrentShift([])
      } finally {
        setIsAuditLoading(false)
      }
    },
    [getHeaders, isHydrated, mapCancelledOrderAudit, token],
  )

  const fetchCancelledItems = useCallback(
    async (sessionId: string) => {
      if (!token || !isHydrated || !sessionId) return

      try {
        const response = await fetch(`${API_URL}/caja/${sessionId}/items-anulados`, {
          headers: getHeaders(),
        })

        if (!response.ok) {
          const errorText = await response.text()
          throw new Error(errorText || `Error ${response.status}`)
        }

        const data = await response.json()
        const list = Array.isArray(data) ? data : []
        setCancelledItemsCurrentShift(list.map(mapCancelledItemAudit))
      } catch (err) {
        console.error("Error al cargar items anulados", err)
        setCancelledItemsCurrentShift([])
      }
    },
    [getHeaders, isHydrated, mapCancelledItemAudit, token],
  )

  const refreshSessionData = useCallback(
    async (sessionId: string) => {
      await Promise.all([
        fetchPendingOrders(sessionId),
        fetchTransactions(sessionId),
        fetchStats(sessionId),
        fetchMovements(sessionId),
        fetchCancelledOrders(sessionId),
        fetchCancelledItems(sessionId),
      ])
    },
    [fetchPendingOrders, fetchTransactions, fetchStats, fetchMovements, fetchCancelledOrders, fetchCancelledItems],
  )

  // Verificar si se puede abrir caja ahora (sin caja abierta simultanea)
  const checkCanOpenToday = useCallback(async () => {
    if (!isHydrated || !token || !resolvedSedeId) return

    try {
      const response = await fetch(`${API_URL}/caja/sede/${resolvedSedeId}/puede-abrir`, {
        headers: getHeaders(),
      })

      if (response.ok) {
        const data = await response.json()
        setCanOpenToday(data.puedeAbrir)
        setCannotOpenReason(data.motivo || null)
        
        // Si hay caja abierta existente, guardarla
        if (data.cajaExistente && typeof data.cajaExistente === 'object') {
          setTodaySession(mapCashSession(data.cajaExistente))
        } else {
          setTodaySession(null)
        }
      }
    } catch (err) {
      console.error("Error al verificar si se puede abrir caja:", err)
      // Por defecto permitimos intentar, el backend hará la validación final
      setCanOpenToday(true)
      setCannotOpenReason(null)
    }
  }, [getHeaders, isHydrated, mapCashSession, resolvedSedeId, token])

  const fetchActiveSession = useCallback(async () => {
    if (enableMock) return
    if (!isHydrated || !token || !resolvedSedeId) return

    setIsLoading(true)
    setError(null)

    try {
      // Backend: GET /api/v1/caja/sede/{sedeId}/abierta
      const response = await fetch(`${API_URL}/caja/sede/${resolvedSedeId}/abierta`, {
        headers: getHeaders(),
      })

      if (response.status === 204) {
        setSession(null)
        setOrders([])
        setTransactions([])
        setGroupedPayments([])
        setSalesByHour([])
        setPaymentSummary([])
        setMovements([])
        setCancelledOrdersCurrentShift([])
        // Verificar si se puede abrir caja ahora
        await checkCanOpenToday()
        return
      }

      if (!response.ok) {
        const errorText = await response.text()
        let errorMessage = `Error ${response.status}`

        try {
          const errorJson = JSON.parse(errorText)
          errorMessage = errorJson.message || errorJson.error || errorMessage
        } catch {
          errorMessage = errorText || errorMessage
        }

        if (response.status === 500) {
          console.error('Error del servidor al cargar caja activa:', errorText)
          throw new Error('Error del servidor. Por favor, verifique que el backend esté funcionando correctamente.')
        }

        throw new Error(errorMessage)
      }

      const data = await response.json()
      const mapped = mapCashSession(data)
      setSession(mapped)
      await refreshSessionData(mapped.id)
    } catch (err: unknown) {
      const msg = parseBackendError(err)
      setError(msg)
      toast.error(`Error al cargar caja activa: ${msg}`)
    } finally {
      setIsLoading(false)
    }
  }, [enableMock, checkCanOpenToday, getHeaders, isHydrated, mapCashSession, refreshSessionData, resolvedSedeId, token])

  useEffect(() => {
    if (!enableMock) {
      fetchActiveSession()
    }
  }, [enableMock, fetchActiveSession])

  // ============================================
  // ACCIONES DE CAJA
  // ============================================

  const openCash = useCallback(
    async (montoApertura: number, modo: CashMode = "LIBRE", overrideSedeId?: string): Promise<boolean> => {
      // Usar el sedeId override si se proporciona (para ADMIN_SISTEMA), sino el resolvedSedeId
      const targetSedeId = overrideSedeId || resolvedSedeId
      
      console.log("🔍 openCash - token:", !!token, "sedeId:", targetSedeId, "userId:", resolvedUserId, "modo:", modo)
      
      if (!token) {
        setError("No hay token de autenticación")
        toast.error("Error: No estás autenticado")
        return false
      }
      
      if (!targetSedeId) {
        setError("No tienes una sede asignada. Contacta al administrador.")
        toast.error("Error: No tienes sede asignada")
        return false
      }

      setIsLoading(true)
      setError(null)

      try {
        const url = `${API_URL}/caja/sede/${targetSedeId}/abrir`
        console.log("🌐 POST", url)
        
        const response = await fetch(url, {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify({
            montoApertura,
            modo,
          }),
        })

        console.log("📡 Response status:", response.status)

        if (!response.ok) {
          let errorMsg = `Error ${response.status}`
          const errorText = await response.text()
          console.error("❌ Error response:", errorText)
          
          try {
            const errorData: BackendError = JSON.parse(errorText)
            errorMsg = parseBackendError(errorData)
          } catch {
            errorMsg = errorText || `Error HTTP ${response.status}`
          }
          throw new Error(errorMsg)
        }

        const data = await response.json()
        const mapped = mapCashSession(data)
        setSession(mapped)
        try {
          await refreshSessionData(mapped.id)
        } catch (err) {
          console.error("Error al refrescar datos de la sesión:", err)
        }
        return true
      } catch (err: unknown) {
        const msg = parseBackendError(err)
        setError(msg)
        toast.error(`Error al abrir la caja: ${msg}`)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    [getHeaders, mapCashSession, refreshSessionData, resolvedSedeId, resolvedUserId, token],
  )

  const closeCash = useCallback(
    async (data: CloseCashData): Promise<boolean> => {
      if (!token || !session?.id) {
        setError("No hay sesión activa")
        return false
      }

      if (orders.length > 0) {
        const msg = `No puedes cerrar caja: hay ${orders.length} pedido(s) pendiente(s) de cobro.`
        setError(msg)
        toast.error(msg)
        return false
      }

      setIsLoading(true)
      setError(null)

      try {
        // Convertir arqueoDetalle al formato que espera el backend
        // Backend espera: { "billetes_200": 5, "monedas_1": 10 } o similar (Map<String, Any>)
        const arqueoEfectivo: Record<string, number> = {}
        if (data.arqueoDetalle) {
          data.arqueoDetalle.forEach((item) => {
            const key = item.denominacion >= 10 
              ? `billetes_${item.denominacion}` 
              : `monedas_${item.denominacion}`
            arqueoEfectivo[key] = item.cantidad
          })
        }

        // MOCK
        if (enableMock) {
          await new Promise(resolve => setTimeout(resolve, 1000));
          setSession(null)
          setOrders([])
          setTransactions([])
          setGroupedPayments([])
          setSalesByHour([])
          setPaymentSummary([])
          setMovements([])
          setCancelledOrdersCurrentShift([])
          setSelectedOrderId(null)
          toast.success("Caja cerrada correctamente (Mock)")
          return true
        }

        // Backend: POST /api/v1/caja/{cajaId}/cerrar
        // Body: { "montoCierre": 1500.00, "arqueoEfectivo": {...}, "arqueoNotas": "..." }
        const response = await fetch(`${API_URL}/caja/${session.id}/cerrar`, {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify({
            montoCierre: data.montoCierre,
            arqueoEfectivo: Object.keys(arqueoEfectivo).length > 0 ? arqueoEfectivo : undefined,
            arqueoNotas: data.observaciones,
          }),
        })

        if (!response.ok) {
          let errorMsg = `Error ${response.status}`
          try {
            const errorData: BackendError = await response.json()
            errorMsg = parseBackendError(errorData)
          } catch {
            errorMsg = await response.text()
          }
          throw new Error(errorMsg)
        }

        await response.json()

        setSession(null)
        setOrders([])
        setTransactions([])
        setGroupedPayments([])
        setSalesByHour([])
        setPaymentSummary([])
        setMovements([])
        setCancelledOrdersCurrentShift([])
        setSelectedOrderId(null)
        return true
      } catch (err: unknown) {
        const msg = parseBackendError(err)
        setError(msg)
        toast.error(`Error al cerrar la caja: ${msg}`)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    [enableMock, getHeaders, orders.length, session?.id, token],
  )

  // ============================================
  // ACCIONES DE PAGO
  // ============================================

  const processPayment = useCallback(
    async (input: ProcessPaymentInput): Promise<Payment | null> => {
      if (!token || !session?.id) {
        setError("No hay sesión activa")
        return null
      }

      const orderId = input.orderId
      const order = orders.find((o) => o.id === orderId)
      if (!order) {
        setError("Pedido no encontrado")
        return null
      }

      setIsProcessingPayment(true)
      setError(null)

      try {
        const isSimple = input.tipo === "SIMPLE"
        const metodoPago = isSimple ? input.metodoPago : null
        const montoRecibido = isSimple ? input.montoRecibido : 0
        const isEfectivo = metodoPago === "EFECTIVO"
        const isTenthStep = (value: number) =>
          Number.isFinite(value) && value >= 0 && Math.abs(value * 10 - Math.round(value * 10)) < 0.000001

        // Validar PAGO PARCIAL
        const isParcial = input.tipo === "PARCIAL"
        if (isParcial) {
          const items = input.items
          if (!Array.isArray(items) || items.length === 0) {
            const msg = "Debes seleccionar al menos un item para cobrar"
            setError(msg)
            toast.error(msg)
            return null
          }

          const totalParcial = items.reduce((acc, item) => {
            const orderItem = order.items.find((i) => i.id === item.pedidoDetalleId)
            if (!orderItem) return acc
            return acc + (orderItem.productoPrecio * item.cantidad)
          }, 0)

          if (totalParcial <= 0) {
            const msg = "El monto a cobrar debe ser mayor a 0"
            setError(msg)
            toast.error(msg)
            return null
          }

          // Validar método de pago para pago parcial
          if (input.metodoPago) {
            const montoRecibido = input.montoRecibido ?? totalParcial
            if (input.metodoPago === "EFECTIVO" && !isTenthStep(montoRecibido)) {
              const msg = "El monto recibido debe estar en pasos de 0.10"
              setError(msg)
              toast.error(msg)
              return null
            }
          } else if (input.metodosPago) {
            const metodos = input.metodosPago
            const totalMetodos = metodos.reduce((acc, m) => acc + Number(m.monto || 0), 0)
            if (Math.abs(totalMetodos - totalParcial) >= 0.005) {
              const msg = `La suma de métodos debe ser igual al total a cobrar (S/ ${totalParcial.toFixed(2)})`
              setError(msg)
              toast.error(msg)
              return null
            }
          }
        } else if (isSimple) {
          if (!Number.isFinite(montoRecibido) || montoRecibido < 0) {
            const msg = "El monto recibido no es valido"
            setError(msg)
            toast.error(msg)
            return null
          }

          if (isEfectivo) {
            if (!isTenthStep(montoRecibido)) {
              const msg = "El monto en efectivo debe estar en pasos de 0.10 (ej: 10.10, 10.20, 11.00)"
              setError(msg)
              toast.error(msg)
              return null
            }
          }
        } else {
          const metodos = input.metodosPago
          if (!Array.isArray(metodos) || metodos.length === 0) {
            const msg = "Debes agregar al menos un metodo para pago mixto"
            setError(msg)
            toast.error(msg)
            return null
          }

          const used = metodos.map((m) => m.metodoPago)
          if (new Set(used).size !== used.length) {
            const msg = "No se permite repetir metodos de pago en mixto"
            setError(msg)
            toast.error(msg)
            return null
          }

          const orderPendingTotal = order.items.reduce((sum, item) => sum + (item.subtotalPendiente ?? item.subtotal), 0)
          const totalMixto = metodos.reduce((acc, m) => acc + Number(m.monto || 0), 0)
          if (Math.abs(totalMixto - orderPendingTotal) >= 0.005) {
            const msg = `La suma de metodos (S/ ${totalMixto.toFixed(2)}) debe ser igual al saldo pendiente (S/ ${orderPendingTotal.toFixed(2)})`
            setError(msg)
            toast.error(msg)
            return null
          }

          for (const metodo of metodos) {
            if (!Number.isFinite(metodo.monto) || metodo.monto <= 0) {
              const msg = "Cada metodo debe tener un monto valido"
              setError(msg)
              toast.error(msg)
              return null
            }

            if (!isTenthStep(metodo.monto)) {
              const msg = "Cada monto debe estar en pasos de 0.10 (ej: 12.30, 12.40, 13.00)"
              setError(msg)
              toast.error(msg)
              return null
            }

            if (metodo.metodoPago === "EFECTIVO") {
              const efectivoRecibido = metodo.montoRecibido ?? metodo.monto
              if (!isTenthStep(efectivoRecibido)) {
                const msg = "El recibido en efectivo debe estar en pasos de 0.10"
                setError(msg)
                toast.error(msg)
                return null
              }
              if (!Number.isFinite(efectivoRecibido) || efectivoRecibido < metodo.monto) {
                const msg = "En EFECTIVO debes ingresar un monto recibido mayor o igual al monto"
                setError(msg)
                toast.error(msg)
                return null
              }
            }
          }
        }

        // MOCK
        if (enableMock) {
          await new Promise(resolve => setTimeout(resolve, 800));
          const mockPayment: Payment = {
            id: `pay-${Date.now()}`,
            pedidoId: orderId,
            cajaSesionId: session.id,
            monto: order.total,
            propina: 0,
            metodoPago: metodoPago ?? undefined,
            estado: "COMPLETADO",
            montoRecibido: isSimple && isEfectivo ? montoRecibido : undefined,
            vuelto: isSimple && isEfectivo ? Math.max(0, montoRecibido - order.total) : undefined,
            esPagoMixto: !isSimple,
            detalles: !isSimple
              ? input.metodosPago.map((m) => ({
                metodoPago: m.metodoPago,
                monto: m.monto,
                referencia: m.referencia,
                montoRecibido: m.montoRecibido,
              }))
              : undefined,
            registradoPorId: resolvedUserId,
            registradoPor: resolvedUserId,
            fechaPago: new Date().toISOString()
          }

          setOrders((prev) => prev.filter((o) => o.id !== orderId));
          setTransactions(prev => [{
            id: mockPayment.id,
            pedidoId: order.id,
            pedidoCodigo: order.codigo,
            sedeId: order.sedeId ?? order.sedeOrigenId,
            sedeNombre: order.sedeNombre,
            sedeTipo: "POLLERIA",
            mozoId: order.mozoId,
            mozoNombre: order.mozoNombre,
            tipo: order.tipo,
            metodoPago: metodoPago ?? "EFECTIVO",
            estadoPago: "COMPLETADO",
            hora: new Date().toLocaleTimeString(),
            monto: order.total,
            items: order.items.length
          }, ...prev]);

          setSession(prev => prev ? { ...prev, totalVentas: prev.totalVentas + order.total } : null);
          setLastPayment(mockPayment);
          setSelectedOrderId(null)
          toast.success("Pago procesado (Mock)");
          return mockPayment;
        }

        // Backend: POST /api/v1/caja/{cajaId}/pago, /api/v1/pedidos/{id}/pagar-parcial o /api/v1/pedidos/{id}/pago-adelantado
        let response

        // Determinar si es pago adelantado
        const isPagoAdelantado = input.tipo === "PAGO_ADELANTADO" || input.tipo === "PAGO_ADELANTADO_MIXTO"

        if (isParcial) {
          // Pago parcial por items - usar endpoint de pedidos
          const bodyParcial: Record<string, unknown> = {
            items: input.items.map((item) => ({
              pedidoDetalleId: item.pedidoDetalleId,
              cantidad: item.cantidad,
            })),
            propina: 0,
          }

          if (input.metodoPago) {
            bodyParcial.metodoPago = input.metodoPago
            bodyParcial.montoRecibido = input.montoRecibido
          } else if (input.metodosPago) {
            bodyParcial.metodosPago = input.metodosPago.map((m) => ({
              metodoPago: m.metodoPago,
              monto: Number(m.monto.toFixed(2)),
              referencia: m.referencia,
              montoRecibido: m.metodoPago === "EFECTIVO" ? Number((m.montoRecibido ?? m.monto).toFixed(2)) : undefined,
            }))
          }

          response = await fetch(`${API_URL}/pedidos/${orderId}/pagar-parcial`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(bodyParcial),
          })
        } else if (isPagoAdelantado) {
          // Pago adelantado - usar endpoint específico
          const esMixto = input.tipo === "PAGO_ADELANTADO_MIXTO"
          
          if (esMixto) {
            response = await fetch(`${API_URL}/pedidos/${orderId}/pago-adelantado`, {
              method: "POST",
              headers: getHeaders(),
              body: JSON.stringify({
                metodosPago: input.metodosPago?.map((m) => ({
                  metodoPago: m.metodoPago,
                  monto: Number(m.monto.toFixed(2)),
                  referencia: m.referencia,
                  montoRecibido: m.metodoPago === "EFECTIVO" ? Number((m.montoRecibido ?? m.monto).toFixed(2)) : undefined,
                })),
              }),
            })
          } else {
            response = await fetch(`${API_URL}/pedidos/${orderId}/pago-adelantado`, {
              method: "POST",
              headers: getHeaders(),
              body: JSON.stringify({
                metodoPago: metodoPago,
                montoRecibido: isEfectivo ? montoRecibido : undefined,
              }),
            })
          }
        } else {
          // Pago completo normal - usar endpoint de caja
          response = await fetch(`${API_URL}/caja/${session.id}/pago`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({
              pedidoId: orderId,
              metodoPago: isSimple ? metodoPago : undefined,
              montoRecibido: isSimple && isEfectivo ? montoRecibido : undefined,
              metodosPago: !isSimple
                ? input.metodosPago.map((m) => ({
                  metodoPago: m.metodoPago,
                  monto: Number(m.monto.toFixed(2)),
                  referencia: m.referencia,
                  montoRecibido: m.metodoPago === "EFECTIVO" ? Number((m.montoRecibido ?? m.monto).toFixed(2)) : undefined,
                }))
                : undefined,
              propina: 0,
            }),
          })
        }

        if (!response.ok) {
          let errorMsg = `Error ${response.status}`
          try {
            const errorData: BackendError = await response.json()
            errorMsg = parseBackendError(errorData)
          } catch {
            errorMsg = await response.text()
          }
          throw new Error(errorMsg)
        }

        const data = await response.json()
        console.log("[useCashRegister] Respuesta del backend:", data)
        const payment = mapPayment(data, order, input)
        console.log("[useCashRegister] Payment mapeado:", payment)

        // Calcular monto pagado (para pagos parciales)
        const montoPagado = isParcial
          ? input.items.reduce((acc, item) => {
              const orderItem = order.items.find((i) => i.id === item.pedidoDetalleId)
              if (!orderItem) return acc
              return acc + (orderItem.productoPrecio * item.cantidad)
            }, 0)
          : order.total

        // Actualizar estado local
        if (isParcial) {
          // Para pagos parciales: actualizar el pedido o remover si está completamente pagado
          const todosItemsPagados = order.items.every((item) => {
            const itemPagado = item.cantidadPagada ?? 0
            const cantidadSeleccionada = input.items.find((i) => i.pedidoDetalleId === item.id)?.cantidad ?? 0
            return (itemPagado + cantidadSeleccionada) >= item.cantidad
          })
          
          if (todosItemsPagados || data.estado === "PAGADO") {
            setOrders((prev) => prev.filter((o) => o.id !== orderId))
          } else {
            // Refrescar el pedido para obtener los nuevos saldos
            void fetchPendingOrders(session.id)
          }
        } else if (isPagoAdelantado) {
          // Para pagos adelantados: NO remover el pedido, actualizar su estado a PAGO_ADELANTADO
          // El pedido sigue en la lista con saldo pendiente = 0 pero la mesa sigue ocupada
          setOrders((prev) =>
            prev.map((o) => {
              if (o.id !== orderId) return o
              return {
                ...o,
                estado: "PAGO_ADELANTADO" as const,
                totalPagado: o.total,
                totalPendiente: 0,
              }
            })
          )
        } else {
          // Para pagos completos normales: remover el pedido
          setOrders((prev) => prev.filter((o) => o.id !== orderId))
        }

        setTransactions((prev) => [
          {
            id: payment.id,
            pedidoId: order.id,
            pedidoCodigo: order.codigo,
            sedeId: order.sedeId ?? order.sedeOrigenId,
            sedeNombre: order.sedeNombre,
            sedeTipo: order.sedeNombre?.toLowerCase().includes("restaurante")
              ? "RESTAURANTE"
              : order.sedeNombre?.toLowerCase().includes("bar")
                ? "BAR"
                : "POLLERIA",
            mozoId: order.mozoId,
            mozoNombre: order.mozoNombre,
            tipo: order.tipo,
            metodoPago: payment.metodoPago ?? "EFECTIVO",
            estadoPago: payment.estado,
            hora: new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" }),
            monto: montoPagado,
            items: isParcial ? input.items.length : order.items.length,
          },
          ...prev,
        ])

        setSession((prev) =>
          prev
            ? {
              ...prev,
              totalVentas: prev.totalVentas + montoPagado,
              cantidadTransacciones: prev.cantidadTransacciones + 1,
            }
            : null,
        )

        setLastPayment(payment)
        if (!isParcial) {
          setSelectedOrderId(null)
        }

        // Refrescar datos en background
        void refreshSessionData(session.id)
        return payment
      } catch (err: unknown) {
        const msg = parseBackendError(err)
        console.error("[useCashRegister] Error en processPayment:", err)
        setError(msg)
        toast.error(`Error al procesar el pago: ${msg}`)
        return null
      } finally {
        setIsProcessingPayment(false)
      }
    },
    [enableMock, getHeaders, mapPayment, orders, session?.id, token, refreshSessionData, resolvedUserId, fetchPendingOrders],
  )

  // ============================================
  // SELECTORES
  // ============================================

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) || null

  const stats = {
    totalVentas: session?.totalVentas || 0,
    cantidadPedidos: orders.length,
    cantidadTransacciones: transactions.length,
    promedioTicket:
      transactions.length > 0
        ? transactions.reduce((acc, t) => acc + t.monto, 0) / transactions.length
        : 0,
  }

  // ============================================
  // ACCIONES DE MOVIMIENTOS
  // ============================================

  const registerCashMovement = useCallback(
    async (
      tipo: "ENTRADA" | "SALIDA",
      monto: number,
      concepto: string,
      categoria: string,
      notas?: string
    ): Promise<boolean> => {
      if (!token || !session?.id) {
        setError("No hay sesión activa")
        return false
      }

      if (session.modo === "RESERVADO" && session.usuarioId !== resolvedUserId) {
        const msg = `Caja reservada: solo ${session.usuarioNombre} puede registrar movimientos`
        setError(msg)
        toast.error(msg)
        return false
      }

      setIsLoading(true)
      try {
        // MOCK implementation
        if (enableMock) {
          await new Promise((resolve) => setTimeout(resolve, 600))
          const movement: CashMovement = {
            id: `mov-${Date.now()}`,
            cajaSesionId: session.id,
            tipo,
            categoria: categoria as CashMovement["categoria"],
            concepto,
            monto,
            realizadoPorId: resolvedUserId,
            realizadoPorNombre: currentUser?.name ?? "Usuario",
            createdAt: new Date().toISOString(),
          }
          setMovements((prev) => [movement, ...prev])
          toast.success(`Movimiento registrado: ${tipo} de S/ ${monto}`)
          return true
        }

        // Backend: POST /api/v1/caja/{cajaId}/movimiento
        // Body: { "tipo": "ENTRADA|SALIDA", "concepto": "...", "monto": 100.00, "categoria": "...", "notas": "..." }
        const response = await fetch(`${API_URL}/caja/${session.id}/movimiento`, {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify({
            tipo,
            monto,
            concepto,
            categoria,
            notas
          }),
        })

        if (!response.ok) {
          const errorText = await response.text()
          throw new Error(errorText || "Error al registrar movimiento")
        }

        toast.success("Movimiento registrado correctamente")
        void refreshSessionData(session.id)
        return true
      } catch (err: unknown) {
        const msg = parseBackendError(err)
        setError(msg)
        toast.error(`Error: ${msg}`)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    [enableMock, token, session, getHeaders, resolvedUserId, currentUser?.name, refreshSessionData]
  )

  const cancelOrder = useCallback(
    async (orderId: string, reason: string): Promise<boolean> => {
      if (!token || !session?.id) {
        setError("No hay sesión activa")
        return false
      }

      try {
        const response = await fetch(`${API_URL}/pedidos/${orderId}/anular`, {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify({ motivo: reason }),
        })

        if (!response.ok) {
          let errorMsg = `Error ${response.status}`
          try {
            const errorData: BackendError = await response.json()
            errorMsg = parseBackendError(errorData)
          } catch {
            errorMsg = await response.text()
          }
          throw new Error(errorMsg)
        }

        setOrders((prev) => prev.filter((order) => order.id !== orderId))
        if (selectedOrderId === orderId) setSelectedOrderId(null)
        toast.success("Pedido anulado correctamente")
        void refreshSessionData(session.id)
        return true
      } catch (err: unknown) {
        const msg = parseBackendError(err)
        toast.error(`No se pudo anular: ${msg}`)
        return false
      }
    },
    [getHeaders, refreshSessionData, selectedOrderId, session?.id, token],
  )

  const editOrder = useCallback(
    async (orderId: string, payload: EditOrderPayload): Promise<boolean> => {
      if (!token || !session?.id) {
        setError("No hay sesión activa")
        return false
      }

      const cleanPayload = {
        clienteNombre: payload.clienteNombre?.trim() || null,
        clienteTelefono: payload.clienteTelefono?.trim() || null,
        clienteDireccion: payload.clienteDireccion?.trim() || null,
        notas: payload.notas?.trim() || null,
      }

      try {
        const response = await fetch(`${API_URL}/pedidos/${orderId}/editar`, {
          method: "PATCH",
          headers: getHeaders(),
          body: JSON.stringify(cleanPayload),
        })

        if (!response.ok) {
          let errorMsg = `Error ${response.status}`
          try {
            const errorData: BackendError = await response.json()
            errorMsg = parseBackendError(errorData)
          } catch {
            errorMsg = await response.text()
          }
          throw new Error(errorMsg)
        }

        const updated = await response.json()
        const mapped = mapOrder(updated)
        setOrders((prev) => prev.map((order) => (order.id === orderId ? mapped : order)))
        toast.success("Pedido actualizado correctamente")
        return true
      } catch (err: unknown) {
        const msg = parseBackendError(err)
        toast.error(`No se pudo editar: ${msg}`)
        return false
      }
    },
    [getHeaders, mapOrder, session?.id, token],
  )

  const printSaleTicket = useCallback(
    async (pedidoId: string, pedidoCodigo?: string): Promise<boolean> => {
      if (!token) {
        toast.error("No hay sesión activa")
        return false
      }

      try {
        const response = await fetch(`${API_URL}/comprobantes/pedido/${pedidoId}/pdf`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (!response.ok) {
          let msg = `Error ${response.status}`
          try {
            const errorData = await response.json()
            msg = parseBackendError(errorData)
          } catch {
            msg = await response.text()
          }
          throw new Error(msg)
        }

        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const safeCode = (pedidoCodigo || pedidoId).replace(/[^a-zA-Z0-9-_]/g, "-")
        const fileName = `ticket-venta-${safeCode}.pdf`

        const printWindow = window.open(url, "_blank")
        if (printWindow) {
          printWindow.onload = () => {
            printWindow.print()
          }
        } else {
          const link = document.createElement("a")
          link.href = url
          link.download = fileName
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          toast("No se pudo abrir la ventana de impresión. Se descargó el ticket.")
        }

        setTimeout(() => window.URL.revokeObjectURL(url), 60000)
        toast.success("Ticket listo para imprimir")
        return true
      } catch (err: unknown) {
        const msg = parseBackendError(err)
        toast.error(`No se pudo imprimir ticket: ${msg}`)
        return false
      }
    },
    [token],
  )

  const printOperationTicket = useCallback(
    async (operacionPagoId: string): Promise<boolean> => {
      if (!token) {
        toast.error("No hay sesión activa")
        return false
      }

      try {
        const response = await fetch(`${API_URL}/comprobantes/operacion/${operacionPagoId}/pdf`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (!response.ok) {
          let msg = `Error ${response.status}`
          try {
            const errorData = await response.json()
            msg = parseBackendError(errorData)
          } catch {
            msg = await response.text()
          }
          throw new Error(msg)
        }

        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const safeId = operacionPagoId.replace(/[^a-zA-Z0-9-_]/g, "-")
        const fileName = `comprobante-operacion-${safeId}.pdf`

        const printWindow = window.open(url, "_blank")
        if (printWindow) {
          printWindow.onload = () => {
            printWindow.print()
          }
        } else {
          const link = document.createElement("a")
          link.href = url
          link.download = fileName
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          toast("No se pudo abrir la ventana de impresión. Se descargó el comprobante.")
        }

        setTimeout(() => window.URL.revokeObjectURL(url), 60000)
        toast.success("Comprobante de pago listo para imprimir")
        return true
      } catch (err: unknown) {
        const msg = parseBackendError(err)
        toast.error(`No se pudo imprimir comprobante: ${msg}`)
        return false
      }
    },
    [token],
  )


  const cerrarCuenta = useCallback(
    async (pedidoId: string): Promise<boolean> => {
      if (!token) {
        setError("No hay token de autenticación")
        return false
      }

      try {
        const response = await fetch(`${API_URL}/pedidos/${pedidoId}/cerrar-cuenta`, {
          method: "POST",
          headers: getHeaders(),
        })

        if (!response.ok) {
          let errorMsg = `Error ${response.status}`
          try {
            const errorData: BackendError = await response.json()
            errorMsg = parseBackendError(errorData)
          } catch {
            errorMsg = await response.text()
          }
          throw new Error(errorMsg)
        }

        toast.success("Cuenta cerrada correctamente")
        
        // Remover el pedido de la lista de pendientes
        setOrders((prev) => prev.filter((o) => o.id !== pedidoId))
        
        // Refrescar datos de la sesión
        void refreshSessionData(session?.id ?? "")
        
        return true
      } catch (err: unknown) {
        const msg = parseBackendError(err)
        toast.error(`Error al cerrar la cuenta: ${msg}`)
        return false
      }
    },
    [getHeaders, refreshSessionData, session?.id, token],
  )


  return {
    // Estado
    session,
    orders,
    transactions,
    groupedPayments,
    movements,
    cancelledOrdersCurrentShift,
    cancelledItemsCurrentShift,
    salesByHour,
    paymentSummary,
    selectedOrderId,
    selectedOrder,
    isLoading,
    isAuditLoading,
    isProcessingPayment,
    error,
    lastPayment,
    stats,

    // Validación una caja por día
    canOpenToday,
    cannotOpenReason,
    todaySession,

    // Acciones
    openCash,
    closeCash,
    processPayment,
    cancelOrder,
    editOrder,
    printSaleTicket,
    printOperationTicket,
    registerCashMovement,
    cerrarCuenta,
    setSelectedOrderId,
    clearError: () => setError(null),
  }
}
