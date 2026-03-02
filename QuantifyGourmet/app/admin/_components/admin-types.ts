export type SedeTipo = "RESTAURANTE" | "POLLERIA" | "DELIVERY_HUB";

export interface Sede {
  id: string;
  nombre: string;
  tipo: SedeTipo;
  direccion?: string;
  telefono?: string;
  activo: boolean;
  createdAt?: string;
}

export interface SedeFormData {
  nombre: string;
  tipo: SedeTipo;
  direccion: string;
  telefono: string;
}

export type UserRole = "ADMIN_SISTEMA" | "ADMIN_SEDE" | "CAJA" | "MOZO" | "COCINERO";
export type UserAccountStatus = "ACTIVO" | "SUSPENDIDO" | "INACTIVO";
export type UserStatusFilter = UserAccountStatus | "TODOS";

export interface Usuario {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
  rol: UserRole;
  sedeId?: string;
  sedeNombre?: string;
  activo: boolean;
  estadoCuenta?: UserAccountStatus;
  estadoMotivo?: string;
  estadoActualizadoAt?: string;
  ultimoAcceso?: string;
  createdAt?: string;
}

export interface UsuarioFormData {
  dni: string;
  password: string;
  nombres: string;
  apellidos: string;
  rol: UserRole;
  sedeId: string;
}

export interface RestaurantInfo {
  nombreComercial: string;
  ruc: string;
  telefono: string;
  direccionLegal: string;
}

export interface PrintSettings {
  impresoraCocina: string;
  impresoraBarra: string;
}

export interface SystemSettings {
  alertaSonido: boolean;
  moneda: string;
  idioma: string;
}
