package com.example.quantifygourmet.security

import com.example.quantifygourmet.entity.Usuario
import com.example.quantifygourmet.repository.UsuarioRepository
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.stereotype.Component
import java.util.*

/**
 * Utilidad para obtener información del usuario autenticado
 */
@Component
class SecurityUtils(
    private val usuarioRepository: UsuarioRepository
) {

    /**
     * Obtiene el DNI del usuario autenticado
     */
    fun getCurrentDni(): String? {
        val authentication = SecurityContextHolder.getContext().authentication
        return if (authentication != null && authentication.isAuthenticated) {
            authentication.name
        } else null
    }

    /**
     * Obtiene el usuario autenticado completo
     */
    fun getCurrentUser(): Usuario? {
        val dni = getCurrentDni() ?: return null
        return usuarioRepository.findByDniAndActivoTrue(dni)
    }

    /**
     * Obtiene el ID del usuario autenticado
     */
    fun getCurrentUserId(): UUID? {
        return getCurrentUser()?.id
    }

    /**
     * Verifica si el usuario tiene un rol específico
     */
    fun hasRole(role: String): Boolean {
        val authentication = SecurityContextHolder.getContext().authentication
        return authentication?.authorities?.any { it.authority == "ROLE_$role" } ?: false
    }

    /**
     * Obtiene el token JWT del header Authorization
     * (útil para extraer claims adicionales)
     */
    fun getCurrentToken(): String? {
        val authentication = SecurityContextHolder.getContext().authentication
        return authentication?.credentials as? String
    }
}
