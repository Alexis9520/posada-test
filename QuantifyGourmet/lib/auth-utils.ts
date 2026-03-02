"use client"

import { toast } from "react-hot-toast"
import { usePOSStore } from "@/lib/store"
import { deleteCookie } from "@/lib/cookies"

/**
 * Códigos de error de token que indican que el usuario debe volver a loguearse
 */
export const TOKEN_ERROR_CODES = [
  "TOKEN_EXPIRED",
  "TOKEN_INVALID",
  "TOKEN_INVALID_FORMAT",
  "TOKEN_MALFORMED",
  "TOKEN_INVALID_SIGNATURE",
  "TOKEN_UNSUPPORTED",
  "TOKEN_MISSING",
  "AUTHENTICATION_ERROR",
  "ACCESS_DENIED"
]

/**
 * Verifica si el error es relacionado con token inválido
 */
export function isTokenError(errorCode: string | undefined): boolean {
  if (!errorCode) return false
  return TOKEN_ERROR_CODES.includes(errorCode.toUpperCase())
}

/**
 * Maneja errores de autenticación: muestra mensaje y redirige al login
 */
export function handleAuthError(errorCode?: string, errorMessage?: string): void {
  const message = errorMessage || "Sesión expirada o inválida"
  
  console.error(`[Auth Error] ${errorCode}: ${message}`)
  
  // Mostrar notificación
  toast.error(`${message}. Por favor, inicie sesión nuevamente.`, {
    duration: 5000,
    id: "auth-error" // Prevenir múltiples toasts
  })
  
  // Limpiar sesión
  clearSession()
  
  // Redirigir al login después de un breve delay
  setTimeout(() => {
    if (typeof window !== "undefined") {
      window.location.href = "/"
    }
  }, 1500)
}

/**
 * Limpia la sesión actual (store y cookies)
 */
export function clearSession(): void {
  // Limpiar store
  const store = usePOSStore.getState()
  store.logout().catch(console.error)
  
  // Limpiar cookies
  deleteCookie("auth_token")
  deleteCookie("user_role")
  deleteCookie("user_id")
  
  // Limpiar localStorage (backup)
  localStorage.removeItem("pos-storage")
}

/**
 * Parsea un error de fetch y retorna el código de error y mensaje
 */
export async function parseApiError(response: Response): Promise<{ 
  code: string | null
  message: string 
  status: number
}> {
  const status = response.status
  
  try {
    const data = await response.json()
    return {
      code: data.errorCode || null,
      message: data.message || `Error ${status}`,
      status
    }
  } catch {
    // Si no es JSON válido
    return {
      code: null,
      message: `Error ${status}: ${response.statusText}`,
      status
    }
  }
}

/**
 * Wrapper para fetch que maneja automáticamente errores de autenticación
 */
export async function authenticatedFetch(
  url: string, 
  options: RequestInit = {}
): Promise<Response> {
  const response = await fetch(url, options)
  
  // Si es 401 o 403, verificar si es error de token
  if (response.status === 401 || response.status === 403) {
    const { code, message } = await parseApiError(response)
    
    if (isTokenError(code || undefined)) {
      handleAuthError(code || undefined, message)
      throw new Error(`Auth Error: ${code} - ${message}`)
    }
  }
  
  return response
}
