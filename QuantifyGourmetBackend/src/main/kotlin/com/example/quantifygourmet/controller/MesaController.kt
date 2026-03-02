package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.request.CreateMesaRequest
import com.example.quantifygourmet.dto.request.UpdateMesaEstadoRequest
import com.example.quantifygourmet.dto.response.MesaResponse
import com.example.quantifygourmet.dto.response.MesasPorEstadoResponse
import com.example.quantifygourmet.dto.response.SuccessResponseDto
import com.example.quantifygourmet.service.MesaService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import com.example.quantifygourmet.entity.Mesa
import com.example.quantifygourmet.validation.EnumValue
import jakarta.validation.constraints.NotBlank
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.web.bind.annotation.*
import org.springframework.validation.annotation.Validated
import java.util.*

@Validated
@RestController
@RequestMapping("/api/v1/mesas")
@Tag(name = "Mesas", description = "Gestión de mesas del restaurante")
@SecurityRequirement(name = "bearerAuth")
class MesaController(
    private val mesaService: MesaService
) {

    @GetMapping
    @Operation(summary = "Listar todas las mesas")
    fun findAll(): ResponseEntity<List<MesaResponse>> {
        return ResponseEntity.ok(mesaService.findAll())
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener mesa por ID")
    fun findById(@PathVariable id: UUID): ResponseEntity<MesaResponse> {
        return ResponseEntity.ok(mesaService.findById(id))
    }

    @GetMapping("/sede/{sedeId}")
    @Operation(summary = "Listar mesas por sede")
    fun findBySede(@PathVariable sedeId: UUID): ResponseEntity<List<MesaResponse>> {
        return ResponseEntity.ok(mesaService.findBySede(sedeId))
    }

    @GetMapping("/sede/{sedeId}/estado/{estado}")
    @Operation(summary = "Listar mesas por sede y estado")
    fun findBySedeAndEstado(
        @PathVariable sedeId: UUID,
        @PathVariable
        @NotBlank(message = "El estado es obligatorio")
        @EnumValue(enumClass = Mesa.EstadoMesa::class, message = "Estado inválido")
        estado: String
    ): ResponseEntity<List<MesaResponse>> {
        return ResponseEntity.ok(mesaService.findBySedeAndEstado(sedeId, estado))
    }

    @GetMapping("/sede/{sedeId}/resumen")
    @Operation(summary = "Obtener resumen de mesas por estado")
    fun getResumenPorEstado(@PathVariable sedeId: UUID): ResponseEntity<MesasPorEstadoResponse> {
        return ResponseEntity.ok(mesaService.getResumenPorEstado(sedeId))
    }

    @GetMapping("/inactivas")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Listar todas las mesas inactivas")
    fun findAllInactivas(): ResponseEntity<List<MesaResponse>> {
        return ResponseEntity.ok(mesaService.findAllInactivas())
    }

    @GetMapping("/sede/{sedeId}/inactivas")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Listar mesas inactivas por sede")
    fun findInactivasBySede(@PathVariable sedeId: UUID): ResponseEntity<List<MesaResponse>> {
        return ResponseEntity.ok(mesaService.findInactivasBySede(sedeId))
    }

    @PostMapping("/sede/{sedeId}")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Crear mesa")
    fun create(
        @PathVariable sedeId: UUID,
        @Valid @RequestBody request: CreateMesaRequest
    ): ResponseEntity<MesaResponse> {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(mesaService.create(sedeId, request))
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Actualizar mesa")
    fun update(
        @PathVariable id: UUID,
        @Valid @RequestBody request: CreateMesaRequest
    ): ResponseEntity<MesaResponse> {
        return ResponseEntity.ok(mesaService.update(id, request))
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Cambiar estado de mesa")
    fun updateEstado(
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdateMesaEstadoRequest
    ): ResponseEntity<MesaResponse> {
        return ResponseEntity.ok(mesaService.updateEstado(id, request))
    }

    @PatchMapping("/{id}/reactivar")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Reactivar mesa inactiva (INACTIVA → LIBRE)")
    fun reactivar(@PathVariable id: UUID): ResponseEntity<MesaResponse> {
        return ResponseEntity.ok(mesaService.reactivar(id))
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Marcar mesa como inactiva")
    fun delete(@PathVariable id: UUID): ResponseEntity<SuccessResponseDto> {
        mesaService.delete(id)
        return ResponseEntity.ok(SuccessResponseDto(message = "Mesa marcada como inactiva exitosamente"))
    }
}
