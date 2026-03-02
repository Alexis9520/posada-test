"use client";

import { useCallback, useState } from "react";
import { usePOSStore } from "@/lib/store";
import { API_URL } from "@/lib/config";

export type PedidoHistorialEstado = "PAGADO" | "ANULADO";

export interface PedidoHistorial {
  id: string;
  codigo: string;
  tipo: "LLEVAR" | "DELIVERY";
  estado: PedidoHistorialEstado;
  clienteNombre?: string | null;
  clienteTelefono?: string | null;
  clienteDireccion?: string | null;
  subtotal: number;
  descuento: number;
  total: number;
  notas?: string | null;
  horaCreacion: string;
  metodoPago?: string | null;
  items: Array<{
    id: string;
    productoId: string | null;
    productoNombre: string;
    cantidad: number;
    subtotal: number;
    estadoCocina?: string;
  }>;
  mozoNombre: string;
}

interface UsePedidosHistorialState {
  historialLlevar: PedidoHistorial[];
  historialDelivery: PedidoHistorial[];
  loading: boolean;
  error: string | null;
}

export function usePedidosHistorial() {
  const { currentUser, isHydrated } = usePOSStore();
  const token = currentUser?.token;

  const [state, setState] = useState<UsePedidosHistorialState>({
    historialLlevar: [],
    historialDelivery: [],
    loading: false,
    error: null,
  });

  const fetchHistorial = useCallback(
    async (sedeId: string) => {
      if (!isHydrated || !token || !sedeId) return;

      setState((prev) => ({ ...prev, loading: true, error: null }));

      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      try {
        // El endpoint pendientes-pago devuelve pedidos en todos los estados
        // (PENDIENTE, ENTREGADO, PAGADO, ANULADO). Filtramos PAGADO y ANULADO
        // del tipo LLEVAR o DELIVERY para construir el historial del dia.
        const response = await fetch(
          `${API_URL}/pedidos/sede/${sedeId}/pendientes-pago`,
          { headers }
        );

        if (!response.ok) {
          throw new Error(`Error al obtener pedidos: ${response.status}`);
        }

        const raw: any[] = await response.json();

        const historial: PedidoHistorial[] = raw
          .filter(
            (p) =>
              (p.tipo === "LLEVAR" || p.tipo === "DELIVERY") &&
              (p.estado === "PAGADO" || p.estado === "ANULADO")
          )
          .map((p) => ({
            id: p.id,
            codigo: p.codigo ?? "",
            tipo: p.tipo as "LLEVAR" | "DELIVERY",
            estado: p.estado as PedidoHistorialEstado,
            clienteNombre: p.clienteNombre ?? null,
            clienteTelefono: p.clienteTelefono ?? null,
            clienteDireccion: p.clienteDireccion ?? null,
            subtotal: Number(p.subtotal ?? 0),
            descuento: Number(p.descuento ?? 0),
            total: Number(p.total ?? 0),
            notas: p.notas ?? p.motivoAnulacion ?? null,
            horaCreacion: p.horaCreacion ?? new Date().toISOString(),
            metodoPago: p.metodoPago ?? null,
            items: Array.isArray(p.items) ? p.items.filter((item) => !item.anulado) : [],
            mozoNombre: p.mozoNombre ?? "",
          }));

        // Ordenar por mas reciente primero
        historial.sort(
          (a, b) =>
            new Date(b.horaCreacion).getTime() -
            new Date(a.horaCreacion).getTime()
        );

        const llevar = historial.filter((p) => p.tipo === "LLEVAR");
        const delivery = historial.filter((p) => p.tipo === "DELIVERY");

        setState({
          historialLlevar: llevar,
          historialDelivery: delivery,
          loading: false,
          error: null,
        });
      } catch (err: any) {
        setState((prev) => ({
          ...prev,
          loading: false,
          error: err.message || "Error al cargar historial",
        }));
      }
    },
    [isHydrated, token]
  );

  return { ...state, fetchHistorial };
}
