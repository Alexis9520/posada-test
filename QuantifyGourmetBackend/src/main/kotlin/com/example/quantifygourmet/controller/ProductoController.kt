package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.request.CreateProductoRequest
import com.example.quantifygourmet.dto.request.UpdatePrecioRequest
import com.example.quantifygourmet.dto.request.UpdateProductoRequest
import com.example.quantifygourmet.dto.response.*
import com.example.quantifygourmet.service.ProductoService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import com.example.quantifygourmet.entity.Producto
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
@RequestMapping("/api/v1/productos")
@Tag(name = "Productos", description = "Gestión de productos del menú")
@SecurityRequirement(name = "bearerAuth")
class ProductoController(
    private val productoService: ProductoService
) {

    @GetMapping
    @Operation(summary = "Listar productos con filtros y paginación")
    fun findAll(
        @Parameter(description = "Nombre a buscar") @RequestParam(required = false) nombre: String?,
        @Parameter(description = "Categoría") @RequestParam(required = false) categoria: String?,
        @Parameter(description = "Tipo") @RequestParam(required = false) tipo: String?,
        @Parameter(description = "Sede de cocina (preparación)") @RequestParam(required = false) sedeCocinaId: UUID?,
        @Parameter(description = "Estado activo (true/false/null)") @RequestParam(required = false) activo: Boolean?,
        @Parameter(description = "Página (0-based)") @RequestParam(defaultValue = "0") page: Int,
        @Parameter(description = "Tamaño de página") @RequestParam(defaultValue = "20") size: Int
    ): ResponseEntity<PageResponseDto<ProductoResponse>> {
        return ResponseEntity.ok(productoService.findAll(nombre, categoria, tipo, sedeCocinaId, activo, page, size))
    }

    @GetMapping("/resumen")
    @Operation(summary = "Obtener resumen de productos por categoria")
    fun getResumen(
        @Parameter(description = "Nombre a buscar") @RequestParam(required = false) nombre: String?,
        @Parameter(description = "Tipo") @RequestParam(required = false) tipo: String?,
        @Parameter(description = "Sede de cocina (preparacion)") @RequestParam(required = false) sedeCocinaId: UUID?,
        @Parameter(description = "Estado activo (true/false/null)") @RequestParam(required = false) activo: Boolean?
    ): ResponseEntity<ProductoResumenResponse> {
        return ResponseEntity.ok(productoService.getResumen(nombre, tipo, sedeCocinaId, activo))
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener producto por ID")
    fun findById(@PathVariable id: UUID): ResponseEntity<ProductoResponse> {
        return ResponseEntity.ok(productoService.findById(id))
    }

    @GetMapping("/categoria/{categoria}")
    @Operation(summary = "Listar productos por categoría")
    fun findByCategoria(
        @PathVariable
        @NotBlank(message = "La categoría es obligatoria")
        @EnumValue(enumClass = Producto.CategoriaProducto::class, message = "Categoría inválida")
        categoria: String
    ): ResponseEntity<List<ProductoResponse>> {
        return ResponseEntity.ok(productoService.findByCategoria(categoria))
    }

    @GetMapping("/sede-cocina/{sedeId}")
    @Operation(summary = "Listar productos por sede de cocina")
    fun findBySedeCocina(@PathVariable sedeId: UUID): ResponseEntity<List<ProductoResponse>> {
        return ResponseEntity.ok(productoService.findBySedeCocina(sedeId))
    }

    @GetMapping("/{id}/historico-precios")
    @Operation(summary = "Obtener histórico de precios")
    fun findHistoricoPrecios(@PathVariable id: UUID): ResponseEntity<List<HistoricoPrecioResponse>> {
        return ResponseEntity.ok(productoService.findHistoricoPrecios(id))
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Crear producto")
    fun create(@Valid @RequestBody request: CreateProductoRequest): ResponseEntity<ProductoResponse> {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(productoService.create(request))
    }

    @PostMapping("/batch")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Crear múltiples productos")
    fun createBatch(
        @Valid @RequestBody requests: List<CreateProductoRequest>
    ): ResponseEntity<BatchProductoResponse> {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(productoService.createBatch(requests))
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Actualizar producto (sin precio)")
    fun update(
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdateProductoRequest
    ): ResponseEntity<ProductoResponse> {
        return ResponseEntity.ok(productoService.update(id, request))
    }

    @GetMapping("/inactivos")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Listar productos inactivos (eliminados)")
    fun findAllInactivos(): ResponseEntity<List<ProductoResponse>> {
        return ResponseEntity.ok(productoService.findAllInactivos())
    }

    @PatchMapping("/{id}/reactivar")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Reactivar producto eliminado")
    fun reactivar(@PathVariable id: UUID): ResponseEntity<ProductoResponse> {
        return ResponseEntity.ok(productoService.reactivar(id))
    }

    @PatchMapping("/{id}/precio")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Actualizar precio del producto")
    fun updatePrecio(
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdatePrecioRequest
    ): ResponseEntity<ProductoResponse> {
        return ResponseEntity.ok(productoService.updatePrecio(id, request))
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Eliminar producto (marcar como inactivo)")
    fun delete(@PathVariable id: UUID): ResponseEntity<SuccessResponseDto> {
        productoService.delete(id)
        return ResponseEntity.ok(SuccessResponseDto(message = "Producto eliminado exitosamente"))
    }
}
