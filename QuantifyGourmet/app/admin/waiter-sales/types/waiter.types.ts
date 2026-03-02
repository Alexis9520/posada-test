// ============================================
// TIPOS - Módulo Kardex de Mozo
// Backend Ready
// ============================================

export type PedidoTipo = "MESA" | "LLEVAR" | "DELIVERY"
export type PedidoEstado = "PENDIENTE" | "ENTREGADO" | "PAGADO" | "ANULADO"
export type SemaforoEstado = "VERDE" | "AMARILLO" | "ROJO"
export type MetodoPago =
  | "EFECTIVO"
  | "YAPE"
  | "PLIN"
  | "PAGO_CONTRA_ENTREGA"
  | "TARJETA_CREDITO"
  | "TARJETA_DEBITO"
  | "TRANSFERENCIA"
  | "SIN_PAGO"

// Kardex de un mozo en un día específico
export interface WaiterKardex {
  mozoId: string
  mozoNombre: string
  mozoRol?: "MOZO" | "ADMIN_SEDE" | "ADMIN_SISTEMA" | string
  mozoAvatar?: string
  sedeId: string
  sedeNombre: string
  fechaInicio: string
  fechaFin: string

  // Horario (calculado de primer y último pedido)
  horaInicio?: string
  horaFin?: string
  duracionMinutos: number

  // KPIs
  totalVentas: number
  cantidadPedidos: number
  ticketPromedio: number
  cantidadItems: number
  mesasAtendidas: number

  // Desglose
  pedidosPorTipo: Record<PedidoTipo, number>
  ventasPorHora: VentaPorHora[]
  mixPagos: PagoMix[]
  topProductos: TopProducto[]
  alertas: AlertasKardex

  // Listado completo
  pedidos: PedidoKardex[]
}

export interface VentaPorHora {
  hora: number // 0-23
  horaLabel: string // "10am"
  ventas: number
  pedidos: number
}

export interface PagoMix {
  metodo: MetodoPago | string
  cantidadPedidos: number
  total: number
  porcentaje: number
}

export interface TopProducto {
  productoNombre: string
  cantidad: number
  total: number
}

export interface AlertasKardex {
  caidaVentasVs7dPorcentaje: number
  caidaTicketVs7dPorcentaje: number
  inactividadMinutos: number
  semaforoVentas: SemaforoEstado
  semaforoTicket: SemaforoEstado
  semaforoRitmo: SemaforoEstado
  mensajes: string[]
}

export interface PedidoKardex {
  id: string
  codigo: string
  tipo: PedidoTipo
  estado: PedidoEstado

  // Tiempos
  horaCreacion: string
  horaCierre?: string
  duracionMinutos?: number // Si tiene cierre

  // Cliente/Ubicación
  mesaId?: string
  mesaNumero?: string
  clienteNombre?: string

  // Montos
  subtotal: number
  descuento: number
  total: number

  // Pago
  metodoPago: MetodoPago

  // Items
  items: ItemKardex[]
  itemsAnulados?: ItemAnulado[]

  // Notas
  notas?: string
}

export interface ItemKardex {
  id: string
  productoId: string
  productoNombre: string
  cantidad: number
  precioUnitario: number
  subtotal: number
  notas?: string
}

export interface ItemAnulado {
  itemId: string
  productoNombre: string
  cantidad: number
  monto: number
  motivo?: string
  anuladoEn: string
}

// Filtros para búsqueda
export interface WaiterKardexFilters {
  fechaInicio: string // ISO date
  fechaFin: string // ISO date
  sedeId?: string
  mozoId?: string
}

// Resumen para ranking (vista de equipo)
export interface WaiterRankingItem {
  mozoId: string
  mozoNombre: string
  mozoAvatar?: string
  posicion: number

  totalVentas: number
  cantidadPedidos: number
  ticketPromedio: number
  cantidadItems: number

  // Para UI
  tendencia: "up" | "down" | "same" // vs día anterior
  cambioPorcentaje: number
}

// Comparativa
export interface WaiterComparison {
  mozoId: string
  mozoNombre: string
  hoy: {
    ventas: number
    pedidos: number
  }
  ayer: {
    ventas: number
    pedidos: number
  }
  promedioSemana: {
    ventas: number
    pedidos: number
  }
}

// Estado del hook
export interface UseWaiterKardexState {
  kardexList: WaiterKardex[]
  selectedWaiter: WaiterKardex | null
  isLoading: boolean
  error: string | null
  filters: WaiterKardexFilters
}
