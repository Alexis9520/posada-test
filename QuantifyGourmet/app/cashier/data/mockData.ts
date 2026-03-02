import type {
  Order,
  CashSession,
  Transaction,
  SalesByHour,
  PaymentMethodSummary,
  PaymentMethod,
  CashMovement,
} from "../types/cashier.types"

const generateId = () => Math.random().toString(36).substring(2, 15)

const generateCode = (prefix: string, num: number) =>
  `${prefix}-${String(num).padStart(4, "0")}`

const now = new Date()
const timeAgo = (minutes: number) =>
  new Date(now.getTime() - minutes * 60000).toISOString()

export const MOCK_SEDES = [
  { id: "sed-001", nombre: "Polleria Centro", tipo: "POLLERIA" as const },
  { id: "sed-002", nombre: "Restaurante La Posada", tipo: "RESTAURANTE" as const },
  { id: "sed-003", nombre: "Bar Miraflores", tipo: "BAR" as const },
]

export const MOCK_MOZOS = [
  { id: "moz-001", nombre: "Juan Perez", avatar: "JP" },
  { id: "moz-002", nombre: "Maria Garcia", avatar: "MG" },
  { id: "moz-003", nombre: "Carlos Rojas", avatar: "CR" },
  { id: "moz-004", nombre: "Ana Lopez", avatar: "AL" },
]

const orderItem = (
  productoId: string,
  productoNombre: string,
  cantidad: number,
  precioUnitario: number,
  notas?: string,
) => {
  const subtotal = Number((cantidad * precioUnitario).toFixed(2))
  return {
    id: generateId(),
    productoId,
    productoNombre,
    cantidad,
    precioUnitario,
    productoPrecio: precioUnitario,
    subtotal,
    notas,
    tipo: "MESA" as const,
    impresoCocina: true,
    anulado: false,
    esImprovisado: false,
  }
}

export const MOCK_ORDERS: Order[] = [
  {
    id: generateId(),
    codigo: generateCode("P", 1201),
    tipo: "MESA",
    estado: "ENTREGADO",
    sedeOrigenId: MOCK_SEDES[0].id,
    sedeId: MOCK_SEDES[0].id,
    sedeNombre: MOCK_SEDES[0].nombre,
    mesaId: "mesa-05",
    mesaNumero: "M-05",
    mozoId: MOCK_MOZOS[0].id,
    mozoNombre: MOCK_MOZOS[0].nombre,
    clienteNombre: "Familia Ramos",
    subtotal: 133.05,
    descuento: 0,
    impuestos: 11.95,
    total: 145.0,
    horaCreacion: timeAgo(48),
    horaEntrega: timeAgo(10),
    notas: "Sin cebolla en la ensalada",
    items: [
      orderItem("prod-001", "Pollo a la Brasa Entero", 1, 85),
      orderItem("prod-002", "Papa a la Huancaina", 2, 18),
      orderItem("prod-003", "Inca Kola 1.5L", 2, 12),
    ],
  },
  {
    id: generateId(),
    codigo: generateCode("P", 1202),
    tipo: "LLEVAR",
    estado: "ENTREGADO",
    sedeOrigenId: MOCK_SEDES[0].id,
    sedeId: MOCK_SEDES[0].id,
    sedeNombre: MOCK_SEDES[0].nombre,
    mozoId: MOCK_MOZOS[1].id,
    mozoNombre: MOCK_MOZOS[1].nombre,
    clienteNombre: "Luis Salas",
    subtotal: 62.39,
    descuento: 0,
    impuestos: 5.61,
    total: 68,
    horaCreacion: timeAgo(35),
    horaEntrega: timeAgo(7),
    items: [
      orderItem("prod-004", "Lomo Saltado", 1, 38),
      orderItem("prod-005", "Cerveza Cusquena", 2, 15),
    ],
  },
  {
    id: generateId(),
    codigo: generateCode("P", 1203),
    tipo: "DELIVERY",
    estado: "ENTREGADO",
    sedeOrigenId: MOCK_SEDES[1].id,
    sedeId: MOCK_SEDES[1].id,
    sedeNombre: MOCK_SEDES[1].nombre,
    mozoId: MOCK_MOZOS[2].id,
    mozoNombre: MOCK_MOZOS[2].nombre,
    clienteNombre: "Patricia Mendoza",
    clienteTelefono: "987654321",
    clienteDireccion: "Av. Marina 1234",
    subtotal: 82.57,
    descuento: 0,
    impuestos: 7.43,
    total: 90,
    horaCreacion: timeAgo(55),
    horaEntrega: timeAgo(12),
    items: [
      orderItem("prod-006", "Pollo Broaster", 2, 28),
      orderItem("prod-007", "Papa a la Huancaina", 1, 18),
      orderItem("prod-008", "Coca Cola 1.5L", 1, 12),
    ],
  },
  {
    id: generateId(),
    codigo: generateCode("P", 1204),
    tipo: "MESA",
    estado: "ENTREGADO",
    sedeOrigenId: MOCK_SEDES[1].id,
    sedeId: MOCK_SEDES[1].id,
    sedeNombre: MOCK_SEDES[1].nombre,
    mesaId: "mesa-09",
    mesaNumero: "VIP-01",
    mozoId: MOCK_MOZOS[3].id,
    mozoNombre: MOCK_MOZOS[3].nombre,
    clienteNombre: "Cliente Corporativo",
    subtotal: 330.54,
    descuento: 8.54,
    impuestos: 36,
    total: 358,
    horaCreacion: timeAgo(70),
    horaEntrega: timeAgo(15),
    items: [
      orderItem("prod-009", "Ceviche Mixto", 3, 42),
      orderItem("prod-010", "Arroz Chaufa", 2, 26),
      orderItem("prod-011", "Limonada Frozen", 4, 18),
      orderItem("prod-012", "Anticuchos", 2, 28),
    ],
  },
  {
    id: generateId(),
    codigo: generateCode("P", 1205),
    tipo: "MESA",
    estado: "ENTREGADO",
    sedeOrigenId: MOCK_SEDES[0].id,
    sedeId: MOCK_SEDES[0].id,
    sedeNombre: MOCK_SEDES[0].nombre,
    mesaId: "mesa-03",
    mesaNumero: "M-03",
    mozoId: MOCK_MOZOS[0].id,
    mozoNombre: MOCK_MOZOS[0].nombre,
    subtotal: 45.76,
    descuento: 0,
    impuestos: 4.24,
    total: 50,
    horaCreacion: timeAgo(22),
    horaEntrega: timeAgo(5),
    items: [orderItem("prod-013", "Pollo a la Brasa 1/4", 2, 25)],
  },
]

