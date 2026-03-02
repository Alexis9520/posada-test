package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.math.BigDecimal
import java.time.LocalDateTime
import java.util.UUID

@Schema(description = "Auditoria de items anulados por turno de caja")
data class PedidoItemAnuladoAuditResponse(
    @field:Schema(description = "ID del pedido")
    val pedidoId: UUID,

    @field:Schema(description = "Codigo del pedido")
    val codigo: String,

    @field:Schema(description = "Tipo de pedido", example = "MESA")
    val tipo: String,

    @field:Schema(description = "Numero de mesa")
    val mesaNumero: String?,

    @field:Schema(description = "Nombre del mozo")
    val mozoNombre: String,

    @field:Schema(description = "ID del item anulado")
    val itemId: UUID,

    @field:Schema(description = "ID del item padre si es un extra")
    val itemPadreId: UUID?,

    @field:Schema(description = "Nombre del producto anulado")
    val productoNombre: String,

    @field:Schema(description = "Cantidad anulada")
    val cantidadAnulada: Int,

    @field:Schema(description = "Monto anulado del item")
    val subtotalAnulado: BigDecimal,

    @field:Schema(description = "Motivo de anulacion")
    val motivoAnulacion: String?,

    @field:Schema(description = "Fecha y hora de anulacion")
    val anuladoEn: LocalDateTime?,

    @field:Schema(description = "Usuario que anulo el item")
    val anuladoPorNombre: String?,

    @field:Schema(description = "Fecha y hora de creacion del pedido")
    val horaCreacionPedido: LocalDateTime
)
