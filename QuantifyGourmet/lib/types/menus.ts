export type MenuEstado = "BORRADOR" | "ACTIVO" | "FINALIZADO";
export type MenuTipo = "DIARIO" | "SEMANAL" | "ESPECIAL" | "PERMANENTE";

export type MenuItemResponse = {
  id: string;
  productoId: string;
  productoNombre: string;
  precioBase: number | null;
  precioEspecial: number | null;
  precioFinal: number | null;
  disponible: boolean;
  seccion: string | null;
  ordenVisual: number;
  imagenUrl: string | null;
};

export type MenuResponse = {
  id: string;
  sedeId: string;
  nombre: string | null;
  fechaInicio: string; // YYYY-MM-DD
  fechaFin: string | null;
  horaInicio: string; // HH:mm:ss
  horaFin: string; // HH:mm:ss
  tipo: MenuTipo | string;
  estado: MenuEstado | string;
  esDefault: boolean;
  items: MenuItemResponse[];
};

export type CreateMenuRequest = {
  sedeId: string;
  plantillaId?: string | null;
  nombre: string;
  fechaInicio: string; // YYYY-MM-DD
  fechaFin?: string | null;
  horaInicio: string; // HH:mm (backend acepta LocalTime)
  horaFin: string; // HH:mm
  tipo?: MenuTipo;
  esDefault?: boolean;
};

export type AddMenuItemRequest = {
  productoId: string;
  precioEspecial?: number | null;
  motivo?: string | null;
  disponible?: boolean;
  ordenVisual?: number;
  seccion?: string | null;
};

export type CreateMenuFromPlantillaRequest = {
  sedeId: string;
  plantillaId: string;
  fechaInicio?: string | null;
  fechaFin?: string | null;
  horaInicio?: string; // HH:mm
  horaFin?: string; // HH:mm
  publicarInmediatamente?: boolean;
};

// ==================== TIPOS PARA DRAG & DROP ====================

export type MenuItemBatchDto = {
  productoId: string;
  precioEspecial?: number | null;
  disponible?: boolean;
  seccion?: string | null;
  ordenVisual?: number;
};

export type BatchAddMenuItemsRequest = {
  items: MenuItemBatchDto[];
};

export type UpdateDisponibleRequest = {
  disponible: boolean;
};

export type UpdatePrecioEspecialRequest = {
  precioEspecial?: number | null;
  motivo?: string | null;
};

export type ItemOrdenDto = {
  itemId: string;
  ordenVisual: number;
  seccion?: string | null;
};

export type ReordenarItemsRequest = {
  ordenItems: ItemOrdenDto[];
};
