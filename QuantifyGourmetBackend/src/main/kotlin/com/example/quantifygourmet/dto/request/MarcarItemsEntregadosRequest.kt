package com.example.quantifygourmet.dto.request

import io.swagger.v3.oas.annotations.media.Schema
import java.util.*

@Schema(description = "Request para marcar items de un pedido como entregados")
data class MarcarItemsEntregadosRequest(
    @field:Schema(
        description = "Lista de IDs de items a marcar como entregados. Si está vacío, marca todos los items pendientes",
        example = "[\"uuid1\", \"uuid2\"]"
    )
    val itemIds: List<UUID> = emptyList()
)
