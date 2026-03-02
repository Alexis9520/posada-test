/**
 * Types para el módulo de Perfil de Usuario
 */

export interface UserProfile {
  id: string
  dni: string
  name: string
  email?: string
  phone?: string
  role: "admin" | "waiter" | "cashier" | "kitchen"
  backendRole?: string
  site: "polleria" | "restaurante"
  sedeId?: string
  sedeNombre?: string
  avatar?: string
  createdAt?: string
  lastLogin?: string
}

export interface ProfileStats {
  totalOrders?: number
  totalSales?: number
  sessionsCount?: number
  memberSince?: string
}

export interface ProfileFormData {
  name: string
  email: string
  phone: string
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export interface ProfileState {
  isEditing: boolean
  isLoading: boolean
  isUpdating: boolean
  error: string | null
  successMessage: string | null
}

export interface UsePerfilOptions {
  enableMock?: boolean
}
