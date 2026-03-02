"use client";

import { useState, useCallback, useRef } from "react";
import { usePOSStore } from "@/lib/store";
import { toast } from "react-hot-toast";
import { API_URL } from "@/lib/config";


export type Categoria = 
  | "POLLOS" 
  | "PARRILLAS" 
  | "CHAUFAS" 
  | "SEGUNDOS" 
  | "SOPAS" 
  | "LICORES" 
  | "GASEOSAS" 
  | "REFRESCOS" 
  | "COMBOS" 
  | "MATES"
  | "EXTRAS";

export type TipoProducto = "ELABORADO" | "BEBIDA" | "COMBO";

export interface Producto {
  id: string;
  nombre: string;
  descripcion?: string;
  codigo?: string;
  sedeCocinaId?: string;
  sedeCocinaNombre?: string;
  categoria: Categoria;
  tipo: TipoProducto;
  precioVenta: number;
  imagenUrl?: string;
  activo: boolean;
  esExtraSugerible?: boolean;
  createdAt?: string;
}

export interface PaginatedResponse {
  content: Producto[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface HistoricoPrecio {
  id: string;
  precio: number;
  fechaInicio: string;
  fechaFin?: string;
  motivoCambio?: string;
  usuarioNombre?: string;
}

export interface ResumenCategoriaProductos {
  categoria: Categoria;
  total: number;
  activos: number;
  inactivos: number;
}

export interface ResumenProductos {
  total: number;
  activos: number;
  inactivos: number;
  categorias: ResumenCategoriaProductos[];
}

const CATEGORIAS: Categoria[] = [
  "POLLOS",
  "PARRILLAS",
  "CHAUFAS",
  "SEGUNDOS",
  "SOPAS",
  "LICORES",
  "GASEOSAS",
  "REFRESCOS",
  "COMBOS",
  "MATES",
  "EXTRAS",
];

const emptyResumen = (): ResumenProductos => ({
  total: 0,
  activos: 0,
  inactivos: 0,
  categorias: CATEGORIAS.map((categoria) => ({
    categoria,
    total: 0,
    activos: 0,
    inactivos: 0,
  })),
});

export function useProductos() {
  const { currentUser } = usePOSStore();
  const [productos, setProductos] = useState<Producto[]>([]);
  const [historicoPrecios, setHistoricoPrecios] = useState<HistoricoPrecio[]>([]);
  const [historicoLoading, setHistoricoLoading] = useState(false);
  const [historicoError, setHistoricoError] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resumenLoading, setResumenLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumenProductos, setResumenProductos] = useState<ResumenProductos>(emptyResumen());
  const [pagination, setPagination] = useState({
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0,
    last: true,
  });
  const lastFetchParamsRef = useRef<{
    nombre?: string;
    categoria?: string;
    tipo?: string;
    sedeCocinaId?: string;
    activo?: boolean | null;
    page?: number;
    size?: number;
  }>({ page: 0, size: 20 });

  const getHeaders = useCallback(() => ({
    "Authorization": `Bearer ${currentUser?.token || ""}`,
    "Content-Type": "application/json",
  }), [currentUser?.token]);

  const fetchProductos = useCallback(async (params?: {
    nombre?: string;
    categoria?: string;
    tipo?: string;
    sedeCocinaId?: string;
    activo?: boolean | null;
    page?: number;
    size?: number;
  }) => {
    if (!currentUser?.token) return;
    
    setLoading(true);
    setError(null);
    
    try {
      setIsInitialized(true);
      
      // Usar params directamente o valores por defecto, NO dependencias del estado
      const mergedParams = {
        nombre: params?.nombre,
        categoria: params?.categoria,
        tipo: params?.tipo,
        sedeCocinaId: params?.sedeCocinaId,
        activo: params?.activo,
        page: params?.page ?? 0,
        size: params?.size ?? 20,
      };
      lastFetchParamsRef.current = mergedParams;

      const queryParams = new URLSearchParams();
      if (mergedParams.nombre) queryParams.append("nombre", mergedParams.nombre);
      if (mergedParams.categoria) queryParams.append("categoria", mergedParams.categoria);
      if (mergedParams.tipo) queryParams.append("tipo", mergedParams.tipo);
      if (mergedParams.sedeCocinaId) queryParams.append("sedeCocinaId", mergedParams.sedeCocinaId);
      if (mergedParams.activo !== undefined && mergedParams.activo !== null) queryParams.append("activo", String(mergedParams.activo));
      queryParams.append("page", String(mergedParams.page));
      queryParams.append("size", String(mergedParams.size));
      
      const response = await fetch(`${API_URL}/productos?${queryParams}`, {
        headers: getHeaders(),
      });
      
      if (!response.ok) throw new Error("Error al cargar productos");
      
      const data: PaginatedResponse = await response.json();
      setProductos(data.content);
      setPagination({
        page: data.pageNumber,
        size: data.pageSize,
        totalElements: data.totalElements,
        totalPages: data.totalPages,
        last: data.last,
      });
    } catch (err: any) {
      setError(err.message);
      setProductos([]);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [currentUser?.token, getHeaders]);

  const fetchResumenProductos = useCallback(async (params?: {
    nombre?: string;
    tipo?: string;
    sedeCocinaId?: string;
    activo?: boolean | null;
  }) => {
    if (!currentUser?.token) return;

    setResumenLoading(true);

    try {
      const queryParams = new URLSearchParams();
      if (params?.nombre) queryParams.append("nombre", params.nombre);
      if (params?.tipo) queryParams.append("tipo", params.tipo);
      if (params?.sedeCocinaId) queryParams.append("sedeCocinaId", params.sedeCocinaId);
      if (params?.activo !== undefined && params?.activo !== null) queryParams.append("activo", String(params.activo));

      const response = await fetch(`${API_URL}/productos/resumen?${queryParams}`, {
        headers: getHeaders(),
      });

      if (!response.ok) throw new Error("Error al cargar resumen de productos");

      const data: ResumenProductos = await response.json();
      const byCategoria = new Map(data.categorias.map((item) => [item.categoria, item]));

      setResumenProductos({
        total: data.total,
        activos: data.activos,
        inactivos: data.inactivos,
        categorias: CATEGORIAS.map((categoria) => {
          const item = byCategoria.get(categoria);
          return {
            categoria,
            total: item?.total || 0,
            activos: item?.activos || 0,
            inactivos: item?.inactivos || 0,
          };
        }),
      });
    } catch (err) {
      console.error("Error al cargar resumen de productos", err);
      setResumenProductos(emptyResumen());
    } finally {
      setResumenLoading(false);
    }
  }, [currentUser?.token, getHeaders]);

  const createProducto = useCallback(async (producto: Omit<Producto, "id">): Promise<boolean> => {
    if (!currentUser?.token) return false;
    
    try {
      const response = await fetch(`${API_URL}/productos`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(producto),
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(errorData || "Error al crear producto");
      }
      
      toast.success("Producto creado exitosamente");
      await fetchProductos(lastFetchParamsRef.current);
      return true;
    } catch (err: any) {
      toast.error(err.message);
      throw err;
    }
  }, [currentUser?.token, getHeaders, fetchProductos]);

  const updateProducto = useCallback(async (id: string, producto: Partial<Producto>): Promise<boolean> => {
    if (!currentUser?.token) return false;
    
    try {
      const response = await fetch(`${API_URL}/productos/${id}`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify(producto),
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(errorData || "Error al actualizar producto");
      }
      
      toast.success("Producto actualizado exitosamente");
      await fetchProductos(lastFetchParamsRef.current);
      return true;
    } catch (err: any) {
      toast.error(err.message);
      throw err;
    }
  }, [currentUser?.token, getHeaders, fetchProductos]);

  const updatePrecio = useCallback(async (id: string, nuevoPrecio: number, motivo?: string): Promise<boolean> => {
    if (!currentUser?.token) return false;

    try {
      const response = await fetch(`${API_URL}/productos/${id}/precio`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ nuevoPrecio, motivo }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(errorData || "Error al actualizar precio");
      }

      toast.success("Precio actualizado exitosamente");
      await fetchProductos(lastFetchParamsRef.current);
      return true;
    } catch (err: any) {
      toast.error(err.message);
      throw err;
    }
  }, [currentUser?.token, getHeaders, fetchProductos]);

  const deleteProducto = useCallback(async (id: string): Promise<boolean> => {
    if (!currentUser?.token) return false;

    try {
      const response = await fetch(`${API_URL}/productos/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      if (!response.ok) throw new Error("Error al eliminar producto");

      toast.success("Producto eliminado exitosamente");
      await fetchProductos(lastFetchParamsRef.current);
      return true;
    } catch (err: any) {
      toast.error(err.message);
      throw err;
    }
  }, [currentUser?.token, getHeaders, fetchProductos]);

  const reactivarProducto = useCallback(async (id: string): Promise<boolean> => {
    if (!currentUser?.token) return false;

    try {
      const response = await fetch(`${API_URL}/productos/${id}/reactivar`, {
        method: "PATCH",
        headers: getHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(errorData || "Error al reactivar producto");
      }

      toast.success("Producto reactivado exitosamente");
      await fetchProductos(lastFetchParamsRef.current);
      return true;
    } catch (err: any) {
      toast.error(err.message);
      throw err;
    }
  }, [currentUser?.token, getHeaders, fetchProductos]);

  const fetchHistoricoPrecios = useCallback(async (productoId: string): Promise<HistoricoPrecio[]> => {
    if (!currentUser?.token || !productoId) {
      setHistoricoPrecios([]);
      return [];
    }

    setHistoricoLoading(true);
    setHistoricoError(null);

    try {
      const response = await fetch(`${API_URL}/productos/${productoId}/historico-precios`, {
        headers: getHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(errorData || "Error al cargar histórico de precios");
      }

      const data = await response.json();
      const historicoMapeado: HistoricoPrecio[] = Array.isArray(data)
        ? data.map((item: any) => ({
            id: String(item.id),
            precio: Number(item.precio ?? 0),
            fechaInicio: String(item.fechaInicio ?? ""),
            fechaFin: item.fechaFin ? String(item.fechaFin) : undefined,
            motivoCambio: item.motivoCambio ? String(item.motivoCambio) : undefined,
            usuarioNombre: item.usuarioNombre ? String(item.usuarioNombre) : undefined,
          }))
        : [];

      setHistoricoPrecios(historicoMapeado);
      return historicoMapeado;
    } catch (err: any) {
      const message = err?.message || "Error al cargar histórico de precios";
      setHistoricoError(message);
      setHistoricoPrecios([]);
      toast.error(message);
      return [];
    } finally {
      setHistoricoLoading(false);
    }
  }, [currentUser?.token, getHeaders]);

  return {
    productos,
    historicoPrecios,
    historicoLoading,
    historicoError,
    loading,
    resumenLoading,
    error,
    isInitialized,
    pagination,
    resumenProductos,
    fetchProductos,
    fetchResumenProductos,
    createProducto,
    updateProducto,
    updatePrecio,
    deleteProducto,
    reactivarProducto,
    fetchHistoricoPrecios,
  };
}
