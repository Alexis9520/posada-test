import { API_URL } from "@/lib/config";
import type { MenuResponse } from "@/lib/types/menus";

export interface PublicSedeInfo {
  id: string;
  nombre: string;
  tipo: "POLLERIA" | "RESTAURANTE";
  direccion?: string;
  telefono?: string;
}

export interface PublicSedeMenuStatus extends PublicSedeInfo {
  estadoMenuDia: "ACTIVO" | "SIN_MENU";
}

export interface PublicSedesResponse {
  fecha: string;
  sedes: PublicSedeMenuStatus[];
}

export interface PublicMenuResponse {
  menu: MenuResponse | null;
  sede: PublicSedeInfo;
  fecha: string;
}

type BackendSedeResponse = {
  id: string;
  nombre: string;
  tipo: "POLLERIA" | "RESTAURANTE";
  direccion?: string | null;
  telefono?: string | null;
};

type BackendPublicSedesResponse = {
  fecha: string;
  sedes: Array<BackendSedeResponse & { estadoMenuDia: "ACTIVO" | "SIN_MENU" }>;
};

type BackendPublicMenuResponse = {
  fecha: string;
  sede: BackendSedeResponse;
  menu: MenuResponse | null;
};

async function parseResponse<T>(response: Response, fallbackMessage: string): Promise<T> {
  if (!response.ok) {
    const raw = await response.text().catch(() => "");
    throw new Error(raw || `${fallbackMessage} (HTTP ${response.status})`);
  }

  return (await response.json()) as T;
}

function normalizeSede(sede: BackendSedeResponse): PublicSedeInfo {
  return {
    id: sede.id,
    nombre: sede.nombre,
    tipo: sede.tipo,
    direccion: sede.direccion ?? undefined,
    telefono: sede.telefono ?? undefined,
  };
}

function currentDateYmd() {
  return new Date().toISOString().split("T")[0];
}

export const publicMenusApi = {
  getSedes: async (): Promise<PublicSedesResponse> => {
    const response = await fetch(`${API_URL}/public/menus/sedes`);
    const payload = await parseResponse<BackendPublicSedesResponse>(
      response,
      "No se pudieron cargar las sedes activas."
    );

    return {
      fecha: payload.fecha ?? currentDateYmd(),
      sedes: payload.sedes.map((sede) => ({
        ...normalizeSede(sede),
        estadoMenuDia: sede.estadoMenuDia,
      })),
    };
  },

  getActiveMenu: async (sedeId: string): Promise<PublicMenuResponse> => {
    const response = await fetch(`${API_URL}/public/menus/sede/${sedeId}/activo`);
    const payload = await parseResponse<BackendPublicMenuResponse>(
      response,
      "No se pudo cargar el menu activo de la sede."
    );

    return {
      menu: payload.menu,
      sede: normalizeSede(payload.sede),
      fecha: payload.fecha ?? currentDateYmd(),
    };
  },
};
