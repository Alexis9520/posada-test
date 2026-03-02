package com.example.quantifygourmet.dto.request

import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.Valid

@Schema(description = "Request para agregar items a un pedido existente")
data class AddPedidoItemsRequest(
    @field:Schema(description = "Nuevos items del menú para agregar")
    @field:Valid
    val items: List<CreatePedidoItemRequest> = emptyList(),

    @field:Schema(description = "Nuevos items improvisados para agregar")
    @field:Valid
    val itemsImprovisados: List<CreatePedidoItemImprovisadoRequest> = emptyList(),

    @field:Schema(description = "Notas adicionales de la adenda")
    val notasAdenda: String? = null
) {
    fun tieneItems(): Boolean = items.isNotEmpty() || itemsImprovisados.isNotEmpty()
}
