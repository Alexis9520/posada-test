/**
 * Layouts predefinidos para el floor plan
 * Mesas cuadradas uniformes con 4 sillas (2 arriba, 2 abajo)
 */

import { Position, Size } from "@/app/tables/types/floorplan";

// Elementos decorativos del restaurante (no interactivos)
export interface DecorativeElement {
  id: string;
  type: "kitchen" | "plant" | "bathroom" | "wall" | "door";
  position: Position;
  size: Size;
  label: string;
  color: string;
  borderColor: string;
  rotation?: number;
}

// Posición de una mesa en el layout
export interface TableLayoutPosition {
  index: number;
  x: number;
  y: number;
  column: number;
  row: number;
}

// CONFIGURACIÓN DE MESAS CUADRADAS UNIFORMES
const TABLE_SIZE = 80; // Tamaño de mesa cuadrada (80x80px)

// Configuración del layout
export const RESTAURANT_LAYOUT = {
  // Canvas optimizado para 3 columnas de 7 mesas
  canvasWidth: 800,
  canvasHeight: 1200,
  
  // Configuración de mesas cuadradas uniformes
  tableConfig: {
    width: TABLE_SIZE,
    height: TABLE_SIZE,
    shape: "square" as const,
    capacity: 4,
  },
  
  // Puntos de inicio de columnas
  columns: {
    left: 80,      // Columna 1
    center: 280,   // Columna 2 (80 + 200)
    right: 480,    // Columna 3 (280 + 200)
  },
  
  startY: 60, // Y inicial
  
  // Elementos decorativos
  decorativeElements: [],
  
  // POSICIONES DE MESAS (DISTRIBUCIÓN HORIZONTAL PRIMERO PARA QUE SE VEAN LAS 3 COLUMNAS)
  tablePositions: [
    // Fila 1
    { index: 0, column: 0, row: 0, x: 80, y: 60 },      // P-01
    { index: 1, column: 1, row: 0, x: 280, y: 60 },     // P-02
    { index: 2, column: 2, row: 0, x: 480, y: 60 },     // P-03
    
    // Fila 2
    { index: 3, column: 0, row: 1, x: 80, y: 190 },     // P-04
    { index: 4, column: 1, row: 1, x: 280, y: 190 },    // P-05
    { index: 5, column: 2, row: 1, x: 480, y: 190 },    // P-06
    
    // Fila 3
    { index: 6, column: 0, row: 2, x: 80, y: 320 },     // P-07
    { index: 7, column: 1, row: 2, x: 280, y: 320 },    // P-08
    { index: 8, column: 2, row: 2, x: 480, y: 320 },    // P-09
    
    // Fila 4
    { index: 9, column: 0, row: 3, x: 80, y: 450 },     // P-10
    { index: 10, column: 1, row: 3, x: 280, y: 450 },   // P-11
    { index: 11, column: 2, row: 3, x: 480, y: 450 },   // P-12
    
    // Fila 5
    { index: 12, column: 0, row: 4, x: 80, y: 580 },    // P-13
    { index: 13, column: 1, row: 4, x: 280, y: 580 },   // P-14
    { index: 14, column: 2, row: 4, x: 480, y: 580 },   // P-15
    
    // Fila 6
    { index: 15, column: 0, row: 5, x: 80, y: 710 },    // P-16
    { index: 16, column: 1, row: 5, x: 280, y: 710 },   // P-17
    { index: 17, column: 2, row: 5, x: 480, y: 710 },   // P-18
    
    // Fila 7
    { index: 18, column: 0, row: 6, x: 80, y: 840 },    // P-19
    { index: 19, column: 1, row: 6, x: 280, y: 840 },   // P-20
    { index: 20, column: 2, row: 6, x: 480, y: 840 },   // P-21
  ] as TableLayoutPosition[],
};

/**
 * Genera posiciones para mesas según el layout del restaurante
 * @param tableCount - Número de mesas existentes
 * @returns Array de posiciones {x, y} para cada mesa
 */
export function generateRestaurantLayout(tableCount: number): Position[] {
  const positions: Position[] = [];
  const { tablePositions } = RESTAURANT_LAYOUT;
  
  for (let i = 0; i < tableCount; i++) {
    if (i < tablePositions.length) {
      // Usar posición predefinida
      positions.push({
        x: tablePositions[i].x,
        y: tablePositions[i].y,
      });
    } else {
      // Mesas extras: continuar con 2 columnas debajo
      const extraIndex = i - tablePositions.length;
      const row = Math.floor(extraIndex / 2);
      const col = extraIndex % 2;
      positions.push({
        x: col === 0 ? 60 : 190,
        y: 980 + (row * 140),
      });
    }
  }
  
  return positions;
}

/**
 * Asigna posiciones de layout a mesas existentes
 * @param tableIds - Array de IDs de mesas
 * @returns Mapa de id -> posición
 */
export function assignLayoutPositions(tableIds: string[]): Map<string, Position> {
  const positions = generateRestaurantLayout(tableIds.length);
  const positionMap = new Map<string, Position>();
  
  tableIds.forEach((id, index) => {
    if (index < positions.length) {
      positionMap.set(id, positions[index]);
    }
  });
  
  return positionMap;
}

/**
 * Obtiene la información de una posición específica del layout
 * @param index - Índice de la mesa (0-based)
 * @returns Información de la posición o null si no existe
 */
export function getLayoutPositionInfo(index: number): TableLayoutPosition | null {
  return RESTAURANT_LAYOUT.tablePositions[index] || null;
}

/**
 * Verifica si una posición está ocupada por un elemento decorativo
 * Útil para evitar colocar mesas sobre el baño u otros elementos
 */
export function isPositionBlocked(position: Position, size: Size): boolean {
  const { decorativeElements } = RESTAURANT_LAYOUT;
  
  for (const decor of decorativeElements) {
    // Verificar colisión AABB (Axis-Aligned Bounding Box)
    const decorLeft = decor.position.x;
    const decorRight = decor.position.x + decor.size.width;
    const decorTop = decor.position.y;
    const decorBottom = decor.position.y + decor.size.height;
    
    const tableLeft = position.x;
    const tableRight = position.x + size.width;
    const tableTop = position.y;
    const tableBottom = position.y + size.height;
    
    // Hay colisión si se solapan
    const collision = (
      tableLeft < decorRight &&
      tableRight > decorLeft &&
      tableTop < decorBottom &&
      tableBottom > decorTop
    );
    
    if (collision) return true;
  }
  
  return false;
}

/**
 * Configuración de mesa cuadrada estándar
 */
export function getSquareTableConfig() {
  return {
    width: TABLE_SIZE,
    height: TABLE_SIZE,
    shape: "square" as const,
    capacity: 4,
  };
}
