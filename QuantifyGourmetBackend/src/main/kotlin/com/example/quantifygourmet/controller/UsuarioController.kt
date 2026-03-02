package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.request.CreateUsuarioRequest
import com.example.quantifygourmet.dto.request.UpdateUsuarioEstadoRequest
import com.example.quantifygourmet.dto.request.UpdateUsuarioRequest
import com.example.quantifygourmet.dto.response.SuccessResponseDto
import com.example.quantifygourmet.dto.response.UsuarioResponse
import com.example.quantifygourmet.entity.Usuario
import com.example.quantifygourmet.service.UsuarioService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.web.bind.annotation.*
import java.util.*

@RestController
@RequestMapping("/api/v1/usuarios")
@Tag(name = "Usuarios", description = "Gestión de usuarios del sistema")
@SecurityRequirement(name = "bearerAuth")
class UsuarioController(
    private val usuarioService: UsuarioService
) {

    @GetMapping
    @PreAuthorize("hasRole('ADMIN_SISTEMA') or hasRole('ADMIN_SEDE')")
    @Operation(summary = "Listar usuarios", description = "Obtiene los usuarios del sistema. Por defecto solo los activos.")
    fun findAll(
        @RequestParam(required = false, defaultValue = "false") incluirInactivos: Boolean,
        @RequestParam(required = false) estado: Usuario.EstadoCuenta?
    ): ResponseEntity<List<UsuarioResponse>> {
        return ResponseEntity.ok(usuarioService.findAll(incluirInactivos, estado))
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener usuario por ID", description = "Busca un usuario específico por su ID")
    fun findById(
        @PathVariable id: UUID,
        @RequestParam(required = false, defaultValue = "false") incluirInactivos: Boolean
    ): ResponseEntity<UsuarioResponse> {
        return ResponseEntity.ok(usuarioService.findById(id, incluirInactivos))
    }

    @GetMapping("/sede/{sedeId}")
    @Operation(summary = "Listar usuarios por sede", description = "Obtiene los usuarios de una sede específica")
    fun findBySede(
        @PathVariable sedeId: UUID,
        @RequestParam(required = false, defaultValue = "false") incluirInactivos: Boolean,
        @RequestParam(required = false) estado: Usuario.EstadoCuenta?
    ): ResponseEntity<List<UsuarioResponse>> {
        return ResponseEntity.ok(usuarioService.findBySede(sedeId, incluirInactivos, estado))
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN_SISTEMA') or hasRole('ADMIN_SEDE')")
    @Operation(summary = "Crear usuario", description = "Crea un nuevo usuario (solo admins)")
    fun create(@Valid @RequestBody request: CreateUsuarioRequest): ResponseEntity<UsuarioResponse> {
        return ResponseEntity.status(HttpStatus.CREATED).body(usuarioService.create(request))
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN_SISTEMA') or hasRole('ADMIN_SEDE')")
    @Operation(summary = "Actualizar usuario", description = "Actualiza los datos de un usuario")
    fun update(
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdateUsuarioRequest
    ): ResponseEntity<UsuarioResponse> {
        return ResponseEntity.ok(usuarioService.update(id, request))
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Eliminar usuario", description = "Elimina lógicamente un usuario (solo admin sistema)")
    fun delete(@PathVariable id: UUID): ResponseEntity<SuccessResponseDto> {
        usuarioService.delete(id)
        return ResponseEntity.ok(
            SuccessResponseDto(message = "Usuario eliminado exitosamente")
        )
    }

    @PatchMapping("/{id}/restore")
    @PreAuthorize("hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Restaurar usuario", description = "Reactiva un usuario previamente eliminado (solo ADMIN_SISTEMA)")
    fun restore(@PathVariable id: UUID): ResponseEntity<SuccessResponseDto> {
        usuarioService.restore(id)
        return ResponseEntity.ok(
            SuccessResponseDto(message = "Usuario restaurado exitosamente")
        )
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Actualizar estado de cuenta", description = "Cambia el estado de cuenta del usuario (solo ADMIN_SISTEMA)")
    fun updateEstado(
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdateUsuarioEstadoRequest
    ): ResponseEntity<UsuarioResponse> {
        return ResponseEntity.ok(usuarioService.updateEstado(id, request))
    }
}
