package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.request.CreateSedeRequest
import com.example.quantifygourmet.dto.response.SedeResponse
import com.example.quantifygourmet.dto.response.SuccessResponseDto
import com.example.quantifygourmet.service.SedeService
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
@RequestMapping("/api/v1/sedes")
@Tag(name = "Sedes", description = "Gestión de sedes del restaurante")
@SecurityRequirement(name = "bearerAuth")
class SedeController(
    private val sedeService: SedeService
) {

    @GetMapping
    @Operation(summary = "Listar sedes", description = "Obtiene sedes del sistema. Por defecto solo las activas.")
    fun findAll(
        @RequestParam(required = false, defaultValue = "false") incluirInactivos: Boolean
    ): ResponseEntity<List<SedeResponse>> {
        return ResponseEntity.ok(sedeService.findAll(incluirInactivos))
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener sede por ID", description = "Busca una sede específica por su ID")
    fun findById(
        @PathVariable id: UUID,
        @RequestParam(required = false, defaultValue = "false") incluirInactivos: Boolean
    ): ResponseEntity<SedeResponse> {
        return ResponseEntity.ok(sedeService.findById(id, incluirInactivos))
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN_SISTEMA') or hasRole('ADMIN_SEDE')")
    @Operation(summary = "Crear sede", description = "Crea una nueva sede (solo admins)")
    fun create(@Valid @RequestBody request: CreateSedeRequest): ResponseEntity<SedeResponse> {
        return ResponseEntity.status(HttpStatus.CREATED).body(sedeService.create(request))
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN_SISTEMA') or hasRole('ADMIN_SEDE')")
    @Operation(summary = "Actualizar sede", description = "Actualiza los datos de una sede (solo admins)")
    fun update(
        @PathVariable id: UUID,
        @Valid @RequestBody request: CreateSedeRequest
    ): ResponseEntity<SedeResponse> {
        return ResponseEntity.ok(sedeService.update(id, request))
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Eliminar sede (Lógico)", description = "Desactiva una sede del sistema (solo ADMIN_SISTEMA)")
    fun delete(@PathVariable id: UUID): ResponseEntity<SuccessResponseDto> {
        sedeService.delete(id)
        return ResponseEntity.ok(SuccessResponseDto(message = "Sede eliminada correctamente"))
    }

    @PatchMapping("/{id}/restore")
    @PreAuthorize("hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Restaurar sede", description = "Reactiva una sede previamente eliminada (solo ADMIN_SISTEMA)")
    fun restore(@PathVariable id: UUID): ResponseEntity<SuccessResponseDto> {
        sedeService.restore(id)
        return ResponseEntity.ok(SuccessResponseDto(message = "Sede restaurada correctamente"))
    }

}
