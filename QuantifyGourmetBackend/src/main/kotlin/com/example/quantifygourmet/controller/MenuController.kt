package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.request.*
import com.example.quantifygourmet.dto.response.MenuResponse
import com.example.quantifygourmet.dto.response.MenusOperativosDiaResponse
import com.example.quantifygourmet.dto.response.SuccessResponseDto
import com.example.quantifygourmet.service.MenuService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.format.annotation.DateTimeFormat
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.web.bind.annotation.*
import java.time.LocalDate
import java.util.UUID

@RestController
@RequestMapping("/api/v1/menus")
@Tag(name = "Menús", description = "Gestión de cartas y menús del día")
class MenuController(
    private val menuService: MenuService
) {

    @GetMapping("/sede/{sedeId}")
    @Operation(summary = "Listar menús de una sede")
    fun findBySede(@PathVariable sedeId: UUID): ResponseEntity<List<MenuResponse>> {
        return ResponseEntity.ok(menuService.findBySede(sedeId))
    }

    @GetMapping("/sede/{sedeId}/activo")
    @Operation(summary = "Obtener el menú activo en este momento")
    fun findMenuActivo(@PathVariable sedeId: UUID): ResponseEntity<MenuResponse?> {
        val menu = menuService.findMenuActivo(sedeId)
        return if (menu != null) ResponseEntity.ok(menu) else ResponseEntity.noContent().build()
    }

    @GetMapping("/multisede/activos-dia")
    @Operation(summary = "Obtener menús operativos del día agrupados por sede")
    fun findMenusOperativosDelDia(): ResponseEntity<MenusOperativosDiaResponse> {
        return ResponseEntity.ok(menuService.getMenusOperativosDelDia())
    }
    
    @GetMapping("/{id}")
    @Operation(summary = "Obtener menú por ID")
    fun findById(@PathVariable id: UUID): ResponseEntity<MenuResponse> {
        return ResponseEntity.ok(menuService.findById(id))
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Crear nuevo menú")
    fun create(@Valid @RequestBody request: CreateMenuRequest): ResponseEntity<MenuResponse> {
        return ResponseEntity.status(HttpStatus.CREATED).body(menuService.create(request))
    }

    @PostMapping("/{id}/items")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Agregar item al menú")
    fun addItem(
        @PathVariable id: UUID,
        @Valid @RequestBody request: AddMenuItemRequest
    ): ResponseEntity<MenuResponse> {
        return ResponseEntity.ok(menuService.addItem(id, request))
    }
    
    @DeleteMapping("/{id}/items/{itemId}")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Eliminar item del menú")
    fun deleteItem(
        @PathVariable id: UUID,
        @PathVariable itemId: UUID
    ): ResponseEntity<MenuResponse> {
        return ResponseEntity.ok(menuService.deleteItem(id, itemId))
    }

    @PostMapping("/{id}/publicar")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Publicar menú (cambiar estado a ACTIVO)")
    fun publicar(@PathVariable id: UUID): ResponseEntity<MenuResponse> {
        return ResponseEntity.ok(menuService.publicarMenu(id))
    }

    @PostMapping("/desde-plantilla")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Crear menú desde plantilla")
    fun createFromPlantilla(
        @Valid @RequestBody request: CreateMenuFromPlantillaRequest
    ): ResponseEntity<MenuResponse> {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(menuService.createFromPlantilla(request))
    }

    @PostMapping("/{id}/clonar")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Clonar un menú existente para una nueva fecha")
    fun clonar(
        @PathVariable id: UUID,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) nuevaFecha: LocalDate?
    ): ResponseEntity<MenuResponse> {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(menuService.clonarMenu(id, nuevaFecha))
    }

    @GetMapping("/sede/{sedeId}/fecha/{fecha}")
    @Operation(summary = "Obtener menús de una fecha específica")
    fun findBySedeAndFecha(
        @PathVariable sedeId: UUID,
        @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fecha: LocalDate
    ): ResponseEntity<List<MenuResponse>> {
        return ResponseEntity.ok(menuService.findBySedeAndFecha(sedeId, fecha))
    }

    @GetMapping("/sede/{sedeId}/historial")
    @Operation(summary = "Obtener historial de menús en un rango de fechas")
    fun findHistorial(
        @PathVariable sedeId: UUID,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) desde: LocalDate,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) hasta: LocalDate
    ): ResponseEntity<List<MenuResponse>> {
        return ResponseEntity.ok(menuService.findHistorial(sedeId, desde, hasta))
    }

    @PostMapping("/{id}/finalizar")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Finalizar menú (cambiar estado a FINALIZADO)")
    fun finalizar(@PathVariable id: UUID): ResponseEntity<MenuResponse> {
        return ResponseEntity.ok(menuService.finalizarMenu(id))
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Actualizar datos del menú")
    fun update(
        @PathVariable id: UUID,
        @RequestParam(required = false) nombre: String?,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaInicio: LocalDate?,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaFin: LocalDate?,
        @RequestParam(required = false) horaInicio: String?,
        @RequestParam(required = false) horaFin: String?
    ): ResponseEntity<MenuResponse> {
        val horaInicioParsed = horaInicio?.let { java.time.LocalTime.parse(it) }
        val horaFinParsed = horaFin?.let { java.time.LocalTime.parse(it) }

        return ResponseEntity.ok(
            menuService.update(id, nombre, fechaInicio, fechaFin, horaInicioParsed, horaFinParsed)
        )
    }

    // ==================== ENDPOINTS PARA DRAG & DROP ====================

    @PostMapping("/{id}/items/batch")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Agregar múltiples items al menú (drag & drop)")
    fun addItemsBatch(
        @PathVariable id: UUID,
        @Valid @RequestBody request: BatchAddMenuItemsRequest
    ): ResponseEntity<MenuResponse> {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(menuService.batchAddItems(id, request.items))
    }

    @PatchMapping("/{menuId}/items/{itemId}/disponible")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Actualizar disponibilidad de un item (toggle)")
    fun updateItemDisponible(
        @PathVariable menuId: UUID,
        @PathVariable itemId: UUID,
        @Valid @RequestBody request: UpdateDisponibleRequest
    ): ResponseEntity<MenuResponse> {
        return ResponseEntity.ok(menuService.updateDisponible(menuId, itemId, request.disponible))
    }

    @PatchMapping("/{menuId}/items/{itemId}/precio-especial")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Actualizar precio especial de un item")
    fun updateItemPrecioEspecial(
        @PathVariable menuId: UUID,
        @PathVariable itemId: UUID,
        @Valid @RequestBody request: UpdatePrecioEspecialRequest
    ): ResponseEntity<MenuResponse> {
        return ResponseEntity.ok(menuService.updatePrecioEspecial(menuId, itemId, request.precioEspecial, request.motivo))
    }

    @PutMapping("/{id}/items/reordenar")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Reordenar items del menú (drag & drop)")
    fun reordenarItems(
        @PathVariable id: UUID,
        @Valid @RequestBody request: ReordenarItemsRequest
    ): ResponseEntity<MenuResponse> {
        return ResponseEntity.ok(menuService.reordenarItems(id, request.ordenItems))
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Eliminar menú y todos sus items")
    fun delete(@PathVariable id: UUID): ResponseEntity<SuccessResponseDto> {
        menuService.delete(id)
        return ResponseEntity.ok(SuccessResponseDto(message = "Menú eliminado exitosamente"))
    }
}
