package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.math.BigDecimal
import java.time.LocalDateTime
import java.util.*

/**
 * DTO para el historial completo de pedidos del día
 * Usado en el timeline del frontend
 */
@Schema(description = "Response de historial de pedido para timeline")
data class PedidoHistorialResponse(
    @field:Schema(description = "ID del pedido")
    val id: UUID,

    @field:Schema(description = "Código del pedido", example = "M-250129-001")
    val codigo: String,

    @field:Schema(description = "Tipo de pedido", example = "MESA")
    val tipo: String,

    @field:Schema(description = "Estado del pedido", example = "PAGADO")
    val estado: String,

    // Información de cliente
    @field:Schema(description = "Nombre del cliente")
    val clienteNombre: String?,

    @field:Schema(description = "Teléfono del cliente")
    val clienteTelefono: String?,

    @field:Schema(description = "Dirección del cliente (solo delivery)")
    val clienteDireccion: String?,

    // Información de mesa (solo para tipo MESA)
    @field:Schema(description = "ID de la mesa")
    val mesaId: UUID?,

    @field:Schema(description = "Número de la mesa")
    val mesaNumero: String?,

    // Información financiera
    @field:Schema(description = "Subtotal")
    val subtotal: BigDecimal,

    @field:Schema(description = "Descuento aplicado")
    val descuento: BigDecimal,

    @field:Schema(description = "Total")
    val total: BigDecimal,

    @field:Schema(description = "Método de pago utilizado")
    val metodoPago: String?,

    // Información temporal
    @field:Schema(description = "Hora de creación del pedido")
    val horaCreacion: LocalDateTime,

    @field:Schema(description = "Hora de entrega (cuando se entregó al cliente)")
    val horaEntrega: LocalDateTime?,

    @field:Schema(description = "Tiempo de preparación en minutos")
    val tiempoPreparacionMinutos: Int?,

    // Información de atención
    @field:Schema(description = "ID del mozo/garzón")
    val mozoId: UUID,

    @field:Schema(description = "Nombre del mozo")
    val mozoNombre: String,

    @field:Schema(description = "Iniciales del mozo para avatar")
    val mozoIniciales: String,

    // Items del pedido
    @field:Schema(description = "Items del pedido")
    val items: List<PedidoHistorialItemResponse>,

    @field:Schema(description = "Cantidad total de items")
    val totalItems: Int,

    @field:Schema(description = "Cantidad de items entregados")
    val itemsEntregados: Int,

    // Notas y anulación
    @field:Schema(description = "Notas del pedido")
    val notas: String?,

    @field:Schema(description = "Motivo de anulación (si aplica)")
    val motivoAnulacion: String?,

    // Estado de cocina resumido
    @field:Schema(description = "Estado resumido de cocina")
    val estadoCocina: String
)

@Schema(description = "Item de un pedido en el historial")
data class PedidoHistorialItemResponse(
    @field:Schema(description = "ID del detalle")
    val id: UUID,

    @field:Schema(description = "ID del producto (null si es improvisado)")
    val productoId: UUID?,

    @field:Schema(description = "Nombre del producto")
    val productoNombre: String,

    @field:Schema(description = "Cantidad")
    val cantidad: Int,

    @field:Schema(description = "Precio unitario")
    val precioUnitario: BigDecimal,

    @field:Schema(description = "Subtotal")
    val subtotal: BigDecimal,

    @field:Schema(description = "Estado en cocina")
    val estadoCocina: String,

    @field:Schema(description = "Si el item fue anulado")
    val anulado: Boolean,

    @field:Schema(description = "Notas del item")
    val notas: String?
)

@Schema(description = "Resumen del historial del día")
data class PedidoHistorialResumenResponse(
    @field:Schema(description = "Total vendido (solo pedidos PAGADO)")
    val totalVendido: BigDecimal,

    @field:Schema(description = "Cantidad total de pedidos")
    val totalPedidos: Int,

    @field:Schema(description = "Cantidad de pedidos pagados")
    val pedidosPagados: Int,

    @field:Schema(description = "Cantidad de pedidos anulados")
    val pedidosAnulados: Int,

    @field:Schema(description = "Cantidad de pedidos activos (PENDIENTE, ENTREGADO)")
    val pedidosActivos: Int,

    @field:Schema(description = "Ticket promedio (solo pedidos PAGADO)")
    val ticketPromedio: BigDecimal,

    @field:Schema(description = "Total por tipo de pedido")
    val porTipo: Map<String, BigDecimal>,

    @field:Schema(description = "Cantidad por tipo de pedido")
    val cantidadPorTipo: Map<String, Int>
)

@Schema(description = "Response completo del historial diario")
data class PedidoHistorialDiarioResponse(
    @field:Schema(description = "Lista de pedidos del día")
    val pedidos: List<PedidoHistorialResponse>,

    @field:Schema(description = "Resumen del día")
    val resumen: PedidoHistorialResumenResponse
)