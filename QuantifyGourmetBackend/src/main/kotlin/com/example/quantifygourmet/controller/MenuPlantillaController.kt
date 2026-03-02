package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.request.AddMenuPlantillaItemRequest
import com.example.quantifygourmet.dto.request.CreateMenuPlantillaRequest
import com.example.quantifygourmet.dto.request.UpdateMenuPlantillaItemRequest
import com.example.quantifygourmet.dto.request.UpdateMenuPlantillaRequest
import com.example.quantifygourmet.dto.response.MenuPlantillaResponse
import com.example.quantifygourmet.dto.response.MenuPlantillaSummaryResponse
import com.example.quantifygourmet.dto.response.SuccessResponseDto
import com.example.quantifygourmet.service.MenuPlantillaService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.web.bind.annotation.*
import java.util.UUID

@RestController
@RequestMapping("/api/v1/menu-plantillas")
@Tag(name = "Plantillas de Menú", description = "Gestión de plantillas reutilizables para menús")
@SecurityRequirement(name = "bearerAuth")
class MenuPlantillaController(
    private val plantillaService: MenuPlantillaService
) {

    @GetMapping
    @Operation(summary = "Listar todas las plantillas")
    fun findAll(): ResponseEntity<List<MenuPlantillaSummaryResponse>> {
        return ResponseEntity.ok(plantillaService.findAll())
    }

    @GetMapping("/sede/{sedeId}")
    @Operation(summary = "Listar plantillas por sede")
    fun findAllBySede(@PathVariable sedeId: UUID): ResponseEntity<List<MenuPlantillaSummaryResponse>> {
        return ResponseEntity.ok(plantillaService.findAllBySede(sedeId))
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener plantilla por ID con sus items")
    fun findById(@PathVariable id: UUID): ResponseEntity<MenuPlantillaResponse> {
        return ResponseEntity.ok(plantillaService.findById(id))
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Crear nueva plantilla")
    fun create(@Valid @RequestBody request: CreateMenuPlantillaRequest): ResponseEntity<MenuPlantillaResponse> {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(plantillaService.create(request))
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Actualizar plantilla")
    fun update(
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdateMenuPlantillaRequest
    ): ResponseEntity<MenuPlantillaResponse> {
        return ResponseEntity.ok(plantillaService.update(id, request))
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Eliminar plantilla")
    fun delete(@PathVariable id: UUID): ResponseEntity<SuccessResponseDto> {
        plantillaService.delete(id)
        return ResponseEntity.ok(SuccessResponseDto(message = "Plantilla eliminada exitosamente"))
    }

    @PostMapping("/{id}/items")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Agregar item a plantilla")
    fun addItem(
        @PathVariable id: UUID,
        @Valid @RequestBody request: AddMenuPlantillaItemRequest
    ): ResponseEntity<MenuPlantillaResponse> {
        return ResponseEntity.ok(plantillaService.addItem(id, request))
    }

    @DeleteMapping("/{id}/items/{itemId}")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Eliminar item de plantilla")
    fun removeItem(
        @PathVariable id: UUID,
        @PathVariable itemId: UUID
    ): ResponseEntity<MenuPlantillaResponse> {
        return ResponseEntity.ok(plantillaService.removeItem(id, itemId))
    }

    @PutMapping("/{id}/items/{itemId}")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Actualizar item de plantilla")
    fun updateItem(
        @PathVariable id: UUID,
        @PathVariable itemId: UUID,
        @Valid @RequestBody request: UpdateMenuPlantillaItemRequest
    ): ResponseEntity<MenuPlantillaResponse> {
        return ResponseEntity.ok(plantillaService.updateItem(id, itemId, request))
    }
}
