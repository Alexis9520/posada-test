"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_URL } from "@/lib/config";
import { usePOSStore } from "@/lib/store";
import { useWebSocket, type WebSocketTopic } from "@/hooks/useWebSocket";
import type {
  PedidoOperativoActividadResponse,
  PedidoOperativoUpdatedEvent,
} from "@/app/tables/types/pedido";

interface UsePedidosOperativosState {
  pedidosMesa: PedidoOperativoActividadResponse[];
  pedidosLlevar: PedidoOperativoActividadResponse[];
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

interface FetchOptions {
  silent?: boolean;
}

const POLLING_INTERVAL_MS = 30000;

export function usePedidosOperativos(sedeId: string | null) {
  const { currentUser, isHydrated } = usePOSStore();
  const token = currentUser?.token;

  const [state, setState] = useState<UsePedidosOperativosState>({
    pedidosMesa: [],
    pedidosLlevar: [],
    loading: false,
    error: null,
    lastUpdated: null,
  });
  const isFetchingRef = useRef(false);
  const pendingSilentRefetchRef = useRef(false);
  const wsRefreshDebounceRef = useRef<number | null>(null);

  const getHeaders = useCallback(
    () => ({
      Authorization: `Bearer ${token || ""}`,
      "Content-Type": "application/json",
    }),
    [token]
  );

  const fetchPedidosOperativos = useCallback(
    async (options?: FetchOptions) => {
      const isSilent = options?.silent === true;

      if (!isHydrated || !token || !sedeId) {
        setState((prev) => ({ ...prev, pedidosMesa: [], pedidosLlevar: [], loading: false }));
        return;
      }

      if (!isSilent) {
        setState((prev) => ({ ...prev, loading: true, error: null }));
      }

      if (isFetchingRef.current) {
        if (isSilent) {
          pendingSilentRefetchRef.current = true;
        }
        return;
      }

      isFetchingRef.current = true;

      try {
        const query = new URLSearchParams({
          tipos: "MESA,LLEVAR",
          onlyActive: "true",
          order: "ASC",
        });

        const response = await fetch(`${API_URL}/pedidos/sede/${sedeId}/operativos/actividades?${query.toString()}`, {
          headers: getHeaders(),
        });

        if (!response.ok) {
          throw new Error(`Error ${response.status}: ${await response.text()}`);
        }

        const data = (await response.json()) as PedidoOperativoActividadResponse[];

        const pedidosMesa = data.filter((actividad) => actividad.tipoPedido === "MESA");
        const pedidosLlevar = data.filter((actividad) => actividad.tipoPedido === "LLEVAR");

        setState((prev) => ({
          ...prev,
          pedidosMesa,
          pedidosLlevar,
          loading: false,
          error: null,
          lastUpdated: new Date(),
        }));
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Error al cargar cola operativa";
        setState((prev) => ({
          ...prev,
          loading: false,
          error: message,
        }));
      } finally {
        isFetchingRef.current = false;
        if (pendingSilentRefetchRef.current) {
          pendingSilentRefetchRef.current = false;
          void fetchPedidosOperativos({ silent: true });
        }
      }
    },
    [getHeaders, isHydrated, sedeId, token]
  );

  const scheduleWsRefresh = useCallback(() => {
    if (wsRefreshDebounceRef.current !== null) {
      window.clearTimeout(wsRefreshDebounceRef.current);
    }

    wsRefreshDebounceRef.current = window.setTimeout(() => {
      void fetchPedidosOperativos({ silent: true });
      wsRefreshDebounceRef.current = null;
    }, 250);
  }, [fetchPedidosOperativos]);

  const handleWsMessage = useCallback(
    (topic: WebSocketTopic, payload: unknown) => {
      if (topic !== "pedido:operativo_updated") {
        return;
      }

      const event = payload as PedidoOperativoUpdatedEvent;
      if (event.requiresRefresh !== false) {
        scheduleWsRefresh();
      }
    },
    [scheduleWsRefresh]
  );

  const { connected: wsConnected, error: wsError } = useWebSocket({
    sedeId,
    onMessage: handleWsMessage,
    enabled: isHydrated && !!sedeId && !!token,
  });

  useEffect(() => {
    if (!sedeId) {
      return;
    }

    void fetchPedidosOperativos();
    const intervalId = window.setInterval(() => {
      void fetchPedidosOperativos({ silent: true });
    }, POLLING_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [fetchPedidosOperativos, sedeId]);

  useEffect(() => {
    return () => {
      if (wsRefreshDebounceRef.current !== null) {
        window.clearTimeout(wsRefreshDebounceRef.current);
      }
    };
  }, []);

  return {
    ...state,
    totalOperativos: state.pedidosMesa.length + state.pedidosLlevar.length,
    wsConnected,
    wsError,
    refetch: fetchPedidosOperativos,
  };
}
