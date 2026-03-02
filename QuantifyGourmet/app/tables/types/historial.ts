/**
 * Tipos para el historial completo de pedidos (timeline)
 */

export type TipoPedidoHistorial = "MESA" | "LLEVAR" | "DELIVERY";

export type EstadoPedidoHistorial =
  | "PENDIENTE"
  | "EN_PREPARACION"
  | "ENTREGADO"
  | "PAGO_ADELANTADO"
  | "PAGADO"
  | "ANULADO";

export type EstadoCocinaResumen =
  | "PENDIENTE"
  | "EN_PROCESO"
  | "LISTO"
  | "ENTREGADO_TODO"
  | "ANULADO";

export interface PedidoHistorialItem {
  id: string;
  productoId: string | null;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  estadoCocina: string;
  anulado: boolean;
  notas: string | null;
}

export interface PedidoHistorialCompleto {
  id: string;
  codigo: string;
  tipo: TipoPedidoHistorial;
  estado: EstadoPedidoHistorial;

  // Cliente
  clienteNombre: string | null;
  clienteTelefono: string | null;
  clienteDireccion: string | null;

  // Mesa (solo para MESA)
  mesaId: string | null;
  mesaNumero: string | null;

  // Financiero
  subtotal: number;
  descuento: number;
  total: number;
  metodoPago: string | null;

  // Temporal
  horaCreacion: string;
  horaEntrega: string | null;
  tiempoPreparacionMinutos: number | null;

  // Mozo
  mozoId: string;
  mozoNombre: string;
  mozoIniciales: string;

  // Items
  items: PedidoHistorialItem[];
  totalItems: number;
  itemsEntregados: number;

  // Notas
  notas: string | null;
  motivoAnulacion: string | null;

  // Estado cocina
  estadoCocina: EstadoCocinaResumen;
}

export interface PedidoHistorialResumen {
  totalVendido: number;
  totalPedidos: number;
  pedidosPagados: number;
  pedidosAnulados: number;
  pedidosActivos: number;
  ticketPromedio: number;
  porTipo: Record<string, number>;
  cantidadPorTipo: Record<string, number>;
}

export interface PedidoHistorialDiarioResponse {
  pedidos: PedidoHistorialCompleto[];
  resumen: PedidoHistorialResumen;
}

// Filtros para el hook
export interface FiltrosHistorial {
  tipos: TipoPedidoHistorial[];
  estados: EstadoPedidoHistorial[];
  busqueda: string;
}

// Estado del hook
export interface UseHistorialState {
  pedidos: PedidoHistorialCompleto[];
  pedidosFiltrados: PedidoHistorialCompleto[];
  resumen: PedidoHistorialResumen | null;
  loading: boolean;
  error: string | null;
  filtros: FiltrosHistorial;
}

// Acciones del hook
export interface UseHistorialActions {
  refetch: () => Promise<void>;
  setFiltroTipos: (tipos: TipoPedidoHistorial[]) => void;
  setFiltroEstados: (estados: EstadoPedidoHistorial[]) => void;
  setBusqueda: (busqueda: string) => void;
  toggleTipo: (tipo: TipoPedidoHistorial) => void;
  toggleEstado: (estado: EstadoPedidoHistorial) => void;
  limpiarFiltros: () => void;
}

export type UseHistorialReturn = UseHistorialState & UseHistorialActions;

// Props para componentes
export interface TimelinePedidoCardProps {
  pedido: PedidoHistorialCompleto;
  isLast?: boolean;
  onClick?: () => void;
}

export interface HistorialTimelineModalProps {
  isOpen: boolean;
  onClose: () => void;
  sedeId: string | null;
}

export interface FiltrosHistorialProps {
  filtros: FiltrosHistorial;
  onToggleTipo: (tipo: TipoPedidoHistorial) => void;
  onToggleEstado: (estado: EstadoPedidoHistorial) => void;
  onLimpiar: () => void;
  resumen: PedidoHistorialResumen | null;
}

export interface ResumenHistorialHeaderProps {
  resumen: PedidoHistorialResumen;
}

// Helpers para colores y labels
export const ESTADO_CONFIG: Record<
  EstadoPedidoHistorial,
  { label: string; color: string; bgColor: string; borderColor: string }
> = {
  PENDIENTE: {
    label: "Pendiente",
    color: "text-rose-700",
    bgColor: "bg-rose-100",
    borderColor: "border-rose-200",
  },
  EN_PREPARACION: {
    label: "En Preparación",
    color: "text-orange-700",
    bgColor: "bg-orange-100",
    borderColor: "border-orange-200",
  },
  ENTREGADO: {
    label: "Entregado",
    color: "text-amber-700",
    bgColor: "bg-amber-100",
    borderColor: "border-amber-200",
  },
  PAGO_ADELANTADO: {
    label: "Pago Adelantado",
    color: "text-blue-700",
    bgColor: "bg-blue-100",
    borderColor: "border-blue-200",
  },
  PAGADO: {
    label: "Pagado",
    color: "text-emerald-700",
    bgColor: "bg-emerald-100",
    borderColor: "border-emerald-200",
  },
  ANULADO: {
    label: "Anulado",
    color: "text-gray-600",
    bgColor: "bg-gray-100",
    borderColor: "border-gray-200",
  },
};

export const TIPO_CONFIG: Record<
  TipoPedidoHistorial,
  { label: string; icon: string; color: string }
> = {
  MESA: {
    label: "Mesa",
    icon: "Armchair",
    color: "text-blue-600",
  },
  LLEVAR: {
    label: "Para Llevar",
    icon: "Package",
    color: "text-amber-600",
  },
  DELIVERY: {
    label: "Delivery",
    icon: "Bike",
    color: "text-violet-600",
  },
};