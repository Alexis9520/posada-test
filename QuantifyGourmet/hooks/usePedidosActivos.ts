"use client";

import { useCallback, useEffect, useState } from "react";
import { usePOSStore } from "@/lib/store";
import { toast } from "react-hot-toast";
import { API_URL } from "@/lib/config";

export type PedidoActivoStatus = "PENDIENTE" | "ENTREGADO" | "EN_PREPARACION";

export interface PedidoActivo {
  id: string;
  codigo: string;
  tipo: "LLEVAR" | "DELIVERY";
  estado: PedidoActivoStatus;
  clienteNombre?: string | null;
  clienteTelefono?: string | null;
  clienteDireccion?: string | null;
  subtotal: number;
  descuento: number;
  total: number;
  notas?: string | null;
  horaCreacion: string;
  horaEstimada?: string | null;
  items: Array<{
    id: string;
    productoId: string | null;
    productoNombre: string;
    cantidad: number;
    subtotal: number;
    estadoCocina: "PENDIENTE" | "LISTO" | "ENTREGADO";
  }>;
  mozoNombre: string;
  tiempoTranscurridoMinutos: number;
}

interface UsePedidosActivosState {
  pedidosLlevar: PedidoActivo[];
  pedidosDelivery: PedidoActivo[];
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

export function usePedidosActivos(sedeId: string | null) {
  const { currentUser, isHydrated } = usePOSStore();
  const token = currentUser?.token;

  const [state, setState] = useState<UsePedidosActivosState>({
    pedidosLlevar: [],
    pedidosDelivery: [],
    loading: false,
    error: null,
    lastUpdated: null,
  });

  const getHeaders = useCallback(
    () => ({
      Authorization: `Bearer ${token || ""}`,
      "Content-Type": "application/json",
    }),
    [token]
  );

  const calcularTiempoTranscurrido = (horaCreacion: string): number => {
    const creado = new Date(horaCreacion);
    const ahora = new Date();
    return Math.floor((ahora.getTime() - creado.getTime()) / 60000);
  };

  const mapearEstado = (estadoBackend: string): PedidoActivoStatus => {
    switch (estadoBackend) {
      case "ENTREGADO":
        return "ENTREGADO";
      case "PENDIENTE":
        return "PENDIENTE";
      default:
        return "EN_PREPARACION";
    }
  };

  const fetchPedidosActivos = useCallback(async () => {
    if (!isHydrated || !token || !sedeId) {
      setState(prev => ({ ...prev, pedidosLlevar: [], pedidosDelivery: [] }));
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      // Endpoint dedicado de pedidos activos por sede
      const url = `${API_URL}/pedidos/sede/${sedeId}/activos`;
      
      const response = await fetch(url, {
        headers: getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${await response.text()}`);
      }

      const data: any[] = await response.json();

      // Filtrar solo LLEVAR y DELIVERY vigentes para mostrador
      const pedidosFiltrados = data.filter(
        (p) =>
          (p.tipo === "LLEVAR" || p.tipo === "DELIVERY") &&
          p.estado !== "PAGADO" &&
          p.estado !== "ANULADO"
      );

      const pedidosMapeados: PedidoActivo[] = pedidosFiltrados.map((p) => ({
        id: p.id,
        codigo: p.codigo,
        tipo: p.tipo as "LLEVAR" | "DELIVERY",
        estado: mapearEstado(p.estado),
        clienteNombre: p.clienteNombre,
        clienteTelefono: p.clienteTelefono,
        clienteDireccion: p.clienteDireccion,
        subtotal: p.subtotal,
        descuento: p.descuento,
        total: p.total,
        notas: p.notas,
        horaCreacion: p.horaCreacion,
        horaEstimada: p.horaEstimada,
        items: Array.isArray(p.items) ? p.items.filter((item) => !item.anulado) : [],
        mozoNombre: p.mozoNombre || "Sin asignar",
        tiempoTranscurridoMinutos: calcularTiempoTranscurrido(p.horaCreacion),
      }));

      const llevar = pedidosMapeados.filter((p) => p.tipo === "LLEVAR");
      const delivery = pedidosMapeados.filter((p) => p.tipo === "DELIVERY");

      setState({
        pedidosLlevar: llevar,
        pedidosDelivery: delivery,
        loading: false,
        error: null,
        lastUpdated: new Date(),
      });
    } catch (err: any) {
      // Silenciar errores de red (backend no disponible) en modo desarrollo
      const isNetworkError = err.message?.includes('Failed to fetch') || 
                            err.message?.includes('NetworkError');
      
      if (!isNetworkError) {
        console.error("Error fetching pedidos activos:", err);
      }
      
      setState(prev => ({
        ...prev,
        loading: false,
        error: isNetworkError ? "Sin conexión con el servidor" : (err.message || "Error al cargar pedidos"),
      }));
    }
  }, [getHeaders, isHydrated, sedeId, token]);

  // Auto-refresh cada 30 segundos
  useEffect(() => {
    if (!sedeId) return;

    fetchPedidosActivos();

    const interval = setInterval(() => {
      fetchPedidosActivos();
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchPedidosActivos, sedeId]);

  const totalActivos = state.pedidosLlevar.length + state.pedidosDelivery.length;

  return {
    ...state,
    totalActivos,
    refetch: fetchPedidosActivos,
  };
}