export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: generateId(),
    pedidoId: generateId(),
    pedidoCodigo: generateCode("P", 1199),
    sedeId: MOCK_SEDES[0].id,
    sedeNombre: MOCK_SEDES[0].nombre,
    sedeTipo: "POLLERIA",
    mozoId: MOCK_MOZOS[1].id,
    mozoNombre: MOCK_MOZOS[1].nombre,
    mozoAvatar: MOCK_MOZOS[1].avatar,
    tipo: "MESA",
    metodoPago: "EFECTIVO",
    estadoPago: "COMPLETADO",
    hora: timeAgo(8).substring(11, 16),
    monto: 120.5,
    items: 4,
  },
  {
    id: generateId(),
    pedidoId: generateId(),
    pedidoCodigo: generateCode("P", 1198),
    sedeId: MOCK_SEDES[1].id,
    sedeNombre: MOCK_SEDES[1].nombre,
    sedeTipo: "RESTAURANTE",
    mozoId: MOCK_MOZOS[3].id,
    mozoNombre: MOCK_MOZOS[3].nombre,
    mozoAvatar: MOCK_MOZOS[3].avatar,
    tipo: "MESA",
    metodoPago: "YAPE",
    estadoPago: "COMPLETADO",
    hora: timeAgo(15).substring(11, 16),
    monto: 345,
    items: 6,
  },
  {
    id: generateId(),
    pedidoId: generateId(),
    pedidoCodigo: generateCode("P", 1197),
    sedeId: MOCK_SEDES[0].id,
    sedeNombre: MOCK_SEDES[0].nombre,
    sedeTipo: "POLLERIA",
    mozoId: MOCK_MOZOS[2].id,
    mozoNombre: MOCK_MOZOS[2].nombre,
    mozoAvatar: MOCK_MOZOS[2].avatar,
    tipo: "DELIVERY",
    metodoPago: "PAGO_CONTRA_ENTREGA",
    estadoPago: "COMPLETADO",
    hora: timeAgo(30).substring(11, 16),
    monto: 89.9,
    items: 3,
  },
  {
    id: generateId(),
    pedidoId: generateId(),
    pedidoCodigo: generateCode("P", 1196),
    sedeId: MOCK_SEDES[2].id,
    sedeNombre: MOCK_SEDES[2].nombre,
    sedeTipo: "BAR",
    mozoId: MOCK_MOZOS[0].id,
    mozoNombre: MOCK_MOZOS[0].nombre,
    mozoAvatar: MOCK_MOZOS[0].avatar,
    tipo: "LLEVAR",
    metodoPago: "PLIN",
    estadoPago: "COMPLETADO",
    hora: timeAgo(42).substring(11, 16),
    monto: 65,
    items: 2,
  },
]

