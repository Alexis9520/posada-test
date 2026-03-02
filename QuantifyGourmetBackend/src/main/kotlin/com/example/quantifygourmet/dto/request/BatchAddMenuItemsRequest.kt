package com.example.quantifygourmet.dto.request

import jakarta.validation.Valid
import jakarta.validation.constraints.NotEmpty
import java.util.UUID

/**
 * Request para agregar múltiples items a un menú (drag & drop batch)
 */
data class BatchAddMenuItemsRequest(
    @field:NotEmpty(message = "La lista de items no puede estar vacía")
    @field:Valid
    val items: List<MenuItemBatchDto>
)

data class MenuItemBatchDto(
    val productoId: UUID,
    val precioEspecial: java.math.BigDecimal? = null,
    val disponible: Boolean = true,
    val seccion: String? = null,
    val ordenVisual: Int? = null
)
