"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePOSStore } from "@/lib/store";
import { MenuResponse } from "@/app/tables/types/menu";
import { toast } from "react-hot-toast";
import { API_URL } from "@/lib/config";


interface UseMenuActivoProps {
  sedeId: string | null;
}

interface MenuActivoState {
  menu: MenuResponse | null;
  loading: boolean;
  error: string | null;
  lastFetchedAt: number | null;
}

const CACHE_TTL_MS = 1000 * 60 * 2;

export function useMenuActivo({ sedeId }: UseMenuActivoProps) {
  const { currentUser, isHydrated } = usePOSStore();
  const token = currentUser?.token;
  const [state, setState] = useState<MenuActivoState>({
    menu: null,
    loading: false,
    error: null,
    lastFetchedAt: null,
  });

  const inFlight = useRef<Promise<MenuResponse | null> | null>(null);

  const getHeaders = useCallback(
    () => ({
      Authorization: `Bearer ${token || ""}`,
      "Content-Type": "application/json",
    }),
    [token]
  );

  const fetchMenuActivo = useCallback(
    async (force = false): Promise<MenuResponse | null> => {
      if (!isHydrated || !sedeId || !token) {
        setState((prev) => ({ ...prev, menu: null, error: null }));
        return null;
      }

      if (!force && state.lastFetchedAt) {
        const age = Date.now() - state.lastFetchedAt;
        if (age < CACHE_TTL_MS) {
          return state.menu;
        }
      }

      if (inFlight.current) {
        return inFlight.current;
      }

      setState((prev) => ({ ...prev, loading: true, error: null }));

      const promise = (async () => {
        try {
          const response = await fetch(`${API_URL}/menus/sede/${sedeId}/activo`, {
            headers: getHeaders(),
          });

          if (response.status === 204) {
            setState({
              menu: null,
              loading: false,
              error: null,
              lastFetchedAt: Date.now(),
            });
            return null;
          }

          if (!response.ok) {
            const errorText = await response.text();
            throw new Error(errorText || `Error ${response.status}`);
          }

          const data: MenuResponse = await response.json();
          setState({
            menu: data,
            loading: false,
            error: null,
            lastFetchedAt: Date.now(),
          });
          return data;
        } catch (err: any) {
          const message = err?.message || "Error al cargar el menú activo";
          setState({
            menu: null,
            loading: false,
            error: message,
            lastFetchedAt: Date.now(),
          });
          toast.error(message);
          return null;
        } finally {
          inFlight.current = null;
        }
      })();

      inFlight.current = promise;
      return promise;
    },
    [getHeaders, isHydrated, sedeId, state.lastFetchedAt, state.menu, token]
  );

  useEffect(() => {
    if (sedeId && token && isHydrated) {
      fetchMenuActivo(false);
    }
  }, [sedeId, token, isHydrated, fetchMenuActivo]);

  const menuItemsDisponibles = useMemo(() => {
    if (!state.menu) return [];
    return state.menu.items.filter((item) => item.disponible);
  }, [state.menu]);

  return {
    menu: state.menu,
    menuItemsDisponibles,
    loading: state.loading,
    error: state.error,
    refresh: () => fetchMenuActivo(true),
    fetchMenuActivo,
  };
}
