package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.math.BigDecimal
import java.time.LocalDateTime
import java.util.UUID

@Schema(description = "Actividad operativa cronologica para cola de mozos")
data class PedidoOperativoActividadResponse(
    @field:Schema(description = "ID unico de la actividad")
    val activityId: String,
    @field:Schema(description = "ID del pedido")
    val pedidoId: UUID,
    @field:Schema(description = "Codigo del pedido", example = "M-260228-101")
    val codigoPedido: String,
    @field:Schema(description = "Tipo de pedido", example = "MESA")
    val tipoPedido: String,
    @field:Schema(description = "Tipo de actividad", example = "ADENDA")
    val tipoActividad: TipoActividadOperativa,
    @field:Schema(description = "Numero de mesa si aplica")
    val mesaNumero: String?,
    @field:Schema(description = "Timestamp de la actividad")
    val timestampActividad: LocalDateTime,
    @field:Schema(description = "Estado actual del pedido", example = "PENDIENTE")
    val estadoPedido: String,
    @field:Schema(description = "Items que pertenecen solo a esta actividad")
    val items: List<PedidoOperativoActividadItemResponse>,
    @field:Schema(description = "Estadisticas de la actividad")
    val itemStats: PedidoOperativoActividadItemStatsResponse,
    @field:Schema(description = "Monto total de la actividad")
    val totalActividad: BigDecimal,
    @field:Schema(description = "Actividad con pendientes operativos de cocina")
    val pendienteOperativa: Boolean,
    @field:Schema(description = "Actividad marcada como urgente")
    val urgente: Boolean
)

enum class TipoActividadOperativa {
    PEDIDO_INICIAL,
    ADENDA
}

data class PedidoOperativoActividadItemResponse(
    val itemId: UUID,
    val itemPadreId: UUID?,
    val productoNombre: String,
    val cantidad: Int,
    val notas: String?,
    val tipo: String,
    val estadoCocina: String,
    val esExtra: Boolean,
    val esImprovisado: Boolean
)

data class PedidoOperativoActividadItemStatsResponse(
    val totalItems: Int,
    val pendientesCocina: Int,
    val entregadosPendientesPago: Int,
    val totalExtras: Int
)
