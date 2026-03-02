/**
 * Tipos del Floor Plan - Alineados con Backend API Mesas
 * Base URL: /api/v1/mesas
 */

// Estados que maneja el backend
export type MesaEstadoBackend = "LIBRE" | "OCUPADA" | "RESERVADA" | "INACTIVA";

// Formas que maneja el backend
export type MesaFormaBackend = "CUADRADA" | "REDONDA" | "RECTANGULAR";

// Estados del frontend (incluye estados legacy para compatibilidad visual)
export type TableStatus = "available" | "occupied" | "reserved" | "inactive" | "paying" | "cleaning" | "advance_paid";

// Formas del frontend (mapeadas desde backend)
export type TableShape = "round" | "square" | "rectangle" | "bar";

// Tipo de objeto - Solo mesas persisten en backend
export type ObjectType = "table" | "chair";

export interface Position {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

/**
 * Interface Mesa completa - Basada en MesaBackend de la API
 */
export interface Mesa {
  // Campos administrativos (de la API)
  id: string;
  sedeId: string;
  sedeNombre: string;
  numero: string;        // Identificador visual único por sede (ej: "M1")
  capacidad: number;     // Cantidad de comensales
  ubicacion: string | null; // Agrupador lógico (ej: "Salón 1", "Terraza")
  estado: MesaEstadoBackend;
  pedidoActualId: string | null;
  pedidoActualCodigo: string | null;
  qrCode: string | null;
  createdAt: string;
  
  // Campos de Layout Visual (Canvas)
  posX: number;
  posY: number;
  width: number;
  height: number;
  rotation: number;
  forma: MesaFormaBackend;
}

/**
 * Objeto del Floor Plan - Representación visual de una mesa
 */
export interface FloorPlanObject {
  id: string;
  type: ObjectType;
  position: Position;
  size: Size;
  rotation?: number;
  // Para mesas
  shape?: TableShape;
  capacity?: number;
  status?: TableStatus;
  label?: string;        // Número de mesa (ej: "M1")
  ubicacion?: string | null;
  // Para sillas (referencia a mesa padre)
  parentId?: string;
  // Datos del pedido actual
  pedidoActualId?: string | null;
  pedidoActualCodigo?: string | null;
}

/**
 * Datos completos del floor plan
 */
export interface FloorPlanData {
  objects: FloorPlanObject[];
  name: string;
  width: number;
  height: number;
  gridSize: number;
  showGrid: boolean;
}

/**
 * Resumen de mesas por sede - Respuesta de /sede/{sedeId}/resumen
 */
export interface ResumenMesas {
  total: number;
  libres: number;
  ocupadas: number;
  reservadas: number;
  inactivas: number;
}

// Presets de mesas según forma
export const TABLE_PRESETS: Record<TableShape, { width: number; height: number; label: string; defaultCapacity: number }> = {
  round: { width: 80, height: 80, label: "Mesa Redonda", defaultCapacity: 4 },
  square: { width: 80, height: 80, label: "Mesa Cuadrada", defaultCapacity: 4 },
  rectangle: { width: 120, height: 80, label: "Mesa Rectangular", defaultCapacity: 6 },
  bar: { width: 60, height: 40, label: "Banqueta", defaultCapacity: 2 },
};

// Mapeo de estados backend -> frontend
export const mapEstadoToFrontend = (estado: MesaEstadoBackend): TableStatus => {
  switch (estado) {
    case "LIBRE": return "available";
    case "OCUPADA": return "occupied";
    case "RESERVADA": return "reserved";
    case "INACTIVA": return "inactive";
    default: return "available";
  }
};

// Mapeo de estados frontend -> backend
export const mapEstadoToBackend = (estado: TableStatus): MesaEstadoBackend => {
  switch (estado) {
    case "available": return "LIBRE";
    case "occupied": return "OCUPADA";
    case "paying": return "OCUPADA";
    case "advance_paid": return "OCUPADA";
    case "reserved": return "RESERVADA";
    case "inactive": return "INACTIVA";
    case "cleaning": return "INACTIVA";
    default: return "LIBRE";
  }
};

// Mapeo de formas backend -> frontend
export const mapFormaToFrontend = (forma: MesaFormaBackend): TableShape => {
  switch (forma) {
    case "REDONDA": return "round";
    case "CUADRADA": return "square";
    case "RECTANGULAR": return "rectangle";
    default: return "square";
  }
};

// Mapeo de formas frontend -> backend
export const mapFormaToBackend = (shape: TableShape): MesaFormaBackend => {
  switch (shape) {
    case "round": return "REDONDA";
    case "square": return "CUADRADA";
    case "rectangle":
    case "bar": return "RECTANGULAR";
    default: return "CUADRADA";
  }
};

// Colores de estados usando CSS variables
export const STATUS_COLORS: Record<TableStatus, { bg: string; border: string; text: string; gradient: string; dot: string }> = {
  available: { 
    bg: "bg-emerald-500/10", 
    border: "border-emerald-500/30", 
    text: "text-emerald-600",
    gradient: "from-emerald-500/20 to-emerald-500/5",
    dot: "bg-emerald-500",
  },
  occupied: { 
    bg: "bg-rose-500/10", 
    border: "border-rose-500/30", 
    text: "text-rose-600",
    gradient: "from-rose-500/20 to-rose-500/5",
    dot: "bg-rose-500",
  },
  reserved: { 
    bg: "bg-amber-500/10", 
    border: "border-amber-500/30", 
    text: "text-amber-600",
    gradient: "from-amber-500/20 to-amber-500/5",
    dot: "bg-amber-500",
  },
  paying: {
    bg: "bg-blue-500/10",
    border: "border-blue-500/30",
    text: "text-blue-600",
    gradient: "from-blue-500/20 to-blue-500/5",
    dot: "bg-blue-500",
  },
  cleaning: {
    bg: "bg-slate-500/10",
    border: "border-slate-500/30",
    text: "text-slate-600",
    gradient: "from-slate-500/20 to-slate-500/5",
    dot: "bg-slate-500",
  },
  inactive: {
    bg: "bg-slate-500/10", 
    border: "border-slate-500/30", 
    text: "text-slate-600",
    gradient: "from-slate-500/20 to-slate-500/5",
    dot: "bg-slate-500",
  },
  advance_paid: { 
    bg: "bg-amber-500/10", 
    border: "border-amber-500/30", 
    text: "text-amber-600",
    gradient: "from-amber-500/20 to-amber-500/5",
    dot: "bg-amber-500",
  },
};

export const STATUS_LABELS: Record<TableStatus, string> = {
  available: "Disponible",
  occupied: "Ocupada",
  reserved: "Reservada",
  paying: "Pagando",
  cleaning: "Limpieza",
  inactive: "Inactiva",
  advance_paid: "Pago Adelantado",
};

export const STATUS_LABELS_SHORT: Record<TableStatus, string> = {
  available: "Libre",
  occupied: "Ocupada",
  reserved: "Reservada",
  paying: "Pago",
  cleaning: "Limpieza",
  inactive: "Inactiva",
  advance_paid: "Pago Ad.",
};

// Configuración por defecto del plano (Alineado con 3x7 vertical)
export const DEFAULT_FLOOR_PLAN: FloorPlanData = {
  name: "Plano de Mesas",
  width: 800,
  height: 1000,
  gridSize: 20,
  showGrid: true,
  objects: [],
};
