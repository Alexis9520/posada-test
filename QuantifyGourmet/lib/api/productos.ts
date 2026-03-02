import { apiFetch } from "@/lib/api/http";
import type { ProductoResponse, CreateProductoRequest, UpdateProductoRequest } from "@/lib/types/productos";

export const productosApi = {
  listAll: (token: string) =>
    apiFetch<unknown>("/productos?size=1000", { token }),

  listBySede: (token: string, sedeId: string) =>
    apiFetch<ProductoResponse[]>(`/productos/sede-cocina/${sedeId}`, { token }),

  listByCategoria: (token: string, categoria: string) =>
    apiFetch<ProductoResponse[]>(`/productos/categoria/${categoria}`, { token }),

  search: (token: string, params: {
    nombre?: string;
    categoria?: string;
    tipo?: string;
    sedeCocinaId?: string;
    page?: number;
    size?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params.nombre) qs.set("nombre", params.nombre);
    if (params.categoria) qs.set("categoria", params.categoria);
    if (params.tipo) qs.set("tipo", params.tipo);
    if (params.sedeCocinaId) qs.set("sedeCocinaId", params.sedeCocinaId);
    qs.set("page", String(params.page ?? 0));
    qs.set("size", String(params.size ?? 20));
    return apiFetch<{ content: ProductoResponse[]; totalElements: number }>(`/productos?${qs.toString()}`, { token });
  },

  resumen: (token: string, params: {
    nombre?: string;
    tipo?: string;
    sedeCocinaId?: string;
    activo?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params.nombre) qs.set("nombre", params.nombre);
    if (params.tipo) qs.set("tipo", params.tipo);
    if (params.sedeCocinaId) qs.set("sedeCocinaId", params.sedeCocinaId);
    if (params.activo !== undefined) qs.set("activo", String(params.activo));
    return apiFetch<{
      total: number;
      activos: number;
      inactivos: number;
      categorias: Array<{ categoria: string; total: number; activos: number; inactivos: number }>;
    }>(`/productos/resumen?${qs.toString()}`, { token });
  },

  getById: (token: string, id: string) =>
    apiFetch<ProductoResponse>(`/productos/${id}`, { token }),

  create: (token: string, payload: CreateProductoRequest) =>
    apiFetch<ProductoResponse>("/productos", { method: "POST", token, body: JSON.stringify(payload) }),

  update: (token: string, id: string, payload: UpdateProductoRequest) =>
    apiFetch<ProductoResponse>(`/productos/${id}`, { method: "PUT", token, body: JSON.stringify(payload) }),

  updatePrecio: (token: string, id: string, payload: { precio: number; motivoCambio?: string }) =>
    apiFetch<ProductoResponse>(`/productos/${id}/precio`, { method: "PATCH", token, body: JSON.stringify(payload) }),

  delete: (token: string, id: string) =>
    apiFetch<{ message: string }>(`/productos/${id}`, { method: "DELETE", token }),

  reactivar: (token: string, id: string) =>
    apiFetch<ProductoResponse>(`/productos/${id}/reactivar`, { method: "PATCH", token }),
};
