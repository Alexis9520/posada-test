package com.example.quantifygourmet.dto.request

import jakarta.validation.constraints.Positive
import java.math.BigDecimal

/**
 * Request para actualizar un item del menú (precio especial, disponibilidad)
 */
data class UpdateMenuItemRequest(
    @field:Positive(message = "El precio especial debe ser positivo")
    val precioEspecial: BigDecimal? = null,
    
    val disponible: Boolean? = null,
    
    val seccion: String? = null
)

data class UpdatePrecioEspecialRequest(
    @field:Positive(message = "El precio especial debe ser positivo")
    val precioEspecial: BigDecimal? = null,
    val motivo: String? = null
)

data class UpdateDisponibleRequest(
    val disponible: Boolean
)

data class ReordenarItemsRequest(
    val ordenItems: List<ItemOrdenDto>
)

data class ItemOrdenDto(
    val itemId: java.util.UUID,
    val ordenVisual: Int,
    val seccion: String? = null
)
