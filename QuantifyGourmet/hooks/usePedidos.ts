"use client";

import { useCallback, useState } from "react";
import { usePOSStore } from "@/lib/store";
import { toast } from "react-hot-toast";
import { AddPedidoItemsRequest, CreatePedidoRequest, PedidoResponse } from "@/app/tables/types/pedido";
import { API_URL } from "@/lib/config";


interface UsePedidosState {
  loading: boolean;
  error: string | null;
}

interface CreatePedidoResult {
  pedido: PedidoResponse | null;
  enviadoCocina: boolean;
}

export function usePedidos() {
  const { currentUser, isHydrated } = usePOSStore();
  const token = currentUser?.token;
  const [state, setState] = useState<UsePedidosState>({
    loading: false,
    error: null,
  });

  const getHeaders = useCallback(
    () => ({
      Authorization: `Bearer ${token || ""}`,
      "Content-Type": "application/json",
    }),
    [token]
  );

  const createPedido = useCallback(
    async (request: CreatePedidoRequest): Promise<CreatePedidoResult> => {
      if (!isHydrated || !token) {
        const message = "Sesión no disponible. Inicia sesión nuevamente.";
        toast.error(message);
        throw new Error(message);
      }

      setState({ loading: true, error: null });

      try {
        const response = await fetch(`${API_URL}/pedidos`, {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify(request),
        });

        if (!response.ok) {
          let message = `Error ${response.status}`;
          try {
            const errorData = await response.json();
            message = errorData?.message || errorData?.error || message;
          } catch {
            message = await response.text();
          }
          throw new Error(message || `Error ${response.status}`);
        }

        const pedido: PedidoResponse = await response.json();
        const enviadoCocina = true;

        setState({ loading: false, error: null });
        return { pedido, enviadoCocina };
      } catch (err: any) {
        const message = err?.message || "Error al crear el pedido";
        setState({ loading: false, error: message });
        throw new Error(message);
      }
    },
    [getHeaders, isHydrated, token]
  );

  const addItemsToPedido = useCallback(
    async (pedidoId: string, request: AddPedidoItemsRequest): Promise<CreatePedidoResult> => {
      if (!isHydrated || !token) {
        const message = "Sesión no disponible. Inicia sesión nuevamente.";
        toast.error(message);
        throw new Error(message);
      }

      setState({ loading: true, error: null });

      try {
        const response = await fetch(`${API_URL}/pedidos/${pedidoId}/items`, {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify(request),
        });

        if (!response.ok) {
          let message = `Error ${response.status}`;
          try {
            const errorData = await response.json();
            message = errorData?.message || errorData?.error || message;
          } catch {
            message = await response.text();
          }
          throw new Error(message || `Error ${response.status}`);
        }

        const pedido: PedidoResponse = await response.json();
        setState({ loading: false, error: null });
        return { pedido, enviadoCocina: true };
      } catch (err: any) {
        const message = err?.message || "Error al agregar platos";
        setState({ loading: false, error: message });
        throw new Error(message);
      }
    },
    [getHeaders, isHydrated, token]
  );

  return {
    loading: state.loading,
    error: state.error,
    createPedido,
    addItemsToPedido,
  };
}
