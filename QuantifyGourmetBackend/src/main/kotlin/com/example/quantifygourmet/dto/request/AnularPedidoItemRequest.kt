package com.example.quantifygourmet.dto.request

import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Positive
import jakarta.validation.constraints.Size
import java.util.UUID

@Schema(description = "Request para anular item de un pedido activo")
data class AnularPedidoItemRequest(
    @field:NotNull(message = "El item es obligatorio")
    @field:Schema(description = "ID del item de pedido a anular")
    val itemId: UUID,

    @field:Positive(message = "La cantidad a anular debe ser mayor a 0")
    @field:Schema(description = "Cantidad a anular del item (solo sobre lo pendiente)", example = "1")
    val cantidad: Int,

    @field:NotBlank(message = "El motivo es obligatorio")
    @field:Size(min = 8, message = "El motivo debe tener al menos 8 caracteres")
    @field:Schema(description = "Motivo de anulación para auditoría")
    val motivo: String
)
