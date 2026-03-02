package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.math.BigDecimal
import java.time.LocalDateTime
import java.util.UUID

@Schema(description = "Resumen de cobros de un pedido")
data class PedidoResumenCobrosResponse(
    @field:Schema(description = "Pedido base")
    val pedido: PedidoResumenCobrosPedidoResponse,

    @field:Schema(description = "Total del pedido")
    val total: BigDecimal,

    @field:Schema(description = "Total pagado acumulado")
    val totalPagado: BigDecimal,

    @field:Schema(description = "Total pendiente")
    val totalPendiente: BigDecimal,

    @field:Schema(description = "Operaciones de pago agrupadas por operacionPagoId")
    val operaciones: List<OperacionCobroResumenResponse>
)

@Schema(description = "Pedido base para resumen de cobros")
data class PedidoResumenCobrosPedidoResponse(
    val id: UUID,
    val codigo: String,
    val estado: String,
    val tipo: String,
    val sedeOrigenId: UUID,
    val sedeOrigenNombre: String,
    val mesaNumero: String?,
    val mozoNombre: String,
    val horaCreacion: LocalDateTime
)

@Schema(description = "Resumen de una operación de cobro")
data class OperacionCobroResumenResponse(
    val operacionPagoId: UUID,
    val fechaOperacion: LocalDateTime,
    val totalOperacion: BigDecimal,
    val propina: BigDecimal,
    val vuelto: BigDecimal,
    val metodos: List<OperacionCobroMetodoResponse>,
    val items: List<OperacionCobroItemResponse>
)

@Schema(description = "Método de pago de una operación")
data class OperacionCobroMetodoResponse(
    val pagoId: UUID,
    val metodoPago: String,
    val monto: BigDecimal,
    val referencia: String?,
    val montoRecibido: BigDecimal?,
    val vuelto: BigDecimal?
)

@Schema(description = "Item cobrado dentro de una operación")
data class OperacionCobroItemResponse(
    val pagoDetalleItemId: UUID,
    val pedidoDetalleId: UUID,
    val productoNombre: String,
    val cantidad: Int,
    val precioUnitario: BigDecimal,
    val monto: BigDecimal,
    val notas: String?
)
