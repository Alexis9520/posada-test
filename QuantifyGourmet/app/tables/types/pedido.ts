export interface CreatePedidoItemRequest {
  productoId: string;
  tipo: "MESA" | "LLEVAR" | "DELIVERY";
  cantidad: number;
  notas?: string | null;
  extras?: PedidoItemExtraRequest[];
}

export interface PedidoItemExtraRequest {
  productoId: string;
  cantidad: number;
}

export interface CreatePedidoItemImprovisadoRequest {
  descripcion: string;
  precio: number;
  tipo: "MESA" | "LLEVAR" | "DELIVERY";
  cantidad: number;
  sedeCocinaId: string;
  notas?: string | null;
}

export interface CreatePedidoRequest {
  tipo: "MESA" | "LLEVAR" | "DELIVERY";
  sedeOrigenId: string;
  mesaId?: string | null;
  mozoId?: string;
  clienteNombre?: string | null;
  clienteTelefono?: string | null;
  clienteDireccion?: string | null;
  items: CreatePedidoItemRequest[];
  itemsImprovisados?: CreatePedidoItemImprovisadoRequest[];
  notas?: string | null;
}

export interface AddPedidoItemsRequest {
  items: CreatePedidoItemRequest[];
  itemsImprovisados?: CreatePedidoItemImprovisadoRequest[];
  notasAdenda?: string | null;
}

export interface AnularPedidoItemRequest {
  itemId: string;
  cantidad: number;
  motivo: string;
}

export interface MenuOperativoItem {
  id: string;
  productoId: string;
  productoNombre: string;
  precioBase?: number | null;
  precioEspecial?: number | null;
  precioFinal?: number | null;
  disponible: boolean;
  seccion?: string | null;
  ordenVisual: number;
  imagenUrl?: string | null;
}

export interface MenuOperativo {
  id: string;
  sedeId: string;
  nombre?: string | null;
  estado: string;
  items: MenuOperativoItem[];
}

export interface MenuOperativoSede {
  sedeId: string;
  sedeNombre: string;
  estadoMenuDia: "ACTIVO" | "SOLO_BORRADOR" | "SIN_MENU";
  menuActivo?: MenuOperativo | null;
  tieneBorrador: boolean;
  tipo?: "POLLERIA" | "RESTAURANTE" | "BAR"; // Tipo de sede para identificar en menú unificado
}

export interface MenusOperativosDiaResponse {
  fecha: string;
  sedes: MenuOperativoSede[];
}

export interface PedidoDetalleResponse {
  id: string;
  itemPadreId?: string | null;
  productoId: string | null;
  productoNombre: string;
  productoPrecio: number;
  cantidad: number;
  cantidadPagada: number;
  cantidadPendiente: number;
  subtotal: number;
  subtotalPagado: number;
  subtotalPendiente: number;
  notas?: string | null;
  tipo: string;
  estadoCocina: "PENDIENTE" | "LISTO" | "ENTREGADO";
  sedeCocinaId?: string | null;
  sedeCocinaNombre?: string | null;
  esImprovisado?: boolean;
  creadoPorNombre?: string | null;
  anulado?: boolean;
  motivoAnulacion?: string | null;
  anuladoEn?: string | null;
  anuladoPorNombre?: string | null;
}

export interface PedidoResponse {
  id: string;
  codigo: string;
  tipo: string;
  estado: "PENDIENTE" | "ENTREGADO" | "PAGADO" | "ANULADO" | "PAGO_ADELANTADO";
  sedeOrigenId: string;
  sedeOrigenNombre: string;
  mesaId?: string | null;
  mesaNumero?: string | null;
  mozoId: string;
  mozoNombre: string;
  clienteNombre?: string | null;
  clienteTelefono?: string | null;
  subtotal: number;
  descuento: number;
  total: number;
  totalPagado: number;
  totalPendiente: number;
  notas?: string | null;
  horaCreacion: string;
  items: PedidoDetalleResponse[];
}

export type MetodoPago = "EFECTIVO" | "YAPE" | "PLIN" | "PAGO_CONTRA_ENTREGA";

export interface MetodoPagoDetalleRequest {
  metodoPago: MetodoPago;
  monto: number;
  referencia?: string;
  montoRecibido?: number;
}

export interface CobroParcialItemRequest {
  pedidoDetalleId: string;
  cantidad: number;
}

export interface RegistrarPagoParcialPedidoRequest {
  propina?: number;
  metodoPago?: MetodoPago;
  montoRecibido?: number;
  referencia?: string;
  metodosPago?: MetodoPagoDetalleRequest[];
  items: CobroParcialItemRequest[];
}

export interface PagoParcialResponse {
  id: string;
  pedidoId: string;
  pedidoCodigo: string;
  operacionPagoId?: string;
  monto: number;
  propina: number;
  esPagoMixto: boolean;
}

export interface MarcarItemsEntregadosRequest {
  itemIds: string[]; // Vacío para marcar todos
}

export type PedidoOperativoTipo = "MESA" | "LLEVAR" | "DELIVERY";
export type PedidoOperativoEstado = "PENDIENTE" | "ENTREGADO" | "PAGADO" | "ANULADO" | "PAGO_ADELANTADO";

export interface PedidoOperativoResponse {
  id: string;
  codigo: string;
  tipo: PedidoOperativoTipo;
  estado: PedidoOperativoEstado;
  horaCreacion: string;
  updatedAt?: string | null;
  mesaNumero?: string | null;
  mozoNombre?: string | null;
  total: number;
  totalPendiente: number;
  itemStats: {
    totalItems: number;
    pendientesCocina: number;
    entregadosPendientesPago: number;
  };
  adenda: {
    adendaCount: number;
    lastAdendaAt?: string | null;
    hasPendingAdenda: boolean;
  };
}

export type TipoEventoPedidoOperativo = "CREADO" | "ACTUALIZADO" | "ADENDA" | "PAGADO" | "ANULADO";

export interface PedidoOperativoUpdatedEvent {
  eventName?: "pedido.operativo_updated";
  tipoEvento: TipoEventoPedidoOperativo;
  pedidoId: string;
  codigo: string;
  sedeOrigenId: string;
  tipoPedido: PedidoOperativoTipo;
  estadoPedido: PedidoOperativoEstado;
  mesaNumero?: string | null;
  requiresRefresh: boolean;
  timestamp: string;
}

export type TipoActividadOperativa = "PEDIDO_INICIAL" | "ADENDA";

export interface PedidoOperativoActividadItemResponse {
  itemId: string;
  itemPadreId?: string | null;
  productoNombre: string;
  cantidad: number;
  notas?: string | null;
  tipo: "MESA" | "LLEVAR" | "DELIVERY";
  estadoCocina: "PENDIENTE" | "LISTO" | "ENTREGADO";
  esExtra: boolean;
  esImprovisado: boolean;
}

export interface PedidoOperativoActividadResponse {
  activityId: string;
  pedidoId: string;
  codigoPedido: string;
  tipoPedido: PedidoOperativoTipo;
  tipoActividad: TipoActividadOperativa;
  mesaNumero?: string | null;
  timestampActividad: string;
  estadoPedido: PedidoOperativoEstado;
  items: PedidoOperativoActividadItemResponse[];
  itemStats: {
    totalItems: number;
    pendientesCocina: number;
    entregadosPendientesPago: number;
    totalExtras: number;
  };
  totalActividad: number;
  pendienteOperativa: boolean;
  urgente: boolean;
}
