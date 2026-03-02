"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useMesas } from "@/hooks/useMesas";
import { 
  FloorPlanObject, 
  FloorPlanData, 
  TableStatus,
  TableShape,
  Position,
  TABLE_PRESETS,
  DEFAULT_FLOOR_PLAN,
  Mesa,
  mapEstadoToFrontend,
  mapFormaToFrontend,
  mapFormaToBackend,
} from "@/app/tables/types/floorplan";
import { generateRestaurantLayout, getSquareTableConfig } from "@/app/tables/lib/tableLayouts";
import { toast } from "react-hot-toast";

interface UseFloorPlanProps {
  sedeId: string | null;
  sedeTipo?: "POLLERIA" | "RESTAURANTE" | null;
}

// Tipo para mesas temporales (antes de guardar en backend)
type DraftMesa = Omit<Mesa, 'sedeNombre' | 'qrCode' | 'updatedAt'> & {
  sedeNombre?: string;
  qrCode?: string | null;
  updatedAt?: string;
};

// Tipo para cambios pendientes en modo edición
interface DraftChanges {
  added: DraftMesa[];        // Mesas nuevas a crear
  modified: Map<string, Partial<Mesa>>;  // Mesas existentes modificadas
  deleted: string[];    // IDs de mesas a eliminar
}

// Helper: Función de debounce
function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => {
      func(...args);
    }, wait);
  };
}

