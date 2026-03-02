"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePOSStore } from "@/lib/store";
import { API_URL } from "@/lib/config";
import type {
  PedidoHistorialCompleto,
  PedidoHistorialDiarioResponse,
  PedidoHistorialResumen,
  FiltrosHistorial,
  TipoPedidoHistorial,
  EstadoPedidoHistorial,
  UseHistorialReturn,
} from "@/app/tables/types/historial";

const defaultFiltros: FiltrosHistorial = {
  tipos: ["MESA", "LLEVAR"], // Default según requerimiento
  estados: [], // Vacío = todos los estados
  busqueda: "",
};

export function useHistorialPedidos(sedeId: string | null): UseHistorialReturn {
  const { currentUser, isHydrated } = usePOSStore();
  const token = currentUser?.token;

  // Estado
  const [pedidos, setPedidos] = useState<PedidoHistorialCompleto[]>([]);
  const [resumen, setResumen] = useState<PedidoHistorialResumen | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filtros, setFiltros] = useState<FiltrosHistorial>(defaultFiltros);

  // Fetch data
  const fetchHistorial = useCallback(async () => {
    if (!isHydrated || !token || !sedeId) {
      setPedidos([]);
      setResumen(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Construir URL con parámetros
      const params = new URLSearchParams();

      // Fecha de hoy
      const hoy = new Date().toISOString().split("T")[0];
      params.append("fecha", hoy);

      // Tipos (si hay seleccionados específicos)
      if (filtros.tipos.length > 0 && filtros.tipos.length < 3) {
        filtros.tipos.forEach((tipo) => params.append("tipos", tipo));
      }

      // Estados (si hay seleccionados específicos)
      if (filtros.estados.length > 0 && filtros.estados.length < 6) {
        filtros.estados.forEach((estado) => params.append("estados", estado));
      }

      const url = `${API_URL}/pedidos/sede/${sedeId}/historial-diario?${params.toString()}`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${await response.text()}`);
      }

      const data: PedidoHistorialDiarioResponse = await response.json();
      setPedidos(data.pedidos);
      setResumen(data.resumen);
    } catch (err: any) {
      setError(err.message || "Error al cargar historial");
      setPedidos([]);
      setResumen(null);
    } finally {
      setLoading(false);
    }
  }, [isHydrated, token, sedeId, filtros.tipos, filtros.estados]);

  // Cargar al montar o cambiar sede
  useEffect(() => {
    fetchHistorial();
  }, [fetchHistorial]);

  // Filtrar por búsqueda (cliente)
  const pedidosFiltrados = useMemo(() => {
    if (!filtros.busqueda.trim()) return pedidos;

    const query = filtros.busqueda.toLowerCase().trim();
    return pedidos.filter(
      (p) =>
        p.codigo.toLowerCase().includes(query) ||
        (p.clienteNombre?.toLowerCase().includes(query) ?? false) ||
        (p.clienteTelefono?.includes(query) ?? false) ||
        (p.mesaNumero?.includes(query) ?? false)
    );
  }, [pedidos, filtros.busqueda]);

  // Acciones
  const setFiltroTipos = useCallback((tipos: TipoPedidoHistorial[]) => {
    setFiltros((prev) => ({ ...prev, tipos }));
  }, []);

  const setFiltroEstados = useCallback((estados: EstadoPedidoHistorial[]) => {
    setFiltros((prev) => ({ ...prev, estados }));
  }, []);

  const setBusqueda = useCallback((busqueda: string) => {
    setFiltros((prev) => ({ ...prev, busqueda }));
  }, []);

  const toggleTipo = useCallback((tipo: TipoPedidoHistorial) => {
    setFiltros((prev) => {
      const exists = prev.tipos.includes(tipo);
      const newTipos = exists
        ? prev.tipos.filter((t) => t !== tipo)
        : [...prev.tipos, tipo];
      return { ...prev, tipos: newTipos };
    });
  }, []);

  const toggleEstado = useCallback((estado: EstadoPedidoHistorial) => {
    setFiltros((prev) => {
      const exists = prev.estados.includes(estado);
      const newEstados = exists
        ? prev.estados.filter((e) => e !== estado)
        : [...prev.estados, estado];
      return { ...prev, estados: newEstados };
    });
  }, []);

  const limpiarFiltros = useCallback(() => {
    setFiltros(defaultFiltros);
  }, []);

  return {
    // Estado
    pedidos,
    pedidosFiltrados,
    resumen,
    loading,
    error,
    filtros,
    // Acciones
    refetch: fetchHistorial,
    setFiltroTipos,
    setFiltroEstados,
    setBusqueda,
    toggleTipo,
    toggleEstado,
    limpiarFiltros,
  };
}
