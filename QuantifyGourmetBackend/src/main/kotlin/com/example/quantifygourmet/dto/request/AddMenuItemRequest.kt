package com.example.quantifygourmet.dto.request

import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.Positive
import java.math.BigDecimal
import java.util.UUID

data class AddMenuItemRequest(
    @field:NotNull(message = "El producto es obligatorio")
    val productoId: UUID,

    @field:Positive(message = "El precio especial debe ser positivo")
    val precioEspecial: BigDecimal? = null,

    val disponible: Boolean = true,
    @field:Min(value = 0, message = "El orden visual no puede ser negativo")
    val ordenVisual: Int = 0,
    val seccion: String? = null // "Entradas", "Fondos", etc.
)
