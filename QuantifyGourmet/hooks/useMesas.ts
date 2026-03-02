"use client";

import { useState, useEffect, useCallback } from "react";
import { usePOSStore } from "@/lib/store";
import { toast } from "react-hot-toast";
import { API_URL } from "@/lib/config";
import { 
  Mesa, 
  MesaFormaBackend, 
  MesaEstadoBackend,
  TableShape,
  TableStatus,
  ResumenMesas,
  mapFormaToBackend,
  mapEstadoToBackend,
} from "@/app/tables/types/floorplan";
import { useWebSocket, WebSocketTopic } from "./useWebSocket";


// Interfaces para crear/actualizar mesas
export interface CreateMesaRequest {
  numero: string;
  capacidad: number;
  ubicacion?: string;
  posX: number;
  posY: number;
  width: number;
  height: number;
  rotation?: number;
  forma: string; // Backend espera string, no enum
}

export interface UpdateMesaRequest {
  numero?: string;
  capacidad?: number;
  ubicacion?: string;
  posX?: number;
  posY?: number;
  width?: number;
  height?: number;
  rotation?: number;
  forma?: TableShape; // Frontend usa TableShape
}

export interface UpdateMesaEstadoRequest {
  estado: MesaEstadoBackend;
}

// Helper para parsear errores del backend
interface BackendError {
  message?: string;
  error?: string;
  status?: number;
}

function parseBackendError(error: any): string {
  if (typeof error === 'string') return error;
  if (error?.message) return error.message;
  if (error?.error) return error.error;
  return 'Error desconocido';
}

interface UseMesasProps {
  sedeId: string | null;
}

