"use client"

import { useState, useCallback, useMemo } from "react"
import { usePOSStore } from "@/lib/store"
import type { UserProfile, ProfileStats, ProfileState, UsePerfilOptions } from "../types/perfil.types"


interface UsePerfilReturn extends ProfileState {
  // Datos
  user: UserProfile | null
  stats: ProfileStats
  
  // Acciones
  refreshUser: () => void
  updateProfile: (data: Partial<UserProfile>) => Promise<boolean>
  changePassword: (currentPass: string, newPass: string) => Promise<boolean>
  toggleEditing: () => void
  clearMessages: () => void
}

const mockStats: ProfileStats = {
  totalOrders: 156,
  totalSales: 24580.50,
  sessionsCount: 42,
  memberSince: "2024-01-15",
}

export function usePerfil(options: UsePerfilOptions = {}): UsePerfilReturn {
  const { enableMock = false } = options
  
  // Obtener usuario del store global
  const currentUser = usePOSStore((state) => state.currentUser)
  
  // Estado local
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  
  // Mapear usuario del store al formato de perfil
  const user: UserProfile | null = useMemo(() => {
    if (!currentUser) return null
    
    return {
      id: currentUser.id,
      dni: currentUser.dni,
      name: currentUser.name,
      role: currentUser.role,
      backendRole: currentUser.backendRole,
      site: currentUser.site,
      sedeId: currentUser.sedeId,
      // TODO: Estos campos vendrían de un endpoint específico de perfil
      email: undefined,
      phone: undefined,
      avatar: undefined,
      createdAt: undefined,
      lastLogin: undefined,
    }
  }, [currentUser])
  
  // Stats memoizadas
  const stats = useMemo<ProfileStats>(() => {
    if (enableMock) return mockStats
    
    // TODO: Traer stats reales del backend
    return {
      totalOrders: 0,
      totalSales: 0,
      sessionsCount: 0,
      memberSince: undefined,
    }
  }, [enableMock])
  
  // Refrescar datos del usuario
  const refreshUser = useCallback(() => {
    setIsLoading(true)
    try {
      // El usuario ya viene del store, pero aquí podríamos
      // llamar a un endpoint específico para más detalles
      // TODO: GET /api/users/me
    } finally {
      setIsLoading(false)
    }
  }, [])
  
  // Actualizar perfil
  const updateProfile = useCallback(async (data: Partial<UserProfile>): Promise<boolean> => {
    void data
    setIsUpdating(true)
    setError(null)
    setSuccessMessage(null)
    
    try {
      // TODO: PUT /api/users/me
      // const response = await fetch(`${API_URL}/users/me`, {
      //   method: "PUT",
      //   headers: { 
      //     "Content-Type": "application/json",
      //     "Authorization": `Bearer ${currentUser?.token}`
      //   },
      //   body: JSON.stringify(data)
      // })
      
      // if (!response.ok) throw new Error("Error al actualizar perfil")
      
      // Simular delay
      await new Promise(r => setTimeout(r, 800))
      
      setSuccessMessage("Perfil actualizado correctamente")
      setIsEditing(false)
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido")
      return false
    } finally {
      setIsUpdating(false)
    }
  }, [])
  
  // Cambiar contraseña
  const changePassword = useCallback(async (
    currentPass: string, 
    newPass: string
  ): Promise<boolean> => {
    void currentPass
    void newPass
    setIsUpdating(true)
    setError(null)
    setSuccessMessage(null)
    
    try {
      // TODO: POST /api/users/me/change-password
      // const response = await fetch(`${API_URL}/users/me/change-password`, {
      //   method: "POST",
      //   headers: { 
      //     "Content-Type": "application/json",
      //     "Authorization": `Bearer ${currentUser?.token}`
      //   },
      //   body: JSON.stringify({ currentPassword: currentPass, newPassword: newPass })
      // })
      
      // Simular delay
      await new Promise(r => setTimeout(r, 800))
      
      setSuccessMessage("Contraseña cambiada correctamente")
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido")
      return false
    } finally {
      setIsUpdating(false)
    }
  }, [])
  
  // Toggle modo edición
  const toggleEditing = useCallback(() => {
    setIsEditing(prev => !prev)
    setError(null)
    setSuccessMessage(null)
  }, [])
  
  // Limpiar mensajes
  const clearMessages = useCallback(() => {
    setError(null)
    setSuccessMessage(null)
  }, [])
  
  return {
    // Estado
    isEditing,
    isLoading,
    isUpdating,
    error,
    successMessage,
    
    // Datos
    user,
    stats,
    
    // Acciones
    refreshUser,
    updateProfile,
    changePassword,
    toggleEditing,
    clearMessages,
  }
}
