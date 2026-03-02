import { apiFetch } from "@/lib/api/http";

export type MenuPlantillaSummaryResponse = {
  id: string;
  nombre: string;
  descripcion: string | null;
  sedeId: string;
  sedeNombre: string;
  cantidadItems: number;
  createdAt: string | null;
};

export type MenuPlantillaItemResponse = {
  id: string;
  productoId: string;
  productoNombre: string;
  productoCategoria?: string | null;
  precioBase: number | null;
  seccion: string | null;
  ordenVisual: number;
  imagenUrl: string | null;
};

export type MenuPlantillaResponse = {
  id: string;
  nombre: string;
  descripcion: string | null;
  sedeId: string;
  sedeNombre: string;
  items: MenuPlantillaItemResponse[];
  createdAt: string | null;
  creadoPorNombre: string | null;
};

export type CreateMenuPlantillaRequest = {
  nombre: string;
  descripcion?: string | null;
  sedeId: string;
};

export type UpdateMenuPlantillaRequest = {
  nombre: string;
  descripcion?: string | null;
};

export type AddMenuPlantillaItemRequest = {
  productoId: string;
  seccion?: string | null;
  ordenVisual?: number;
};

export type UpdateMenuPlantillaItemRequest = {
  seccion?: string | null;
  ordenVisual?: number;
};

export const plantillasApi = {
  listAll: (token: string) => apiFetch<MenuPlantillaSummaryResponse[]>(`/menu-plantillas`, { token }),
  listBySede: (token: string, sedeId: string) => apiFetch<MenuPlantillaSummaryResponse[]>(`/menu-plantillas/sede/${sedeId}`, { token }),
  getById: (token: string, id: string) => apiFetch<MenuPlantillaResponse>(`/menu-plantillas/${id}`, { token }),
  create: (token: string, payload: CreateMenuPlantillaRequest) =>
    apiFetch<MenuPlantillaResponse>(`/menu-plantillas`, { method: "POST", token, body: JSON.stringify(payload) }),
  update: (token: string, id: string, payload: UpdateMenuPlantillaRequest) =>
    apiFetch<MenuPlantillaResponse>(`/menu-plantillas/${id}`, { method: "PUT", token, body: JSON.stringify(payload) }),
  delete: (token: string, id: string) => apiFetch<{ message: string }>(`/menu-plantillas/${id}`, { method: "DELETE", token }),
  addItem: (token: string, id: string, payload: AddMenuPlantillaItemRequest) =>
    apiFetch<MenuPlantillaResponse>(`/menu-plantillas/${id}/items`, { method: "POST", token, body: JSON.stringify(payload) }),
  removeItem: (token: string, id: string, itemId: string) =>
    apiFetch<MenuPlantillaResponse>(`/menu-plantillas/${id}/items/${itemId}`, { method: "DELETE", token }),
  updateItem: (token: string, id: string, itemId: string, payload: UpdateMenuPlantillaItemRequest) =>
    apiFetch<MenuPlantillaResponse>(`/menu-plantillas/${id}/items/${itemId}`, { method: "PUT", token, body: JSON.stringify(payload) }),
};
