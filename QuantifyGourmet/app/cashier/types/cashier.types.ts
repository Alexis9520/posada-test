import type { OrderItem as StoreOrderItem } from "@/lib/store"

// ============================================
// MODELO ALINEADO A ENTITIES DEL BACKEND
// ============================================

export type SiteType = "POLLERIA" | "RESTAURANTE" | "BAR" | "DELIVERY_HUB"
export type UserRole = "ADMIN_SISTEMA" | "ADMIN_SEDE" | "CAJA" | "MOZO" | "COCINERO" | "DELIVERY_COORD"
export type OrderType = "MESA" | "LLEVAR" | "DELIVERY"
export type OrderStatus = "PENDIENTE" | "ENTREGADO" | "PAGADO" | "ANULADO" | "PAGO_ADELANTADO"
export type KitchenItemStatus = "PENDIENTE" | "LISTO" | "ENTREGADO"
export type ConsumptionType = "MESA" | "LLEVAR" | "DELIVERY"

export type PaymentMethod = "EFECTIVO" | "YAPE" | "PLIN" | "PAGO_CONTRA_ENTREGA"
export type PaymentStatus = "PENDIENTE" | "COMPLETADO" | "RECHAZADO" | "DEVUELTO"

export interface MixedPaymentMethodDetail {
  metodoPago: PaymentMethod
  monto: number
  referencia?: string
  montoRecibido?: number
}

export type ProcessPaymentInput =
  | {
    tipo: "SIMPLE" | "PAGO_ADELANTADO"
    orderId: string
    metodoPago: PaymentMethod
    montoRecibido?: number
  }
  | {
    tipo: "MIXTO" | "PAGO_ADELANTADO_MIXTO"
    orderId: string
    propina?: number
    metodosPago: MixedPaymentMethodDetail[]
  }
  | {
    tipo: "PARCIAL"
    orderId: string
    items: PartialPaymentItem[]
    propina?: number
    metodoPago?: PaymentMethod
    montoRecibido?: number
    referencia?: string
    metodosPago?: MixedPaymentMethodDetail[]
  }

export type MovementType = "ENTRADA" | "SALIDA"
export type MovementCategory = "RETIRO_PROVEEDOR" | "GASTO_OPERATIVO" | "COMPRA_URGENTE" | "DEPOSITO_BANCO" | "AJUSTE" | "OTRO"

export type CashSessionStatus = "ABIERTA" | "CERRADA" | "ARQUEADA"
export type CashMode = "LIBRE" | "RESERVADO"

export interface BaseEntity {
  id: string
  createdAt?: string
  updatedAt?: string
}

// Snapshot de pedido_detalles (alineado a entity)
export interface OrderItem extends Pick<StoreOrderItem, "id" | "productoId" | "productoNombre" | "cantidad" | "precioUnitario" | "notas"> {
  pedidoId?: string
  productoPrecio: number
  subtotal: number
  // Campos para pago parcial
  cantidadPagada?: number
  cantidadPendiente?: number
  subtotalPagado?: number
  subtotalPendiente?: number
  esImprovisado?: boolean
  creadoPorId?: string
  estadoCocina?: KitchenItemStatus
  tipo?: ConsumptionType
  sedeCocinaId?: string
  sedeCocinaNombre?: string
  horaEnvioCocina?: string
  horaListo?: string
  horaEntrega?: string
  impresoCocina?: boolean
  horaImpresion?: string
  anulado?: boolean
  anuladoPorId?: string
  anuladoEn?: string
  motivoAnulacion?: string
}

// Request para cobro parcial por items
export interface PartialPaymentItem {
  pedidoDetalleId: string
  cantidad: number
}

export type ProcessPartialPaymentInput = {
  tipo: "PARCIAL"
  orderId: string
  items: PartialPaymentItem[]
  propina?: number
  metodoPago?: PaymentMethod
  montoRecibido?: number
  referencia?: string
  metodosPago?: MixedPaymentMethodDetail[]
}

// Snapshot de pedidos (con campos denormalizados usados por UI)
export interface Order extends BaseEntity {
  codigo: string
  tipo: OrderType
  sedeOrigenId: string
  sedeId?: string
  sedeCocinaId?: string
  estado: OrderStatus
  mesaId?: string
  mesaNumero?: string
  mozoId: string
  mozoNombre: string
  sedeNombre: string
  clienteNombre?: string
  clienteTelefono?: string
  clienteDireccion?: string
  subtotal: number
  descuento: number
  impuestos?: number  // No viene del backend, calculado localmente si es necesario
  total: number
  notas?: string
  horaCreacion: string
  horaPedido?: string
  horaEnvioCocina?: string
  horaListo?: string
  horaEntrega?: string
  horaCierre?: string
  anuladoPorId?: string
  anuladoEn?: string
  motivoAnulacion?: string
  items: OrderItem[]
}

// Snapshot de caja_sesiones (+ campos derivados para UI)
export interface CashSession extends BaseEntity {
  sedeId: string
  sedeNombre: string
  usuarioId: string
  usuarioNombre: string
  montoApertura: number
  montoCierre?: number
  montoSistema?: number
  diferencia?: number
  fechaApertura: string
  fechaCierre?: string
  estado: CashSessionStatus
  modo: CashMode
  arqueoEfectivo?: Record<string, unknown>
  arqueoNotas?: string
  totalVentas: number
  totalEfectivo?: number
  totalTarjetas?: number
  totalDigitales?: number
  totalEntradas?: number
  totalSalidas?: number
  cantidadTransacciones: number
}