export function useFloorPlan({ sedeId, sedeTipo }: UseFloorPlanProps) {
  // Hook de mesas del backend
  const {
    mesas,
    loading,
    error,
    resumen,
    createMesa,
    updateMesa,
    updateMesaEstado,
    deleteMesa,
    reactivarMesa,
    eliminarMesaPermanente,
    fetchMesas,
  } = useMesas({ sedeId });

  // Estados locales del plano
  const [floorPlan, setFloorPlan] = useState<FloorPlanData>(DEFAULT_FLOOR_PLAN);
  const [selectedObject, setSelectedObject] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [scale, setScale] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false); // Estado de sincronización
  const [selectedShape, setSelectedShape] = useState<TableShape>("square");
  
  // Estado para cambios en modo borrador (draft)
  const [draftChanges, setDraftChanges] = useState<DraftChanges>({
    added: [],
    modified: new Map(),
    deleted: [],
  });
  
  // Estado para mostrar/ocultar sillas
  const [showChairs, setShowChairs] = useState(true);
  
  // Snapshot del estado original cuando entra en modo edición
  const [originalMesasSnapshot, setOriginalMesasSnapshot] = useState<Mesa[]>([]);

  /**
   * Genera sillas alrededor de una mesa según su capacidad
   * Para mesas cuadradas con 4 sillas: 2 arriba, 2 abajo
   */
  const generateChairsForTable = useCallback((table: FloorPlanObject): FloorPlanObject[] => {
    if (table.type !== "table" || !table.capacity) return [];

    const chairs: FloorPlanObject[] = [];
    const count = table.capacity;
    const padding = 16; // Más separación entre mesa y silla
    const centerX = table.position.x + table.size.width / 2;
    const centerY = table.position.y + table.size.height / 2;

    const isSquare = table.shape === "square";
    const isRectangle = table.shape === "rectangle";
    const isBar = table.shape === "bar";

    for (let i = 0; i < count; i++) {
      let chairX: number;
      let chairY: number;
      let rotation: number;

      if (isBar) {
        // Para barra: sillas en línea
        if (count <= 2) {
          chairX = centerX + (i === 0 ? table.size.width/2 + padding : -table.size.width/2 - padding) - 12;
          chairY = centerY - 12;
          rotation = i === 0 ? 90 : 270;
        } else {
          const spacing = table.size.width / (count + 1);
          chairX = table.position.x + spacing * (i + 1) - 12;
          chairY = table.position.y + table.size.height + padding - 12;
          rotation = 180;
        }
      } else if ((isSquare || isRectangle) && count === 4) {
        // MESAS CUADRADAS/RECTANGULARES con 4 sillas: 2 arriba, 2 abajo
        const chairSpacing = table.size.width / 3; // Espacio entre sillas
        
        if (i < 2) {
          // 2 sillas ARRIBA
          chairX = table.position.x + chairSpacing * (i + 1) - 12;
          chairY = table.position.y - padding - 12;
          rotation = 0; // Mirando hacia abajo (hacia la mesa)
        } else {
          // 2 sillas ABAJO
          const idx = i - 2;
          chairX = table.position.x + chairSpacing * (idx + 1) - 12;
          chairY = table.position.y + table.size.height + padding - 12;
          rotation = 180; // Mirando hacia arriba (hacia la mesa)
        }
      } else if (isRectangle && count >= 4) {
        // Para mesas rectangulares con más de 4 sillas
        const longSideCount = Math.ceil(count / 2) - (count % 2 === 0 ? 0 : 1);
        
        if (i < longSideCount) {
          // Lado superior
          const spacing = table.size.width / (longSideCount + 1);
          chairX = table.position.x + spacing * (i + 1) - 12;
          chairY = table.position.y - padding - 12;
          rotation = 0;
        } else if (i < longSideCount * 2) {
          // Lado inferior
          const idx = i - longSideCount;
          const spacing = table.size.width / (longSideCount + 1);
          chairX = table.position.x + spacing * (idx + 1) - 12;
          chairY = table.position.y + table.size.height + padding - 12;
          rotation = 180;
        } else {
          // Lados cortos
          const idx = i - longSideCount * 2;
          const side = idx % 2 === 0 ? -1 : 1;
          chairX = centerX + side * (table.size.width/2 + padding) - 12;
          chairY = centerY - 12;
          rotation = side === -1 ? 270 : 90;
        }
      } else {
        // Distribución circular para mesas redondas
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
        chairX = centerX + Math.cos(angle) * (table.size.width/2 + padding) - 12;
        chairY = centerY + Math.sin(angle) * (table.size.height/2 + padding) - 12;
        rotation = (angle * 180 / Math.PI) + 90;
      }

      chairs.push({
        id: `chair_${table.id}_${i}`,
        type: "chair",
        position: { x: chairX, y: chairY },
        size: { width: 24, height: 32 },
        parentId: table.id,
        rotation,
      });
    }

    return chairs;
  }, []);

  // Combinar mesas del backend con las del borrador (modo edición)
  const allMesas = useMemo((): (Mesa | DraftMesa)[] => {
    // Filtrar mesas eliminadas en el borrador
    const filteredBackendMesas = mesas.filter(m => !draftChanges.deleted.includes(m.id));
    // Combinar con mesas agregadas en el borrador
    return [...filteredBackendMesas, ...draftChanges.added];
  }, [mesas, draftChanges.deleted, draftChanges.added]);

  // Convertir mesas a objetos del floor plan + generar sillas
  const floorPlanObjects = useMemo(() => {
    const objects: FloorPlanObject[] = [];
    const seenIds = new Set<string>();
    
    allMesas.forEach((mesa) => {
      // Evitar duplicados en el renderizado
      if (seenIds.has(mesa.id)) return;
      seenIds.add(mesa.id);
      
      // Solo incluir mesas activas (no INACTIVAS) en el plano visual
      if (mesa.estado === "INACTIVA") return;

      // Aplicar modificaciones del borrador si existen
      const modifications = draftChanges.modified.get(mesa.id);
      const posX = modifications?.posX ?? mesa.posX;
      const posY = modifications?.posY ?? mesa.posY;
      const width = modifications?.width ?? mesa.width;
      const height = modifications?.height ?? mesa.height;
      const forma = modifications?.forma ?? mesa.forma;
      const capacidad = modifications?.capacidad ?? mesa.capacidad;
      
      // Crear objeto mesa
      const tableObject: FloorPlanObject = {
        id: mesa.id,
        type: "table",
        position: { x: posX, y: posY },
        size: { width, height },
        rotation: mesa.rotation,
        shape: mapFormaToFrontend(forma),
        capacity: capacidad,
        status: mapEstadoToFrontend(mesa.estado),
        label: mesa.numero,
        ubicacion: mesa.ubicacion,
        pedidoActualId: mesa.pedidoActualId,
        pedidoActualCodigo: mesa.pedidoActualCodigo,
      };
      
      objects.push(tableObject);
      
      // Generar sillas para la mesa solo si showChairs está activado
      if (showChairs) {
        const chairs = generateChairsForTable(tableObject);
        objects.push(...chairs);
      }
    });
    
    return objects;
  }, [allMesas, generateChairsForTable, draftChanges.modified, showChairs]);

  // Actualizar floor plan cuando cambien las mesas
  useEffect(() => {
    setFloorPlan(prev => ({
      ...prev,
      objects: floorPlanObjects,
    }));
  }, [floorPlanObjects]);

  /**
   * Generar ID temporal para mesas nuevas en modo borrador
   */
  const generateTempId = useCallback((): string => {
    return `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }, []);

  /**
   * Verifica si hay mesas ocupadas, reservadas o en proceso de pago
   * Esto activa el "Modo Seguro" que restringe ciertas operaciones
   */
  const hasOccupiedTables = useMemo(() => {
    return allMesas.some(m => 
      m.estado !== "INACTIVA" && 
      (m.estado === "OCUPADA" || m.estado === "RESERVADA")
    );
  }, [allMesas]);

  /**
   * Lista de mesas INACTIVAS (eliminadas) para posible reactivación
   * Filtra duplicados para mostrar solo una de cada número
   */
  const mesasInactivas = useMemo(() => {
    const inactivas = mesas.filter(m => m.estado === "INACTIVA");
    // Filtrar duplicados - mantener solo la primera de cada número
    const seenNumbers = new Set<string>();
    return inactivas.filter(m => {
      if (seenNumbers.has(m.numero)) return false;
      seenNumbers.add(m.numero);
      return true;
    });
  }, [mesas]);

  /**
   * Limpia mesas INACTIVAS duplicadas (elimina definitivamente del backend)
   */
  const cleanupInactiveDuplicates = useCallback(async () => {
    const inactivas = mesas.filter(m => m.estado === "INACTIVA");
    const numberMap = new Map<string, string[]>();
    
    // Agrupar por número
    inactivas.forEach(m => {
      if (!numberMap.has(m.numero)) numberMap.set(m.numero, []);
      numberMap.get(m.numero)!.push(m.id);
    });
    
    // Encontrar duplicados (más de una mesa con mismo número)
    let deletedCount = 0;
    for (const [, ids] of numberMap.entries()) {
      if (ids.length > 1) {
        // Mantener la primera, eliminar las demás definitivamente
        const [, ...duplicates] = ids;
        for (const dupId of duplicates) {
          try {
            await deleteMesa(dupId);
            deletedCount++;
          } catch (e) {
            console.error(`Error eliminando mesa duplicada ${dupId}:`, e);
          }
        }
      }
    }
    
    if (deletedCount > 0) {
      toast.success(`${deletedCount} mesas duplicadas eliminadas permanentemente`);
      await fetchMesas(); // Recargar
    } else {
      toast.info('No hay duplicados que limpiar');
    }
  }, [mesas, deleteMesa, fetchMesas]);

  /**
   * Detecta números de mesa duplicados (tanto en mesas existentes como en borrador)
   * IMPORTANTE: Solo considera mesas ACTIVAS (no INACTIVAS) ya que las inactivas no 
   * causan conflictos operativos aunque existan en la BD con el mismo número.
   */
  const duplicateTableNumbers = useMemo(() => {
    const numberMap = new Map<string, string[]>(); // numero -> array de IDs
    
    // Revisar mesas existentes (excluyendo eliminadas y excluyendo INACTIVAS)
    for (const mesa of mesas) {
      if (draftChanges.deleted.includes(mesa.id)) continue;
      if (mesa.estado === "INACTIVA") continue; // Ignorar mesas inactivas
      if (!numberMap.has(mesa.numero)) {
        numberMap.set(mesa.numero, []);
      }
      numberMap.get(mesa.numero)!.push(mesa.id);
    }
    
    // Revisar mesas nuevas en borrador
    for (const mesa of draftChanges.added) {
      if (!numberMap.has(mesa.numero)) {
        numberMap.set(mesa.numero, []);
      }
      numberMap.get(mesa.numero)!.push(mesa.id);
    }
    
    // Filtrar solo los duplicados
    const duplicates: Array<{ numero: string; ids: string[] }> = [];
    for (const [numero, ids] of numberMap.entries()) {
      if (ids.length > 1) {
        duplicates.push({ numero, ids });
      }
    }
    
    return duplicates;
  }, [mesas, draftChanges.added, draftChanges.deleted]);

  /**
   * Auto-corregir duplicados: renombra las mesas duplicadas automáticamente
   * Mantiene la primera mesa con el número original y renombra las demás
   */
  const autoFixDuplicates = useCallback(() => {
    const newModified = new Map(draftChanges.modified);
    const newAdded = [...draftChanges.added];
    
    duplicateTableNumbers.forEach(({ numero, ids }) => {
      // Mantener la primera mesa, renombrar las demás
      const [, ...duplicateIds] = ids;
      
      duplicateIds.forEach((dupId, index) => {
        // Generar nuevo número único
        const prefijo = numero.replace(/-\d+$/, '');
        const maxNum = Math.max(
          ...mesas.filter(m => m.numero.startsWith(prefijo)).map(m => parseInt(m.numero.replace(/\D/g, '')) || 0),
          ...newAdded.filter(m => m.numero.startsWith(prefijo)).map(m => parseInt(m.numero.replace(/\D/g, '')) || 0)
        );
        const newNumero = `${prefijo}-${String(maxNum + index + 1).padStart(2, '0')}`;
        
        // Verificar si es mesa existente o del borrador
        const isDraft = dupId.startsWith('temp_');
        
        if (isDraft) {
          // Actualizar en added
          const idx = newAdded.findIndex(m => m.id === dupId);
          if (idx !== -1) {
            newAdded[idx] = { ...newAdded[idx], numero: newNumero };
          }
        } else {
          // Actualizar en modified
          const existing = newModified.get(dupId) || {};
          newModified.set(dupId, { ...existing, numero: newNumero });
        }
      });
    });
    
    setDraftChanges(prev => ({
      ...prev,
      modified: newModified,
      added: newAdded
    }));
    
    toast.success('Duplicados corregidos automáticamente');
  }, [duplicateTableNumbers, draftChanges.modified, draftChanges.added, mesas]);

  /**
   * Reactiva una mesa INACTIVA (la vuelve a poner en el plano)
   */
  const reactivarMesaInactiva = useCallback(async (mesaId: string) => {
    const success = await reactivarMesa(mesaId);
    if (success) {
      // Si estamos en modo edición, agregar la mesa reactivada al plano
      // nota: la mesa se agregará automáticamente via WebSocket o fetchMesas
      toast.success("Mesa reactivada. Guarda los cambios para verla en el plano.");
    }
    return success;
  }, [reactivarMesa]);

  /**
   * Encuentra el primer número disponible para rellenar huecos
   * Solo se usa cuando todas las mesas están libres (Modo Llenado)
   * 
   * IMPORTANTE: Considerar TODAS las mesas incluyendo INACTIVAS porque el backend
   * tiene validación de unicidad que incluye mesas eliminadas.
   */
  const findNextAvailableNumber = useCallback((prefijo: string): number => {
    // Obtener todos los números actuales (existentes + borrador)
    // Considerar TODAS las mesas del backend (incluyendo INACTIVAS) para evitar duplicados
    const existingNumbers = [
      ...mesas
        .filter(m => m.numero.startsWith(prefijo))
        .map(m => parseInt(m.numero.replace(/\D/g, "")) || 0),
      ...draftChanges.added
        .filter(m => m.numero.startsWith(prefijo))
        .map(m => parseInt(m.numero.replace(/\D/g, "")) || 0),
    ];
    
    if (existingNumbers.length === 0) return 1;
    
    // Si hay huecos, retornar el primer número faltante
    const sorted = [...new Set(existingNumbers)].sort((a, b) => a - b);
    let expected = 1;
    for (const num of sorted) {
      if (num > expected) {
        return expected;
      }
      expected = num + 1;
    }
    return expected;
  }, [mesas, draftChanges.added]);

  /**
   * Generar el layout completo de 21 mesas (3x7)
   * Crea las mesas faltantes en el borrador y posiciona TODO en el grid 3x7
   * 
   * RESTRICCIÓN: No disponible en Modo Seguro (hay mesas ocupadas)
   */
  const generateFull21Layout = useCallback(async () => {
    if (!isEditMode) {
      toast.error("Activa el modo edición primero");
      return;
    }
    
    // Verificar restricción de Modo Seguro
    if (hasOccupiedTables) {
      toast.error("No se puede reorganizar el plano mientras hay mesas ocupadas. Libera todas las mesas primero.");
      return;
    }

    if (!sedeId) {
      toast.error("No se ha detectado la sede");
      return;
    }

    toast.loading("Reorganizando plano en formato 3x7...", { id: 'gen-layout' });

    // 1. Obtener estado actual de mesas (sin inactivas)
    const currentMesasVisibles = allMesas.filter(m => m.estado !== "INACTIVA");

    if (currentMesasVisibles.length === 0) {
      toast.error("No hay mesas para reorganizar", { id: 'gen-layout' });
      return;
    }

    // 2. Configuración base visual
    const squareConfig = getSquareTableConfig();

    // 3. Unificar set real de mesas para posicionar (sin generar mesas mock)
    const backendMesasRestantes = mesas.filter(m => !draftChanges.deleted.includes(m.id) && m.estado !== "INACTIVA");
    const allTablesToPos = [...backendMesasRestantes, ...draftChanges.added];
    
    // Ordenar por número
    const sortedAll = allTablesToPos.sort((a, b) => {
      const numA = parseInt(a.numero.replace(/\D/g, '')) || 0;
      const numB = parseInt(b.numero.replace(/\D/g, '')) || 0;
      return numA - numB;
    });

    // 4. Generar posiciones 3x7 para las mesas existentes
    const positions = generateRestaurantLayout(sortedAll.length);
    
    // 5. Construir nuevos estados de added y modified
    const finalModified = new Map(draftChanges.modified);
    const finalAdded: DraftMesa[] = [];
    const backendIds = new Set(mesas.map(m => m.id));

    sortedAll.forEach((mesa, index) => {
      const pos = positions[index] || { x: 0, y: 0 };
      
      if (backendIds.has(mesa.id)) {
        // Es una mesa que ya existe en el backend -> modified
        const existingMod = finalModified.get(mesa.id) || {};
        finalModified.set(mesa.id, {
          ...existingMod,
          id: mesa.id,
          posX: pos.x,
          posY: pos.y,
          width: squareConfig.width,
          height: squareConfig.height,
          forma: mapFormaToBackend(squareConfig.shape),
          capacidad: squareConfig.capacity,
        });
      } else {
        // Es una mesa nueva (o ya existía en added) -> added
        finalAdded.push({
          ...mesa,
          posX: pos.x,
          posY: pos.y,
          width: squareConfig.width,
          height: squareConfig.height,
          forma: mapFormaToBackend(squareConfig.shape),
          capacidad: squareConfig.capacity,
        } as DraftMesa);
      }
    });

    // 6. Aplicar cambios atómicamente
    setDraftChanges({
      added: finalAdded,
      modified: finalModified,
      deleted: draftChanges.deleted
    });

    toast.success(`Plano reorganizado con ${sortedAll.length} mesas reales`, { id: 'gen-layout' });

  }, [isEditMode, hasOccupiedTables, sedeId, allMesas, mesas, draftChanges]);

  // Actualizar nombre del plano según sede
  useEffect(() => {
    if (sedeId) {
      setFloorPlan(prev => ({ 
        ...prev, 
        name: `Plano de Mesas - Sede ${sedeId.slice(0, 8)}` 
      }));
    }
  }, [sedeId]);

  /**
   * Agregar nueva mesa
   * - En modo edición: solo agrega al borrador local
   * - En modo normal: guarda inmediatamente en backend
   */
  const addObject = useCallback(async (
    type: "table", 
    position: Position, 
    options?: { 
      shape?: "round" | "square" | "rectangle" | "bar";
      capacity?: number;
      ubicacion?: string;
    }
  ): Promise<string | null> => {
    if (type !== "table") {
      toast.error("Solo se pueden agregar mesas al plano");
      return null;
    }

    if (!sedeId) {
      toast.error("No se ha seleccionado una sede");
      return null;
    }

    const shape = options?.shape || selectedShape || "square";
    const preset = TABLE_PRESETS[shape];
    
    // Determinar prefijo según tipo de sede
    const prefijo = sedeTipo === "POLLERIA" ? "P" : "R";
    
    // Lógica de numeración:
    // IMPORTANTE: Considerar TODAS las mesas incluyendo INACTIVAS porque el backend
    // tiene validación de unicidad que incluye mesas eliminadas.
    // SIEMPRE rellenar huecos primero para mantener el plano ordenado.
    // El Modo Seguro solo restringe eliminar mesas, no la numeración.
    const nextNumber = findNextAvailableNumber(prefijo);
    const numeroMesa = `${prefijo}-${String(nextNumber).padStart(2, "0")}`;
    
    if (isEditMode) {
      // Modo edición: agregar al borrador local
      const tempId = generateTempId();
      const newMesa: DraftMesa = {
        id: tempId,
        numero: numeroMesa,
        capacidad: options?.capacity || preset.defaultCapacity,
        ubicacion: options?.ubicacion || "",
        posX: position.x,
        posY: position.y,
        width: preset.width,
        height: preset.height,
        rotation: 0,
        forma: mapFormaToBackend(shape),
        estado: "LIBRE",
        sedeId: sedeId,
        pedidoActualId: null,
        pedidoActualCodigo: null,
        qrCode: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      setDraftChanges(prev => ({
        ...prev,
        added: [...prev.added, newMesa],
      }));
      
      return tempId;
    } else {
      // Modo normal: guardar inmediatamente
      const newMesa = await createMesa({
        numero: numeroMesa,
        capacidad: options?.capacity || preset.defaultCapacity,
        ubicacion: options?.ubicacion || "",
        posX: position.x,
        posY: position.y,
        width: preset.width,
        height: preset.height,
        forma: shape,
      });
      return newMesa?.id || null;
    }
  }, [createMesa, sedeId, sedeTipo, isEditMode, generateTempId, findNextAvailableNumber, selectedShape]);

  /**
   * Función debounced para actualizar posición en el backend (modo normal)
   */
  const debouncedUpdatePosition = useMemo(
    () => debounce(async (id: string, position: Position) => {
      setIsSyncing(true);
      try {
        await updateMesa(id, { 
          posX: position.x, 
          posY: position.y 
        });
      } catch (error) {
        console.error('Error al actualizar posición:', error);
      } finally {
        setIsSyncing(false);
      }
    }, 800),
    [updateMesa]
  );

  /**
   * Mover mesa
   * - En modo edición: actualiza el borrador local (el useMemo se encarga de la UI)
   * - En modo normal: optimistic update + backend con debounce
   */
  const moveObject = useCallback(async (id: string, position: Position) => {
    const obj = floorPlan.objects.find((o) => o.id === id);
    if (!obj || obj.type !== "table") return;

    if (isEditMode) {
      // Modo edición: solo actualizar el borrador
      // El useMemo de floorPlanObjects se encargará de actualizar la UI
      const isNewMesa = draftChanges.added.some(m => m.id === id);
      
      if (isNewMesa) {
        // Actualizar en la lista de agregados
        setDraftChanges(prev => ({
          ...prev,
          added: prev.added.map(m => 
            m.id === id ? { ...m, posX: position.x, posY: position.y } : m
          ),
        }));
      } else {
        // Agregar/modificar en el mapa de modificados
        setDraftChanges(prev => {
          const newModified = new Map(prev.modified);
          const existing = newModified.get(id) || {};
          newModified.set(id, { 
            ...existing, 
            id,
            posX: position.x, 
            posY: position.y 
          });
          return { ...prev, modified: newModified };
        });
      }
    } else {
      // Modo normal: optimistic update + guardar en backend con debounce
      setFloorPlan((prev) => ({
        ...prev,
        objects: prev.objects.map((o) => {
          if (o.id === id) {
            return { ...o, position };
          }
          // Mover sillas junto con la mesa
          if (o.parentId === id) {
            const parent = prev.objects.find((p) => p.id === id);
            if (parent) {
              const dx = position.x - parent.position.x;
              const dy = position.y - parent.position.y;
              return {
                ...o,
                position: {
                  x: o.position.x + dx,
                  y: o.position.y + dy,
                },
              };
            }
          }
          return o;
        }),
      }));
      
      debouncedUpdatePosition(id, position);
    }
  }, [floorPlan.objects, isEditMode, debouncedUpdatePosition, draftChanges.added]);

  /**
   * Actualizar objeto localmente
   */
  const updateObject = useCallback((id: string, updates: Partial<FloorPlanObject>) => {
    setFloorPlan((prev) => ({
      ...prev,
      objects: prev.objects.map((obj) =>
        obj.id === id ? { ...obj, ...updates } : obj
      ),
    }));
  }, []);

  /**
   * Eliminar mesa
   * - En modo edición: marca para eliminar en el borrador
   * - En modo normal: elimina inmediatamente del backend
   * 
   * RESTRICCIÓN: No se puede eliminar mesas existentes cuando hay mesas ocupadas
   * (solo se pueden eliminar mesas nuevas del borrador en Modo Seguro)
   */
  const deleteObject = useCallback(async (id: string) => {
    const obj = floorPlan.objects.find((o) => o.id === id);
    if (obj?.type !== "table") return;

    const isNewMesa = draftChanges.added.some(m => m.id === id);

    // Verificar restricción de Modo Seguro
    if (hasOccupiedTables && !isNewMesa) {
      toast.error("No se pueden eliminar mesas mientras hay mesas ocupadas. Libera todas las mesas primero.");
      return;
    }

    if (isEditMode) {
      // Modo edición: manejar en el borrador
      
      if (isNewMesa) {
        // Si es una mesa nueva no guardada, simplemente quitarla del borrador
        setDraftChanges(prev => ({
          ...prev,
          added: prev.added.filter(m => m.id !== id),
        }));
      } else {
        // Si es una mesa existente, marcarla para eliminar
        setDraftChanges(prev => ({
          ...prev,
          deleted: [...prev.deleted, id],
          // Quitar de modificados si estaba allí
          modified: (() => {
            const newModified = new Map(prev.modified);
            newModified.delete(id);
            return newModified;
          })(),
        }));
      }
      
      if (selectedObject === id) {
        setSelectedObject(null);
      }
    } else {
      // Modo normal: eliminar inmediatamente
      const success = await deleteMesa(id);
      if (success && selectedObject === id) {
        setSelectedObject(null);
      }
    }
  }, [floorPlan.objects, deleteMesa, selectedObject, isEditMode, draftChanges.added, hasOccupiedTables]);

  /**
   * Cambiar estado de mesa
   */
  const updateTableStatus = useCallback(async (tableId: string, status: TableStatus) => {
    return await updateMesaEstado(tableId, status);
  }, [updateMesaEstado]);

  /**
   * Actualizar capacidad de mesa
   */
  const updateTableCapacity = useCallback(async (tableId: string, capacity: number) => {
    const newCapacity = Math.max(1, capacity);

    if (isEditMode) {
      const isNewMesa = draftChanges.added.some((mesa) => mesa.id === tableId);

      if (isNewMesa) {
        setDraftChanges((prev) => ({
          ...prev,
          added: prev.added.map((mesa) =>
            mesa.id === tableId ? { ...mesa, capacidad: newCapacity } : mesa
          ),
        }));
      } else {
        setDraftChanges((prev) => {
          const newModified = new Map(prev.modified);
          const existing = newModified.get(tableId) || {};
          newModified.set(tableId, {
            ...existing,
            id: tableId,
            capacidad: newCapacity,
          });
          return { ...prev, modified: newModified };
        });
      }

      setLayoutVersion((v) => v + 1);
      return;
    }

    await updateMesa(tableId, { capacidad: newCapacity });
    await fetchMesas(); // Recargar para actualizar sillas
  }, [isEditMode, draftChanges.added, updateMesa, fetchMesas]);

  /**
   * Agregar sillas (actualiza capacidad)
   */
  const addChairsToTable = useCallback(async (tableId: string, count: number) => {
    await updateTableCapacity(tableId, count);
  }, [updateTableCapacity]);

  /**
   * Cambiar forma/tipo de mesa
   * - En modo edición: modifica el borrador
   * - En modo normal: actualiza el backend directamente
   */
  const changeTableShape = useCallback(async (tableId: string, newShape: TableShape) => {
    const obj = floorPlan.objects.find((o) => o.id === tableId);
    if (!obj || obj.type !== "table") return;

    const preset = TABLE_PRESETS[newShape];
    const backendForma = mapFormaToBackend(newShape);

    if (isEditMode) {
      const isNewMesa = draftChanges.added.some((mesa) => mesa.id === tableId);

      if (isNewMesa) {
        setDraftChanges((prev) => ({
          ...prev,
          added: prev.added.map((mesa) =>
            mesa.id === tableId
              ? {
                  ...mesa,
                  forma: backendForma,
                  width: preset.width,
                  height: preset.height,
                  capacidad: preset.defaultCapacity,
                }
              : mesa
          ),
        }));
      } else {
        const existingModifications = draftChanges.modified.get(tableId) || {};
        setDraftChanges((prev) => {
          const newModified = new Map(prev.modified);
          newModified.set(tableId, {
            ...existingModifications,
            forma: backendForma,
            width: preset.width,
            height: preset.height,
            capacidad: preset.defaultCapacity,
          });
          return { ...prev, modified: newModified };
        });
      }

      setLayoutVersion((v) => v + 1);

      toast.success(`Mesa cambiada a ${preset.label}`);
    } else {
      // Modo normal: actualizar directamente en el backend
      await updateMesa(tableId, {
        forma: newShape,
        width: preset.width,
        height: preset.height,
        capacidad: preset.defaultCapacity,
      });
      await fetchMesas();
      toast.success(`Mesa cambiada a ${preset.label}`);
    }
  }, [floorPlan.objects, isEditMode, draftChanges.added, draftChanges.modified, updateMesa, fetchMesas]);

  /**
   * Estadísticas de mesas
   */
  const getTableStats = useCallback(() => {
    const tables = mesas.filter(m => m.estado !== "INACTIVA");
    const total = tables.length;
    const occupied = tables.filter((t) => t.estado === "OCUPADA").length;
    const reserved = tables.filter((t) => t.estado === "RESERVADA").length;
    const available = tables.filter((t) => t.estado === "LIBRE").length;
    const occupancy = total > 0 ? Math.round(((occupied) / total) * 100) : 0;

    return {
      total,
      occupied,
      reserved,
      available,
      occupancy,
    };
  }, [mesas]);

  /**
   * Toggle grid
   */
  const toggleGrid = useCallback(() => {
    setFloorPlan((prev) => ({ ...prev, showGrid: !prev.showGrid }));
  }, []);

  /**
   * Snap to grid
   */
  const snapToGrid = useCallback((pos: Position): Position => {
    const gridSize = floorPlan.gridSize;
    if (!gridSize || gridSize < 5) return pos;
    return {
      x: Math.round(pos.x / gridSize) * gridSize,
      y: Math.round(pos.y / gridSize) * gridSize,
    };
  }, [floorPlan.gridSize]);

  /**
   * Traer al frente
   */
  const bringToFront = useCallback((id: string) => {
    setFloorPlan((prev) => {
      const obj = prev.objects.find((o) => o.id === id);
      if (!obj) return prev;
      return {
        ...prev,
        objects: [...prev.objects.filter((o) => o.id !== id), obj],
      };
    });
  }, []);

  /**
   * Guardar layout completo (modo edición - batch)
   * Procesa todos los cambios del borrador:
   * 1. Elimina las mesas marcadas
   * 2. Actualiza las mesas modificadas
   * 3. Crea las mesas nuevas
   */
  const saveLayout = useCallback(async (): Promise<boolean> => {
    setIsSaving(true);
    
    try {
      // VALIDACIÓN: Detectar números de mesa duplicados
      const allNumbers = new Map<string, string[]>(); // numero -> array de IDs
      
      // Revisar mesas existentes (excluyendo las eliminadas e INACTIVAS)
      for (const mesa of mesas) {
        if (draftChanges.deleted.includes(mesa.id)) continue;
        if (mesa.estado === "INACTIVA") continue; // Ignorar mesas inactivas
        if (!allNumbers.has(mesa.numero)) {
          allNumbers.set(mesa.numero, []);
        }
        allNumbers.get(mesa.numero)!.push(mesa.id);
      }
      
      // Revisar mesas nuevas
      for (const mesa of draftChanges.added) {
        if (!allNumbers.has(mesa.numero)) {
          allNumbers.set(mesa.numero, []);
        }
        allNumbers.get(mesa.numero)!.push(`nueva-${mesa.id}`);
      }
      
      // Buscar duplicados
      const duplicates: string[] = [];
      for (const [numero, ids] of allNumbers.entries()) {
        if (ids.length > 1) {
          duplicates.push(numero);
        }
      }
      
      if (duplicates.length > 0) {
        toast.error(`Error: Hay números de mesa duplicados: ${duplicates.join(', ')}. Por favor, corrige esto antes de guardar.`);
        setIsSaving(false);
        return false;
      }
      
      // 1. Eliminar mesas marcadas para eliminar
      for (const id of draftChanges.deleted) {
        await deleteMesa(id);
      }
      
      // 2. Actualizar mesas modificadas
      for (const [id, updates] of draftChanges.modified) {
        try {
          await updateMesa(id, {
            posX: updates.posX,
            posY: updates.posY,
            forma: updates.forma ? mapFormaToFrontend(updates.forma) : undefined,
            width: updates.width,
            height: updates.height,
            capacidad: updates.capacidad,
          });
        } catch (error) {
          console.error(`Error actualizando mesa ${id}:`, error);
          // Continuar con las demás mesas
        }
      }
      
      // 3. Crear mesas nuevas
      for (const mesa of draftChanges.added) {
        try {
          await createMesa({
            numero: mesa.numero,
            capacidad: mesa.capacidad,
            ubicacion: mesa.ubicacion ?? undefined,
            posX: mesa.posX,
            posY: mesa.posY,
            width: mesa.width,
            height: mesa.height,
            forma: mapFormaToFrontend(mesa.forma),
          });
        } catch (error) {
          console.error(`Error creando mesa ${mesa.numero}:`, error);
          // Continuar con las demás mesas
        }
      }
      
      // Limpiar el borrador después de guardar exitosamente
      setDraftChanges({
        added: [],
        modified: new Map(),
        deleted: [],
      });
      
      toast.success(`Cambios guardados: ${draftChanges.added.length} agregadas, ${draftChanges.modified.size} modificadas, ${draftChanges.deleted.length} eliminadas`);
      
      return true;
    } catch (error) {
      console.error('Error al guardar layout:', error);
      toast.error('Error al guardar los cambios');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [draftChanges, deleteMesa, updateMesa, createMesa, mesas]);

  /**
   * Cancelar cambios del modo edición
   * Restaura el estado original desde el snapshot
   */
  const cancelEdit = useCallback(() => {
    setDraftChanges({
      added: [],
      modified: new Map(),
      deleted: [],
    });
    setIsEditMode(false);
    setSelectedObject(null);
    // Recargar mesas para restaurar el estado original
    fetchMesas();
  }, [fetchMesas]);


  /**
   * Refrescar datos
   */
  const refresh = useCallback(async () => {
    await fetchMesas();
  }, [fetchMesas]);

  /**
   * Limpiar todo (marcar mesas como inactivas)
   * En modo edición: marca todas para eliminar en el borrador
   */
  const clearAll = useCallback(async () => {
    if (!confirm("¿Estás seguro de que deseas eliminar todas las mesas? Esta acción no se puede deshacer.")) {
      return;
    }
    
    if (isEditMode) {
      // En modo edición: marcar todas las mesas existentes para eliminar
      // y limpiar las agregadas
      const allExistingIds = mesas.map(m => m.id);
      setDraftChanges(prev => ({
        ...prev,
        added: [], // Limpiar mesas nuevas no guardadas
        deleted: [...new Set([...prev.deleted, ...allExistingIds])],
        modified: new Map(), // Limpiar modificaciones
      }));
    } else {
      // Modo normal: eliminar inmediatamente
      const promises = mesas.map(mesa => deleteMesa(mesa.id));
      await Promise.all(promises);
    }
    setSelectedObject(null);
  }, [mesas, deleteMesa, isEditMode]);

  /**
   * Aplicar layout del restaurante (según imagen de diseño)
   * Reposiciona todas las mesas existentes según el layout predefinido
   * Todas las mesas serán CUADRADAS con 4 sillas
   */
  const applyRestaurantLayout = useCallback(() => {
    if (!isEditMode) {
      toast.error("Activa el modo edición primero");
      return;
    }
    
    // Usar allMesas (combinación de backend + nuevos - eliminados)
    const mesasToPosition = allMesas.filter(m => m.estado !== "INACTIVA");

    if (mesasToPosition.length === 0) {
      toast.error("No hay mesas para posicionar");
      return;
    }
    
    // Configuración de mesa cuadrada uniforme
    const squareConfig = getSquareTableConfig();
    
    // ORDENAR mesas por número (P-01, P-02, P-03...) antes de asignar posiciones
    const sortedMesas = [...mesasToPosition].sort((a, b) => {
      const numA = parseInt(a.numero.replace(/\D/g, '')) || 0;
      const numB = parseInt(b.numero.replace(/\D/g, '')) || 0;
      return numA - numB;
    });
    
    // Generar posiciones según el layout
    const positions = generateRestaurantLayout(sortedMesas.length);
    
    // Separar mesas para actualizar según su origen
    const newModified = new Map(draftChanges.modified);
    const newAdded: DraftMesa[] = [];
    
    // Buscar mesas en added
    const addedIds = new Set(draftChanges.added.map(m => m.id));

    sortedMesas.forEach((mesa, index) => {
      if (index < positions.length) {
        const newPos = positions[index];
        
        if (addedIds.has(mesa.id)) {
          // Es una mesa nueva: actualizar en el array added
          const originalAdded = draftChanges.added.find(m => m.id === mesa.id);
          if (originalAdded) {
            newAdded.push({
              ...originalAdded,
              posX: newPos.x,
              posY: newPos.y,
              width: squareConfig.width,
              height: squareConfig.height,
              forma: mapFormaToBackend(squareConfig.shape),
              capacidad: squareConfig.capacity,
            });
          }
        } else {
          // Es una mesa del backend: actualizar en el mapa modified
          const existing = newModified.get(mesa.id) || {};
          newModified.set(mesa.id, {
            ...existing,
            id: mesa.id,
            posX: newPos.x,
            posY: newPos.y,
            width: squareConfig.width,
            height: squareConfig.height,
            forma: mapFormaToBackend(squareConfig.shape),
            capacidad: squareConfig.capacity,
          });
        }
      }
    });

    // Mantener las mesas de added que no fueron procesadas (si las hay)
    const processedAddedIds = new Set(newAdded.map(m => m.id));
    draftChanges.added.forEach(m => {
      if (!processedAddedIds.has(m.id)) {
        newAdded.push(m);
      }
    });
    
    setDraftChanges(prev => ({
      ...prev,
      modified: newModified,
      added: newAdded
    }));
    
    setLayoutVersion(v => v + 1);
    toast.success(`Layout 3x7 aplicado a ${sortedMesas.length} mesas`);
  }, [allMesas, isEditMode, draftChanges.modified, draftChanges.added]);

  /**
   * Generar las 21 mesas faltantes para completar el layout 3x7
   * Esta función es útil cuando el usuario quiere rellenar el plano rápidamente
   */
  /**
   * Generar el layout completo de 21 mesas (3x7)
   * Crea las mesas faltantes en el borrador y posiciona TODO en el grid 3x7
   */
  /**
   * Generar el layout completo de 21 mesas (3x7)
   * Crea las mesas faltantes en el borrador y posiciona TODO en el grid 3x7
   */
  // Indicador de si hay cambios pendientes en el borrador
  const hasDraftChanges = useMemo(() => {
    return draftChanges.added.length > 0 || 
           draftChanges.modified.size > 0 || 
           draftChanges.deleted.length > 0;
  }, [draftChanges]);

  // Snapshot al entrar en modo edición
  useEffect(() => {
    if (isEditMode && originalMesasSnapshot.length === 0) {
      setOriginalMesasSnapshot([...mesas]);
    } else if (!isEditMode) {
      setOriginalMesasSnapshot([]);
    }
  }, [isEditMode, mesas, originalMesasSnapshot.length]);

  /**
   * Toggle para mostrar/ocultar sillas
   */
  const toggleChairs = useCallback(() => {
    setShowChairs(prev => !prev);
  }, []);

  return {
    // Estado del plano
    floorPlan,
    selectedObject,
    isEditMode,
    scale,
    selectedShape,
    isSaving,
    isSyncing, // Estado de sincronización
    loading,
    error,
    resumen,
    mesas,
    hasDraftChanges, // Indicador de cambios pendientes
    hasOccupiedTables, // Indicador de mesas ocupadas (Modo Seguro)
    mesasInactivas, // Lista de mesas eliminadas para reactivar
    showChairs, // Mostrar/ocultar sillas
    duplicateTableNumbers, // Lista de números duplicados para mostrar advertencia
    
    // Setters
    setScale,
    setSelectedShape,
    setSelectedObject,
    setIsEditMode,
    
    // Acciones
    addObject,
    updateObject,
    deleteObject,
    moveObject,
    updateTableStatus,
    updateTableCapacity,
    addChairsToTable,
    changeTableShape,
    getTableStats,
    clearAll,
    toggleGrid,
    toggleChairs,
    snapToGrid,
    bringToFront,
    saveLayout,
    cancelEdit,
    refresh,
    applyRestaurantLayout,
    generateFull21Layout,
    reactivarMesaInactiva,
    autoFixDuplicates, // Auto-corregir duplicados
    cleanupInactiveDuplicates, // Limpiar duplicados de inactivas
    eliminarMesaPermanente, // Eliminar mesa INACTIVA permanentemente
  };
}
