package com.example.quantifygourmet.dto.request

import com.example.quantifygourmet.entity.Pedido
import com.example.quantifygourmet.validation.EnumValue
import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

@Schema(description = "Request para actualizar estado de un pedido")
data class UpdatePedidoEstadoRequest(
    @field:NotBlank(message = "El estado es obligatorio")
    @field:Schema(description = "Nuevo estado", example = "ENTREGADO")
    @field:EnumValue(enumClass = Pedido.EstadoPedido::class, message = "Estado inválido")
    val estado: String
)

@Schema(description = "Request para anular un pedido")
data class AnularPedidoRequest(
    @field:NotBlank(message = "El motivo es obligatorio")
    @field:Size(min = 8, message = "El motivo debe tener al menos 8 caracteres")
    @field:Schema(description = "Motivo de la anulación")
    val motivo: String
)