// Snapshot de pagos
export interface Payment extends BaseEntity {
  pedidoId: string
  operacionPagoId?: string
  cajaSesionId: string
  monto: number
  propina: number
  metodoPago?: PaymentMethod | null
  referencia?: string
  estado: PaymentStatus
  montoRecibido?: number
  vuelto?: number
  esPagoMixto?: boolean
  detalles?: MixedPaymentMethodDetail[]
  registradoPorId: string
  registradoPor?: string
  fechaPago: string
}

// Historial UI derivado de pagos + pedidos
export interface Transaction {
  id: string
  pedidoId: string
  operacionPagoId?: string
  pedidoCodigo: string
  sedeId: string
  sedeNombre: string
  sedeTipo: SiteType
  mozoId: string
  mozoNombre: string
  mozoAvatar?: string
  tipo: OrderType
  metodoPago: PaymentMethod
  estadoPago: PaymentStatus
  hora: string
  fechaPago?: string
  monto: number
  items: number
  referencia?: string
}

export interface CashierPaymentItem {
  id: string
  pedidoId: string
  pedidoCodigo: string
  monto: number
  propina: number
  metodoPago?: PaymentMethod | null
  referencia?: string
  vuelto?: number
  fechaPago: string
  operacionPagoId: string
}

export interface CashierPaymentGroup {
  pedidoId: string
  pedidoCodigo: string
  totalPagadoPedido: number
  cantidadPagos: number
  fechaPrimerPago: string
  fechaUltimoPago: string
  pagos: CashierPaymentItem[]
}

export interface CashierGroupedPaymentsResponse {
  view: "grouped"
  grupos: CashierPaymentGroup[]
}

export interface PedidoCobroResumenBase {
  id: string
  codigo: string
  estado: OrderStatus
  tipo: OrderType
  sedeOrigenId: string
  sedeOrigenNombre: string
  mesaNumero?: string
  mozoNombre: string
  horaCreacion: string
}

export interface OperacionCobroMetodo {
  pagoId: string
  metodoPago: PaymentMethod
  monto: number
  referencia?: string
  montoRecibido?: number
  vuelto?: number
}

export interface OperacionCobroItem {
  pagoDetalleItemId: string
  pedidoDetalleId: string
  productoNombre: string
  cantidad: number
  precioUnitario: number
  monto: number
  notas?: string
}

export interface OperacionCobroResumen {
  operacionPagoId: string
  fechaOperacion: string
  totalOperacion: number
  propina: number
  vuelto: number
  metodos: OperacionCobroMetodo[]
  items: OperacionCobroItem[]
}

export interface PedidoCobroResumen {
  pedido: PedidoCobroResumenBase
  total: number
  totalPagado: number
  totalPendiente: number
  operaciones: OperacionCobroResumen[]
}

export interface CancelledOrderAudit {
  pedidoId: string
  codigo: string
  tipo: OrderType
  mesaNumero?: string
  clienteNombre?: string
  mozoNombre: string
  total: number
  motivoAnulacion?: string
  anuladoEn?: string
  anuladoPorNombre?: string
  horaCreacion: string
}

export interface CancelledItemAudit {
  pedidoId: string
  codigo: string
  tipo: OrderType
  mesaNumero?: string
  mozoNombre: string
  itemId: string
  itemPadreId?: string
  productoNombre: string
  cantidadAnulada: number
  subtotalAnulado: number
  motivoAnulacion?: string
  anuladoEn?: string
  anuladoPorNombre?: string
  horaCreacionPedido: string
}

// Snapshot de movimientos_caja
export interface CashMovement extends BaseEntity {
  cajaSesionId: string
  tipo: MovementType
  categoria: MovementCategory
  concepto: string
  monto: number
  realizadoPorId: string
  realizadoPorNombre: string
  autorizadoPorId?: string
  autorizadoPorNombre?: string
  notas?: string
}

export interface SalesByHour {
  hora: string
  horaLabel: string
  ventas: number
  pedidos: number
}

export interface PaymentMethodSummary {
  metodo: PaymentMethod
  nombre: string
  cantidad: number
  monto: number
  porcentaje: number
  icon: string
  color: string
}

export interface TransactionFilters {
  fechaDesde?: string
  fechaHasta?: string
  sedeId?: string
  metodoPago?: PaymentMethod
  tipoPedido?: OrderType
  busqueda?: string
}

export interface CashRegisterState {
  session: CashSession | null
  orders: Order[]
  transactions: Transaction[]
  selectedOrderId: string | null
  isLoading: boolean
  error: string | null
}

export interface PaymentProcessorProps {
  order: Order
  onPaymentComplete: (payment: Payment) => void
  onCancel?: () => void
}

export interface TicketPreviewProps {
  order: Order
  onPrint?: () => void
}

export interface OrderListProps {
  orders: Order[]
  selectedId: string | null
  onSelect: (id: string) => void
  filter: OrderType | "ALL"
  onFilterChange: (filter: OrderType | "ALL") => void
  isLoading?: boolean
}

export interface CloseCashModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (data: CloseCashData) => void
  session: CashSession
}

export interface CloseCashData {
  montoCierre: number
  montoSistema: number
  diferencia: number
  observaciones?: string
  arqueoDetalle?: {
    denominacion: number
    cantidad: number
    subtotal: number
  }[]
}