export function useMesas({ sedeId }: UseMesasProps) {
  const { currentUser, isHydrated } = usePOSStore();
  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumen, setResumen] = useState<ResumenMesas | null>(null);

  const token = currentUser?.token;

  const getHeaders = useCallback(() => ({
    "Authorization": `Bearer ${token || ""}`,
    "Content-Type": "application/json",
  }), [token]);

  /**
   * GET /mesas/sede/{sedeId}
   * Lista todas las mesas de una sede
   */
  const fetchMesas = useCallback(async () => {
    if (!isHydrated) return;
    if (!sedeId || !token) {
      setMesas([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/mesas/sede/${sedeId}`, {
        headers: getHeaders(),
      });

      if (!response.ok) {
        let errorMsg = `Error ${response.status}`;
        try {
          const errorData: BackendError = await response.json();
          errorMsg = parseBackendError(errorData);
        } catch {
          errorMsg = await response.text();
        }
        throw new Error(errorMsg);
      }

      const data: Mesa[] = await response.json();
      setMesas(data);
    } catch (err: any) {
      const errorMsg = parseBackendError(err);
      setError(errorMsg);
      toast.error("Error al cargar mesas: " + errorMsg);
    } finally {
      setLoading(false);
    }
  }, [sedeId, token, getHeaders, isHydrated]);

  /**
   * GET /mesas/sede/{sedeId}/resumen
   * Obtiene resumen de mesas para KPIs
   */
  const fetchResumen = useCallback(async () => {
    if (!isHydrated) return;
    if (!sedeId || !token) return;

    try {
      const response = await fetch(`${API_URL}/mesas/sede/${sedeId}/resumen`, {
        headers: getHeaders(),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Error ${response.status}: ${errorText}`);
      }

      const data: ResumenMesas = await response.json();
      setResumen(data);
    } catch (err: any) {
      console.error("Error al cargar resumen:", err);
    }
  }, [sedeId, token, getHeaders, isHydrated]);

  /**
   * GET /mesas/{id}
   * Obtiene una mesa específica por ID
   */
  const getMesaById = useCallback(async (mesaId: string): Promise<Mesa | null> => {
    if (!isHydrated || !token) return null;

    try {
      const response = await fetch(`${API_URL}/mesas/${mesaId}`, {
        headers: getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${await response.text()}`);
      }

      const data: Mesa = await response.json();
      return data;
    } catch (err: any) {
      toast.error("Error al obtener mesa: " + err.message);
      return null;
    }
  }, [token, getHeaders, isHydrated]);

  /**
   * POST /mesas/sede/{sedeId}
   * Crea una nueva mesa
   */
  const createMesa = useCallback(async (data: {
    numero: string;
    capacidad?: number;
    ubicacion?: string;
    posX?: number;
    posY?: number;
    width?: number;
    height?: number;
    rotation?: number;
    forma?: TableShape;
  }): Promise<Mesa | null> => {
    if (!isHydrated) {
      toast.error("Cargando sesión, por favor espera...");
      return null;
    }
    if (!sedeId || !token) {
      toast.error("No hay sesión activa o no se ha seleccionado una sede.");
      return null;
    }

    // Validaciones
    if (!data.numero || data.numero.trim() === "") {
      toast.error("El número de mesa es obligatorio");
      return null;
    }
    if (data.capacidad !== undefined && data.capacidad < 1) {
      toast.error("La capacidad debe ser al menos 1");
      return null;
    }

    setLoading(true);

    try {
      const requestBody: CreateMesaRequest = {
        numero: data.numero.trim(),
        capacidad: data.capacidad || 4,
        ubicacion: data.ubicacion || "",
        posX: Math.max(0, data.posX ?? 0),
        posY: Math.max(0, data.posY ?? 0),
        width: data.width ?? 80,
        height: data.height ?? 80,
        rotation: data.rotation ?? 0,
        forma: mapFormaToBackend(data.forma || "square"),
      };

      const response = await fetch(`${API_URL}/mesas/sede/${sedeId}`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        let errorMsg = `Error ${response.status}`;
        try {
          const errorData: BackendError = await response.json();
          errorMsg = parseBackendError(errorData);
        } catch {
          errorMsg = await response.text();
        }
        throw new Error(errorMsg);
      }

      const newMesa: Mesa = await response.json();
      setMesas((prev) => [...prev, newMesa]);
      toast.success(`Mesa ${newMesa.numero} creada exitosamente`);
      
      // Actualizar resumen
      await fetchResumen();
      
      return newMesa;
    } catch (err: any) {
      const errorMsg = parseBackendError(err);
      toast.error("Error al crear mesa: " + errorMsg);
      return null;
    } finally {
      setLoading(false);
    }
  }, [sedeId, token, getHeaders, isHydrated, fetchResumen]);

  /**
   * PUT /mesas/{id}
   * Actualiza una mesa completamente (para modo edición/designer)
   */
  const updateMesa = useCallback(async (mesaId: string, updates: UpdateMesaRequest): Promise<Mesa | null> => {
    if (!isHydrated || !token) return null;

    try {
      const mesaActual = mesas.find(m => m.id === mesaId);
      if (!mesaActual) {
        toast.error("Mesa no encontrada");
        return null;
      }

      // Validaciones
      if (updates.numero !== undefined && (!updates.numero || updates.numero.trim() === "")) {
        toast.error("El número de mesa es obligatorio");
        return null;
      }
      if (updates.capacidad !== undefined && updates.capacidad < 1) {
        toast.error("La capacidad debe ser al menos 1");
        return null;
      }

      // Construir el request usando CreateMesaRequest (que es lo que espera el backend)
      const requestBody: CreateMesaRequest = {
        numero: updates.numero?.trim() ?? mesaActual.numero,
        capacidad: updates.capacidad ?? mesaActual.capacidad,
        ubicacion: updates.ubicacion !== undefined ? updates.ubicacion : mesaActual.ubicacion ?? "",
        posX: Math.max(0, updates.posX ?? mesaActual.posX),
        posY: Math.max(0, updates.posY ?? mesaActual.posY),
        width: updates.width ?? mesaActual.width,
        height: updates.height ?? mesaActual.height,
        rotation: updates.rotation ?? mesaActual.rotation,
        forma: updates.forma ? mapFormaToBackend(updates.forma) : mesaActual.forma,
      };

      const response = await fetch(`${API_URL}/mesas/${mesaId}`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        let errorMsg = `Error ${response.status}`;
        try {
          const errorData: BackendError = await response.json();
          errorMsg = parseBackendError(errorData);
        } catch {
          errorMsg = await response.text();
        }
        throw new Error(errorMsg);
      }

      const updatedMesa: Mesa = await response.json();
      setMesas((prev) => prev.map((m) => (m.id === mesaId ? updatedMesa : m)));
      return updatedMesa;
    } catch (err: any) {
      const errorMsg = parseBackendError(err);
      toast.error("Error al actualizar mesa: " + errorMsg);
      
      // Rollback: Recargar mesas desde el backend
      await fetchMesas();
      return null;
    }
  }, [token, mesas, getHeaders, isHydrated, fetchMesas]);

  /**
   * PATCH /mesas/{id}/estado
   * Cambio de estado rápido para operación del mozo
   */
  const updateMesaEstado = useCallback(async (mesaId: string, status: TableStatus): Promise<boolean> => {
    if (!isHydrated || !token) return false;

    // Optimistic update: Guardar estado anterior
    const previousMesas = [...mesas];
    const mesaActual = mesas.find(m => m.id === mesaId);
    
    if (!mesaActual) {
      toast.error("Mesa no encontrada");
      return false;
    }

    // Actualizar localmente primero (optimistic update)
    const estadoBackend = mapEstadoToBackend(status);
    setMesas(prev => prev.map(m => 
      m.id === mesaId ? { ...m, estado: estadoBackend } : m
    ));

    try {
      const requestBody: UpdateMesaEstadoRequest = {
        estado: estadoBackend,
      };

      const response = await fetch(`${API_URL}/mesas/${mesaId}/estado`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        let errorMsg = `Error ${response.status}`;
        try {
          const errorData: BackendError = await response.json();
          errorMsg = parseBackendError(errorData);
        } catch {
          errorMsg = await response.text();
        }
        throw new Error(errorMsg);
      }

      const updatedMesa: Mesa = await response.json();
      setMesas((prev) => prev.map((m) => (m.id === mesaId ? updatedMesa : m)));
      
      // Actualizar resumen
      await fetchResumen();
      
      toast.success("Estado actualizado correctamente");
      return true;
    } catch (err: any) {
      const errorMsg = parseBackendError(err);
      toast.error("Error al cambiar estado: " + errorMsg);
      
      // Rollback: Restaurar estado anterior
      setMesas(previousMesas);
      return false;
    }
  }, [token, getHeaders, isHydrated, fetchResumen, mesas]);

  /**
   * DELETE /mesas/{id}
   * Elimina una mesa (lógicamente - la marca como INACTIVA)
   */
  const deleteMesa = useCallback(async (mesaId: string): Promise<boolean> => {
    if (!isHydrated || !token) return false;

    try {
      const response = await fetch(`${API_URL}/mesas/${mesaId}`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Error ${response.status}: ${errorText}`);
      }

      setMesas((prev) => prev.filter((m) => m.id !== mesaId));
      
      // Actualizar resumen
      await fetchResumen();
      
      toast.success("Mesa eliminada exitosamente");
      return true;
    } catch (err: any) {
      toast.error("Error al eliminar mesa: " + err.message);
      return false;
    }
  }, [token, getHeaders, isHydrated, fetchResumen]);

  /**
   * PATCH /mesas/{id}/estado
   * Reactiva una mesa INACTIVA cambiando su estado a LIBRE
   */
  const reactivarMesa = useCallback(async (mesaId: string): Promise<boolean> => {
    if (!isHydrated || !token) {
      toast.error("No hay sesión activa");
      return false;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/mesas/${mesaId}/estado`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ estado: "LIBRE" }),
      });

      if (!response.ok) {
        let errorMsg = `Error ${response.status}`;
        try {
          const errorData: BackendError = await response.json();
          errorMsg = parseBackendError(errorData);
        } catch {
          errorMsg = await response.text();
        }
        throw new Error(errorMsg);
      }

      const updatedMesa: Mesa = await response.json();
      
      // Agregar la mesa reactivada al estado local
      setMesas((prev) => {
        // Evitar duplicados
        if (prev.find(m => m.id === updatedMesa.id)) {
          return prev.map(m => m.id === updatedMesa.id ? updatedMesa : m);
        }
        return [...prev, updatedMesa];
      });

      await fetchResumen();
      toast.success(`Mesa ${updatedMesa.numero} reactivada exitosamente`);
      return true;
    } catch (err: any) {
      const errorMsg = parseBackendError(err);
      toast.error("Error al reactivar mesa: " + errorMsg);
      return false;
    } finally {
      setLoading(false);
    }
  }, [token, getHeaders, isHydrated, fetchResumen]);

  /**
   * DELETE /mesas/{id}/permanente
   * Elimina permanentemente una mesa INACTIVA de la BD
   * Solo para mesas que ya están INACTIVAS
   */
  const eliminarMesaPermanente = useCallback(async (mesaId: string): Promise<boolean> => {
    if (!isHydrated || !token) {
      toast.error("No hay sesión activa");
      return false;
    }

    // Verificar que la mesa existe y está INACTIVA
    const mesa = mesas.find(m => m.id === mesaId);
    if (!mesa) {
      toast.error("Mesa no encontrada");
      return false;
    }
    if (mesa.estado !== "INACTIVA") {
      toast.error("Solo se pueden eliminar permanentemente mesas INACTIVAS");
      return false;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/mesas/${mesaId}/permanente`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      if (!response.ok) {
        // Si el endpoint no existe, intentar con DELETE normal
        if (response.status === 404) {
          const response2 = await fetch(`${API_URL}/mesas/${mesaId}`, {
            method: "DELETE",
            headers: getHeaders(),
          });
          if (!response2.ok) {
            throw new Error(`Error ${response2.status}: No se pudo eliminar`);
          }
        } else {
          throw new Error(`Error ${response.status}: No se pudo eliminar`);
        }
      }

      // Eliminar del estado local
      setMesas((prev) => prev.filter(m => m.id !== mesaId));
      await fetchResumen();
      toast.success(`Mesa ${mesa.numero} eliminada permanentemente`);
      return true;
    } catch (err: any) {
      const errorMsg = parseBackendError(err);
      toast.error("Error al eliminar mesa: " + errorMsg);
      return false;
    } finally {
      setLoading(false);
    }
  }, [token, getHeaders, isHydrated, fetchResumen, mesas]);

  /**
   * Guardar todas las mesas (batch save para modo edición)
   */
  const saveAllMesas = useCallback(async (customMesas?: Mesa[]): Promise<boolean> => {
    if (!isHydrated || !sedeId || !token) return false;

    setLoading(true);
    const mesasToSave = customMesas || mesas;

    try {
      const promises = mesasToSave.map(mesa => {
        // Asegurarnos de mapear al formato que espera el PUT del backend
        const requestBody: CreateMesaRequest = {
          numero: mesa.numero,
          capacidad: mesa.capacidad,
          ubicacion: mesa.ubicacion || "",
          posX: mesa.posX,
          posY: mesa.posY,
          width: mesa.width,
          height: mesa.height,
          rotation: mesa.rotation || 0,
          forma: mesa.forma,
        };

        return fetch(`${API_URL}/mesas/${mesa.id}`, {
          method: "PUT",
          headers: getHeaders(),
          body: JSON.stringify(requestBody),
        });
      });

      await Promise.all(promises);
      toast.success("Layout guardado exitosamente");
      await fetchMesas(); // Recargar para sincronizar
      return true;
    } catch (err: any) {
      toast.error("Error al guardar layout: " + err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [sedeId, token, mesas, getHeaders, isHydrated, fetchMesas]);


  // Cargar mesas cuando cambie la sede
  useEffect(() => {
    if (sedeId && token && isHydrated) {
      fetchMesas();
      fetchResumen();
    }
  }, [sedeId, token, fetchMesas, fetchResumen, isHydrated]);

  // Manejador de eventos WebSocket
  const handleWebSocketMessage = useCallback((topic: WebSocketTopic, message: any) => {
    console.log(`📨 WebSocket evento: ${topic}`, message);
    
    switch (topic) {
      case 'mesa:estado':
        // Actualizar estado de mesa
        setMesas(prev => prev.map(m => 
          m.id === message.mesaId 
            ? { 
                ...m, 
                estado: message.estadoNuevo,
                pedidoActualId: message.pedidoActualId,
                pedidoActualCodigo: message.pedidoActualCodigo
              }
            : m
        ));
        fetchResumen(); // Actualizar KPIs
        break;
        
      case 'mesa:actualizada':
        // Actualizar posición/propiedades de mesa
        setMesas(prev => prev.map(m =>
          m.id === message.mesaId
            ? { 
                ...m,
                numero: message.numero,
                capacidad: message.capacidad,
                posX: message.posX,
                posY: message.posY,
                width: message.width,
                height: message.height,
                rotation: message.rotation,
                forma: message.forma,
                ubicacion: message.ubicacion
              }
            : m
        ));
        break;
        
      case 'mesa:nueva':
        // Agregar nueva mesa (con chequeo de duplicados)
        setMesas(prev => {
          if (prev.find(m => m.id === message.mesa.id)) return prev;
          return [...prev, message.mesa];
        });
        fetchResumen();
        toast.success(`Nueva mesa ${message.mesa.numero} agregada`);
        break;
        
      case 'mesa:eliminada':
        // Eliminar mesa
        setMesas(prev => prev.filter(m => m.id !== message.mesaId));
        fetchResumen();
        toast.success(`Mesa ${message.numero} eliminada`);
        break;
        
      case 'mesa:reactivada':
        // Reactivar mesa
        toast.success(`Mesa ${message.numero} reactivada`);
        fetchMesas();
        break;
        
      case 'pedido:nuevo':
        // Actualizar mesa a OCUPADA si el pedido es de mesa
        if (message.mesaNumero) {
          setMesas(prev => prev.map(m =>
            m.numero === message.mesaNumero
              ? { 
                  ...m, 
                  estado: 'OCUPADA',
                  pedidoActualId: message.pedidoId,
                  pedidoActualCodigo: message.codigo
                }
              : m
          ));
          fetchResumen();
        }
        break;
        
      case 'pedido:entregado':
        // Entregado no implica pagado; mantener mesa ocupada hasta cierre de cobro
        if (message.mesaNumero) {
          setMesas(prev => prev.map(m =>
            m.numero === message.mesaNumero
              ? {
                  ...m,
                  estado: 'OCUPADA',
                  pedidoActualId: message.pedidoId,
                  pedidoActualCodigo: message.codigo ?? m.pedidoActualCodigo
                }
              : m
          ));
          fetchResumen();
        }
        break;
        
      case 'pedido:anulado':
        // Liberar mesa si el pedido anulado era de mesa
        if (message.mesaNumero) {
          setMesas(prev => prev.map(m =>
            m.numero === message.mesaNumero
              ? { 
                  ...m, 
                  estado: 'LIBRE',
                  pedidoActualId: null,
                  pedidoActualCodigo: null
                }
              : m
          ));
          fetchResumen();
        }
        break;
    }
  }, [fetchResumen, fetchMesas]);

  // Conectar WebSocket
  const { connected: wsConnected, error: wsError } = useWebSocket({
    sedeId,
    onMessage: handleWebSocketMessage,
    enabled: isHydrated && !!sedeId && !!token,
  });

  return {
    // Estado
    mesas,
    loading,
    error,
    resumen,
    wsConnected,
    wsError,
    
    // Acciones
    fetchMesas,
    fetchResumen,
    getMesaById,
    createMesa,
    updateMesa,
    updateMesaEstado,
    deleteMesa,
    reactivarMesa,
    eliminarMesaPermanente,
    saveAllMesas,
  };
}
