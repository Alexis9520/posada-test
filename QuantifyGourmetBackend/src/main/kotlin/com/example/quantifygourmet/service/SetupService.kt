package com.example.quantifygourmet.service

import com.example.quantifygourmet.dto.request.SetupAdminRequest
import com.example.quantifygourmet.dto.response.UsuarioResponse
import com.example.quantifygourmet.entity.Usuario
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.exception.ResourceAlreadyExistsException
import com.example.quantifygourmet.repository.UsuarioRepository
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDateTime

@Service
class SetupService(
    private val usuarioRepository: UsuarioRepository,
    private val passwordEncoder: PasswordEncoder
) {

    /**
     * Verifica si ya existe al menos un usuario en el sistema
     */
    fun isSystemInitialized(): Boolean {
        return usuarioRepository.count() > 0
    }

    /**
     * Crea el primer usuario administrador del sistema
     * Solo funciona si no hay usuarios existentes
     */
    @Transactional
    fun createFirstAdmin(request: SetupAdminRequest): CreateFirstAdminResult {
        // Verificar que no existan usuarios
        if (isSystemInitialized()) {
            val existingAdmin = usuarioRepository.findByDni(request.dni)
            if (existingAdmin != null && existingAdmin.rol == Usuario.RolUsuario.ADMIN_SISTEMA) {
                return CreateFirstAdminResult(
                    admin = existingAdmin.toResponse(),
                    created = false
                )
            }

            throw ResourceAlreadyExistsException(
                resourceName = "Sistema",
                field = "estado",
                value = "inicializado"
            )
        }

        // Validar DNI único
        if (usuarioRepository.existsByDni(request.dni)) {
            throw BusinessException("El DNI ya está registrado")
        }

        // Crear usuario admin
        val admin = Usuario(
            dni = request.dni,
            passwordHash = passwordEncoder.encode(request.password),
            nombres = request.nombres,
            apellidos = request.apellidos,
            rol = Usuario.RolUsuario.ADMIN_SISTEMA,
            sede = null, // Admin sistema no pertenece a una sede específica
            activo = true,
            estadoCuenta = Usuario.EstadoCuenta.ACTIVO
        )
        admin.estadoActualizadoAt = LocalDateTime.now()
        admin.estadoMotivo = "Creación inicial del sistema"

        val saved = usuarioRepository.save(admin)

        return CreateFirstAdminResult(
            admin = saved.toResponse(),
            created = true
        )
    }

    /**
     * Obtiene el estado de inicialización del sistema
     */
    fun getSetupStatus(): SetupStatus {
        val userCount = usuarioRepository.count()
        return SetupStatus(
            initialized = userCount > 0,
            userCount = userCount,
            message = if (userCount == 0L) {
                "Sistema no inicializado. Use POST /api/v1/setup/admin para crear el primer admin."
            } else {
                "Sistema inicializado con $userCount usuarios."
            }
        )
    }

    // Extension function local para convertir a response
    private fun Usuario.toResponse(): UsuarioResponse = UsuarioResponse(
        id = this.id,
        dni = this.dni,
        nombres = this.nombres,
        apellidos = this.apellidos,
        rol = this.rol.name,
        sedeId = null,
        sedeNombre = null,
        activo = this.activo,
        estadoCuenta = this.estadoCuenta.name,
        estadoMotivo = this.estadoMotivo,
        estadoActualizadoAt = this.estadoActualizadoAt,
        ultimoAcceso = this.ultimoAcceso,
        createdAt = this.createdAt
    )

    data class SetupStatus(
        val initialized: Boolean,
        val userCount: Long,
        val message: String
    )

    data class CreateFirstAdminResult(
        val admin: UsuarioResponse,
        val created: Boolean
    )
}
