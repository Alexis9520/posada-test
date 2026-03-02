import { apiFetch } from "@/lib/api/http";
import type {
  AddMenuItemRequest,
  BatchAddMenuItemsRequest,
  CreateMenuFromPlantillaRequest,
  CreateMenuRequest,
  MenuResponse,
  ReordenarItemsRequest,
  UpdateDisponibleRequest,
  UpdatePrecioEspecialRequest,
} from "@/lib/types/menus";

export const menusApi = {
  listBySede: (token: string, sedeId: string) =>
    apiFetch<MenuResponse[]>(`/menus/sede/${sedeId}`, { token }),

  listHistorial: (token: string, sedeId: string, desde: string, hasta: string) =>
    apiFetch<MenuResponse[]>(`/menus/sede/${sedeId}/historial?desde=${desde}&hasta=${hasta}`, { token }),

  getById: (token: string, id: string) => apiFetch<MenuResponse>(`/menus/${id}`, { token }),

  create: (token: string, payload: CreateMenuRequest) =>
    apiFetch<MenuResponse>(`/menus`, { method: "POST", token, body: JSON.stringify(payload) }),

  update: (
    token: string,
    id: string,
    params: { nombre?: string; fechaInicio?: string; fechaFin?: string; horaInicio?: string; horaFin?: string }
  ) => {
    const qs = new URLSearchParams();
    if (params.nombre) qs.set("nombre", params.nombre);
    if (params.fechaInicio) qs.set("fechaInicio", params.fechaInicio);
    if (params.fechaFin) qs.set("fechaFin", params.fechaFin);
    if (params.horaInicio) qs.set("horaInicio", params.horaInicio);
    if (params.horaFin) qs.set("horaFin", params.horaFin);
    return apiFetch<MenuResponse>(`/menus/${id}?${qs.toString()}`, { method: "PUT", token });
  },

  delete: (token: string, id: string) => apiFetch<{ message: string }>(`/menus/${id}`, { method: "DELETE", token }),

  publicar: (token: string, id: string) => apiFetch<MenuResponse>(`/menus/${id}/publicar`, { method: "POST", token }),

  finalizar: (token: string, id: string) => apiFetch<MenuResponse>(`/menus/${id}/finalizar`, { method: "POST", token }),

  clonar: (token: string, id: string, nuevaFecha: string) =>
    apiFetch<MenuResponse>(`/menus/${id}/clonar?nuevaFecha=${nuevaFecha}`, { method: "POST", token }),

  addItem: (token: string, menuId: string, payload: AddMenuItemRequest) =>
    apiFetch<MenuResponse>(`/menus/${menuId}/items`, { method: "POST", token, body: JSON.stringify(payload) }),

  deleteItem: (token: string, menuId: string, itemId: string) =>
    apiFetch<MenuResponse>(`/menus/${menuId}/items/${itemId}`, { method: "DELETE", token }),

  createFromPlantilla: (token: string, payload: CreateMenuFromPlantillaRequest) =>
    apiFetch<MenuResponse>(`/menus/desde-plantilla`, { method: "POST", token, body: JSON.stringify(payload) }),

  // ==================== MÉTODOS PARA DRAG & DROP ====================

  addItemsBatch: (token: string, menuId: string, payload: BatchAddMenuItemsRequest) =>
    apiFetch<MenuResponse>(`/menus/${menuId}/items/batch`, { method: "POST", token, body: JSON.stringify(payload) }),

  updateItemDisponible: (token: string, menuId: string, itemId: string, payload: UpdateDisponibleRequest) =>
    apiFetch<MenuResponse>(`/menus/${menuId}/items/${itemId}/disponible`, { method: "PATCH", token, body: JSON.stringify(payload) }),

  updateItemPrecioEspecial: (token: string, menuId: string, itemId: string, payload: UpdatePrecioEspecialRequest) =>
    apiFetch<MenuResponse>(`/menus/${menuId}/items/${itemId}/precio-especial`, { method: "PATCH", token, body: JSON.stringify(payload) }),

  reordenarItems: (token: string, menuId: string, payload: ReordenarItemsRequest) =>
    apiFetch<MenuResponse>(`/menus/${menuId}/items/reordenar`, { method: "PUT", token, body: JSON.stringify(payload) }),
};
