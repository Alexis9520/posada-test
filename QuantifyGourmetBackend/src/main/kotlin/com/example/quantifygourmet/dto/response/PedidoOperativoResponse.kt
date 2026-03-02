package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.math.BigDecimal
import java.time.LocalDateTime
import java.util.UUID

@Schema(description = "Response operativo liviano para cola de mozos")
data class PedidoOperativoResponse(
    @field:Schema(description = "ID del pedido")
    val id: UUID,
    @field:Schema(description = "Codigo del pedido", example = "M-260228-101")
    val codigo: String,
    @field:Schema(description = "Tipo de pedido", example = "MESA")
    val tipo: String,
    @field:Schema(description = "Estado del pedido", example = "PENDIENTE")
    val estado: String,
    @field:Schema(description = "Hora de creacion del pedido")
    val horaCreacion: LocalDateTime,
    @field:Schema(description = "Ultima fecha de actualizacion del pedido")
    val updatedAt: LocalDateTime?,
    @field:Schema(description = "Numero de mesa si aplica")
    val mesaNumero: String?,
    @field:Schema(description = "Nombre del mozo asignado")
    val mozoNombre: String?,
    @field:Schema(description = "Total del pedido")
    val total: BigDecimal,
    @field:Schema(description = "Total pendiente por cobrar")
    val totalPendiente: BigDecimal,
    @field:Schema(description = "Estadisticas rapidas de items")
    val itemStats: PedidoOperativoItemStatsResponse,
    @field:Schema(description = "Metadata de adendas para UI")
    val adenda: PedidoOperativoAdendaResponse
)

data class PedidoOperativoItemStatsResponse(
    val totalItems: Int,
    val pendientesCocina: Int,
    val entregadosPendientesPago: Int
)

data class PedidoOperativoAdendaResponse(
    val adendaCount: Int,
    val lastAdendaAt: LocalDateTime?,
    val hasPendingAdenda: Boolean
)
