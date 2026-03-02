package com.example.quantifygourmet.service

import com.example.quantifygourmet.dto.request.CreateUsuarioRequest
import com.example.quantifygourmet.dto.request.UpdateUsuarioEstadoRequest
import com.example.quantifygourmet.dto.request.UpdateUsuarioRequest
import com.example.quantifygourmet.dto.response.UsuarioResponse
import com.example.quantifygourmet.entity.Usuario
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.exception.ResourceAlreadyExistsException
import com.example.quantifygourmet.exception.ResourceNotFoundException
import com.example.quantifygourmet.repository.SedeRepository
import com.example.quantifygourmet.repository.UsuarioRepository
import com.example.quantifygourmet.security.SecurityUtils
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDateTime
import java.util.*

@Service
class UsuarioService(
    private val usuarioRepository: UsuarioRepository,
    private val sedeRepository: SedeRepository,
    private val passwordEncoder: PasswordEncoder,
    private val securityUtils: SecurityUtils
) {

    @Transactional(readOnly = true)
    fun findAll(
        incluirInactivos: Boolean = false,
        estado: Usuario.EstadoCuenta? = null
    ): List<UsuarioResponse> {
        val usuarios = when {
            estado != null -> usuarioRepository.findAllByEstadoCuenta(estado)
            incluirInactivos -> usuarioRepository.findAll()
            else -> usuarioRepository.findAllByActivoTrue()
        }
        return usuarios.map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun findById(id: UUID, incluirInactivos: Boolean = false): UsuarioResponse {
        val usuario = usuarioRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Usuario", id.toString()) }
        if (!incluirInactivos && !usuario.activo) {
            throw ResourceNotFoundException("Usuario", id.toString())
        }
        return usuario.toResponse()
    }

    @Transactional(readOnly = true)
    fun findBySede(
        sedeId: UUID,
        incluirInactivos: Boolean = false,
        estado: Usuario.EstadoCuenta? = null
    ): List<UsuarioResponse> {
        return usuarioRepository.findAllBySedeId(sedeId)
            .filter {
                when {
                    estado != null -> it.estadoCuenta == estado
                    incluirInactivos -> true
                    else -> it.activo
                }
            }
            .map { it.toResponse() }
    }

    @Transactional
    fun create(request: CreateUsuarioRequest): UsuarioResponse {
        // Validar DNI único
        if (usuarioRepository.existsByDni(request.dni)) {
            throw ResourceAlreadyExistsException("Usuario", "DNI", request.dni)
        }

        // Buscar sede si se proporciona
        val sede = request.sedeId?.let {
            sedeRepository.findByActivoTrueAndId(it)
                ?: throw ResourceNotFoundException("Sede", it.toString())
        }

        val usuario = Usuario(
            dni = request.dni,
            passwordHash = passwordEncoder.encode(request.password),
            nombres = request.nombres,
            apellidos = request.apellidos,
            rol = Usuario.RolUsuario.valueOf(request.rol),
            sede = sede,
            activo = true,
            estadoCuenta = Usuario.EstadoCuenta.ACTIVO
        )

        val saved = usuarioRepository.save(usuario)
        return saved.toResponse()
    }

    @Transactional
    fun update(id: UUID, request: UpdateUsuarioRequest): UsuarioResponse {
        val usuario = usuarioRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Usuario", id.toString()) }

        if (!usuario.activo) {
            throw ResourceNotFoundException("Usuario", id.toString())
        }

        // Buscar sede si se proporciona
        val sede = request.sedeId?.let {
            sedeRepository.findByActivoTrueAndId(it)
                ?: throw ResourceNotFoundException("Sede", it.toString())
        }

        usuario.nombres = request.nombres
        usuario.apellidos = request.apellidos
        
        // Protección: No permitir cambiar el rol de un ADMIN_SISTEMA
        val nuevoRol = Usuario.RolUsuario.valueOf(request.rol)
        if (usuario.rol == Usuario.RolUsuario.ADMIN_SISTEMA && nuevoRol != Usuario.RolUsuario.ADMIN_SISTEMA) {
            throw BusinessException("No se puede cambiar el rol de un ADMINISTRADOR DE SISTEMA")
        }
        
        usuario.rol = nuevoRol
        usuario.sede = sede

        // Solo actualizar password si se proporciona una nueva
        val newPassword = request.password?.trim()
        if (!newPassword.isNullOrEmpty()) {
            if (newPassword.length < 4) {
                throw BusinessException("La contraseña debe tener al menos 4 caracteres")
            }
            usuario.passwordHash = passwordEncoder.encode(newPassword)
        }

        val saved = usuarioRepository.save(usuario)
        return saved.toResponse()
    }

    @Transactional
    fun delete(id: UUID) {
        updateEstado(
            id,
            UpdateUsuarioEstadoRequest(
                estado = Usuario.EstadoCuenta.INACTIVO.name,
                motivo = "Cuenta desactivada"
            )
        )
    }

    @Transactional
    fun restore(id: UUID) {
        updateEstado(id, UpdateUsuarioEstadoRequest(estado = Usuario.EstadoCuenta.ACTIVO.name))
    }

    @Transactional
    fun updateEstado(id: UUID, request: UpdateUsuarioEstadoRequest): UsuarioResponse {
        val usuario = usuarioRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Usuario", id.toString()) }

        val nuevoEstado = Usuario.EstadoCuenta.valueOf(request.estado)
        val motivo = request.motivo?.trim()

        if (usuario.rol == Usuario.RolUsuario.ADMIN_SISTEMA && nuevoEstado != Usuario.EstadoCuenta.ACTIVO) {
            throw BusinessException("No se puede desactivar o suspender a un ADMINISTRADOR DE SISTEMA")
        }

        val currentUserId = securityUtils.getCurrentUserId()
        if (currentUserId != null && usuario.id == currentUserId && nuevoEstado != Usuario.EstadoCuenta.ACTIVO) {
            throw BusinessException("No puedes cambiar tu propia cuenta a un estado inactivo o suspendido")
        }

        if (nuevoEstado != Usuario.EstadoCuenta.ACTIVO && motivo.isNullOrBlank()) {
            throw BusinessException("Debe registrar un motivo para suspender o desactivar la cuenta")
        }

        if (usuario.estadoCuenta == nuevoEstado) {
            throw BusinessException("El usuario ya se encuentra en estado ${nuevoEstado.name}")
        }

        usuario.estadoCuenta = nuevoEstado
        usuario.activo = nuevoEstado == Usuario.EstadoCuenta.ACTIVO
        usuario.estadoMotivo = if (nuevoEstado == Usuario.EstadoCuenta.ACTIVO) null else motivo
        usuario.estadoActualizadoAt = LocalDateTime.now()
        usuario.estadoActualizadoPor = currentUserId

        val saved = usuarioRepository.save(usuario)
        return saved.toResponse()
    }

    // Extension function para convertir a response
    private fun Usuario.toResponse(): UsuarioResponse = UsuarioResponse(
        id = this.id,
        dni = this.dni,
        nombres = this.nombres,
        apellidos = this.apellidos,
        rol = this.rol.name,
        sedeId = this.sede?.id,
        sedeNombre = this.sede?.nombre,
        activo = this.activo,
        estadoCuenta = this.estadoCuenta.name,
        estadoMotivo = this.estadoMotivo,
        estadoActualizadoAt = this.estadoActualizadoAt,
        ultimoAcceso = this.ultimoAcceso,
        createdAt = this.createdAt
    )
}
