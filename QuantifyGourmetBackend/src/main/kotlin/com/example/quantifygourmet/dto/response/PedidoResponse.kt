package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.math.BigDecimal
import java.time.LocalDateTime
import java.util.*

@Schema(description = "Response de pedido")
data class PedidoResponse(
    @field:Schema(description = "ID del pedido")
    val id: UUID,

    @field:Schema(description = "Código del pedido", example = "M-250129-001")
    val codigo: String,

    @field:Schema(description = "Tipo de pedido", example = "MESA")
    val tipo: String,

    @field:Schema(description = "Estado del pedido", example = "PENDIENTE")
    val estado: String,

    @field:Schema(description = "ID de la sede origen")
    val sedeOrigenId: UUID,

    @field:Schema(description = "Nombre de la sede origen")
    val sedeOrigenNombre: String,

    @field:Schema(description = "ID de la mesa")
    val mesaId: UUID?,

    @field:Schema(description = "Número de la mesa")
    val mesaNumero: String?,

    @field:Schema(description = "ID del mozo")
    val mozoId: UUID,

    @field:Schema(description = "Nombre del mozo")
    val mozoNombre: String,

    @field:Schema(description = "Nombre del cliente")
    val clienteNombre: String?,

    @field:Schema(description = "Teléfono del cliente")
    val clienteTelefono: String?,

    @field:Schema(description = "Subtotal")
    val subtotal: BigDecimal,

    @field:Schema(description = "Descuento")
    val descuento: BigDecimal,

    @field:Schema(description = "Total")
    val total: BigDecimal,

    @field:Schema(description = "Total pagado")
    val totalPagado: BigDecimal,

    @field:Schema(description = "Total pendiente")
    val totalPendiente: BigDecimal,

    @field:Schema(description = "Notas")
    val notas: String?,

    @field:Schema(description = "Hora de creación")
    val horaCreacion: LocalDateTime,

    @field:Schema(description = "Items del pedido")
    val items: List<PedidoDetalleResponse>
)

@Schema(description = "Detalle de un item del pedido")
data class PedidoDetalleResponse(
    @field:Schema(description = "ID del detalle")
    val id: UUID,

    @field:Schema(description = "ID del producto (null si es improvisado)")
    val productoId: UUID?,

    @field:Schema(description = "ID del item padre si este detalle es un extra")
    val itemPadreId: UUID?,

    @field:Schema(description = "Nombre del producto o descripción improvisada")
    val productoNombre: String,

    @field:Schema(description = "Precio unitario")
    val productoPrecio: BigDecimal,

    @field:Schema(description = "Cantidad")
    val cantidad: Int,

    @field:Schema(description = "Cantidad pagada")
    val cantidadPagada: Int,

    @field:Schema(description = "Cantidad pendiente")
    val cantidadPendiente: Int,

    @field:Schema(description = "Subtotal")
    val subtotal: BigDecimal,

    @field:Schema(description = "Subtotal pagado")
    val subtotalPagado: BigDecimal,

    @field:Schema(description = "Subtotal pendiente")
    val subtotalPendiente: BigDecimal,

    @field:Schema(description = "Notas")
    val notas: String?,

    @field:Schema(description = "Tipo de consumo del item")
    val tipo: String,

    @field:Schema(description = "Estado en cocina")
    val estadoCocina: String,

    @field:Schema(description = "ID de la sede donde se cocina")
    val sedeCocinaId: UUID?,

    @field:Schema(description = "Nombre de la sede donde se cocina")
    val sedeCocinaNombre: String?,

    @field:Schema(description = "Indica si es un plato improvisado (fuera del menú)")
    val esImprovisado: Boolean,

    @field:Schema(description = "Nombre del usuario que creó el improvisado")
    val creadoPorNombre: String?,

    @field:Schema(description = "Indica si el item fue anulado")
    val anulado: Boolean = false,

    @field:Schema(description = "Motivo de anulación del item")
    val motivoAnulacion: String? = null,

    @field:Schema(description = "Fecha y hora de anulación del item")
    val anuladoEn: LocalDateTime? = null,

    @field:Schema(description = "Nombre del usuario que anuló el item")
    val anuladoPorNombre: String? = null
)
