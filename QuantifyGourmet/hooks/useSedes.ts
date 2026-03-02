"use client";

import { useState, useEffect, useCallback } from "react";
import { usePOSStore } from "@/lib/store";
import { toast } from "react-hot-toast";
import { API_URL } from "@/lib/config";


export interface Sede {
  id: string;
  nombre: string;
  tipo: "POLLERIA" | "RESTAURANTE";
  direccion?: string;
  telefono?: string;
  activo: boolean;
  createdAt: string;
}

export function useSedes() {
  const { currentUser, isHydrated } = usePOSStore();
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const token = currentUser?.token || (typeof window !== "undefined" ? localStorage.getItem("auth_token") || undefined : undefined);

  const getHeaders = useCallback(() => ({
    "Authorization": `Bearer ${token || ""}`,
    "Content-Type": "application/json",
  }), [token]);

  // Obtener todas las sedes
  const fetchSedes = useCallback(async () => {
    // Esperar a que se hidrate el store
    if (!isHydrated) return;
    
    if (!token) {
      setSedes([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/sedes`, {
        headers: getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${await response.text()}`);
      }

      const data: Sede[] = await response.json();
      // Solo sedes activas
      const activeSedes = data.filter(s => s.activo);
      setSedes(activeSedes);
    } catch (err: any) {
      setError(err.message);
      toast.error("Error al cargar sedes: " + err.message);
    } finally {
      setLoading(false);
    }
  }, [token, getHeaders, isHydrated]);

  // Cargar sedes al iniciar
  useEffect(() => {
    fetchSedes();
  }, [fetchSedes]);

  return {
    sedes,
    loading,
    error,
    fetchSedes,
  };
}