export const MOCK_SALES_BY_HOUR: SalesByHour[] = [
  { hora: "10", horaLabel: "10am", ventas: 480, pedidos: 5 },
  { hora: "11", horaLabel: "11am", ventas: 890, pedidos: 9 },
  { hora: "12", horaLabel: "12pm", ventas: 2450, pedidos: 22 },
  { hora: "13", horaLabel: "1pm", ventas: 3100, pedidos: 35 },
  { hora: "14", horaLabel: "2pm", ventas: 2800, pedidos: 28 },
  { hora: "15", horaLabel: "3pm", ventas: 1200, pedidos: 15 },
  { hora: "16", horaLabel: "4pm", ventas: 780, pedidos: 8 },
  { hora: "17", horaLabel: "5pm", ventas: 950, pedidos: 10 },
]

export const MOCK_PAYMENT_SUMMARY: PaymentMethodSummary[] = [
  {
    metodo: "EFECTIVO",
    nombre: "Efectivo",
    cantidad: 29,
    monto: 3560.5,
    porcentaje: 55,
    icon: "Banknote",
    color: "#10B981",
  },
  {
    metodo: "YAPE",
    nombre: "Yape",
    cantidad: 12,
    monto: 1120,
    porcentaje: 17,
    icon: "Smartphone",
    color: "#8B5CF6",
  },
  {
    metodo: "PLIN",
    nombre: "Plin",
    cantidad: 6,
    monto: 610,
    porcentaje: 9,
    icon: "Smartphone",
    color: "#22C55E",
  },
  {
    metodo: "PAGO_CONTRA_ENTREGA",
    nombre: "Contra Entrega",
    cantidad: 10,
    monto: 1230,
    porcentaje: 19,
    icon: "Building2",
    color: "#F59E0B",
  },
]

export const MOCK_CASH_MOVEMENTS: CashMovement[] = [
  {
    id: generateId(),
    cajaSesionId: "cash-001",
    tipo: "SALIDA",
    categoria: "GASTO_OPERATIVO",
    concepto: "Compra urgente de limones",
    monto: 20,
    realizadoPorId: "user-001",
    realizadoPorNombre: "Caja Turno Manana",
    notas: "Reposicion cocina",
    createdAt: timeAgo(90),
  },
  {
    id: generateId(),
    cajaSesionId: "cash-001",
    tipo: "ENTRADA",
    categoria: "AJUSTE",
    concepto: "Ajuste por redondeo",
    monto: 5,
    realizadoPorId: "user-001",
    realizadoPorNombre: "Caja Turno Manana",
    createdAt: timeAgo(35),
  },
]

export const MOCK_CASH_SESSION: CashSession = {
  id: "cash-001",
  sedeId: MOCK_SEDES[0].id,
  sedeNombre: MOCK_SEDES[0].nombre,
  usuarioId: "user-001",
  usuarioNombre: "Caja Turno Manana",
  montoApertura: 500,
  fechaApertura: timeAgo(720),
  estado: "ABIERTA",
  totalVentas: 8631,
  cantidadTransacciones: 57,
  createdAt: timeAgo(720),
  updatedAt: timeAgo(5),
}

export const PAYMENT_METHODS_CONFIG = [
  { id: "EFECTIVO" as PaymentMethod, name: "Efectivo", icon: "Banknote", color: "bg-emerald-500", textColor: "text-emerald-600" },
  { id: "YAPE" as PaymentMethod, name: "Yape", icon: "Smartphone", color: "bg-violet-500", textColor: "text-violet-600" },
  { id: "PLIN" as PaymentMethod, name: "Plin", icon: "Smartphone", color: "bg-green-500", textColor: "text-green-600" },
  { id: "PAGO_CONTRA_ENTREGA" as PaymentMethod, name: "Contra Entrega", icon: "Building2", color: "bg-amber-500", textColor: "text-amber-600" },
]

export const getPaymentMethodColor = (method: PaymentMethod) => {
  const config = PAYMENT_METHODS_CONFIG.find((c) => c.id === method)
  return config?.color || "bg-gray-500"
}

export const getPaymentMethodTextColor = (method: PaymentMethod) => {
  const config = PAYMENT_METHODS_CONFIG.find((c) => c.id === method)
  return config?.textColor || "text-gray-600"
}
