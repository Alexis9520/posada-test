package com.example.quantifygourmet.dto.websocket

import java.time.LocalDateTime
import java.util.*

/**
 * Eventos WebSocket para comunicación en tiempo real
 */

// Evento cuando se crea un nuevo pedido
data class PedidoCreadoEvent(
    val pedidoId: UUID,
    val codigo: String,
    val sedeOrigenId: UUID,
    val sedeOrigenNombre: String,
    val mesaNumero: String?,
    val mozoNombre: String,
    val total: java.math.BigDecimal,
    val timestamp: LocalDateTime = LocalDateTime.now()
)

// Evento cuando un pedido es entregado
data class PedidoEntregadoEvent(
    val pedidoId: UUID,
    val codigo: String,
    val mesaNumero: String?,
    val timestamp: LocalDateTime = LocalDateTime.now()
)

// Evento cuando un pedido es anulado
data class PedidoAnuladoEvent(
    val pedidoId: UUID,
    val codigo: String,
    val motivo: String,
    val anuladoPor: String,
    val timestamp: LocalDateTime = LocalDateTime.now()
)

enum class TipoEventoPedidoOperativo {
    CREADO,
    ACTUALIZADO,
    ADENDA,
    PAGADO,
    ANULADO
}

data class PedidoOperativoUpdatedEvent(
    val eventName: String = "pedido.operativo_updated",
    val tipoEvento: TipoEventoPedidoOperativo,
    val pedidoId: UUID,
    val codigo: String,
    val sedeOrigenId: UUID,
    val tipoPedido: String,
    val estadoPedido: String,
    val mesaNumero: String?,
    val requiresRefresh: Boolean = true,
    val timestamp: LocalDateTime = LocalDateTime.now()
)

// Evento de notificación general
data class NotificacionEvent(
    val tipo: TipoNotificacion,
    val mensaje: String,
    val pedidoId: UUID? = null,
    val timestamp: LocalDateTime = LocalDateTime.now()
)

enum class TipoNotificacion {
    INFO,
    WARNING,
    ERROR,
    SUCCESS
}

data class CocinaPedidoRecibidoEvent(
    val pedidoId: UUID,
    val codigo: String,
    val sedeOrigenId: UUID,
    val sedeOrigenNombre: String,
    val sedeCocinaId: UUID,
    val sedeCocinaNombre: String,
    val mesaNumero: String?,
    val mozoNombre: String,
    val tipoEvento: TipoEventoCocina,
    val horaEnvioCocina: LocalDateTime,
    val items: List<CocinaPedidoItemEvent>,
    val timestamp: LocalDateTime = LocalDateTime.now()
)

data class ImpresionComandaEvent(
    val jobId: UUID,
    val pedidoId: UUID,
    val codigo: String,
    val sedeOrigenNombre: String,
    val sedeCocinaId: UUID,
    val sedeCocinaNombre: String,
    val mesaNumero: String?,
    val mozoNombre: String,
    val tipoEvento: TipoEventoCocina,
    val horaEnvioCocina: LocalDateTime,
    val lineas: List<String>,
    val timestamp: LocalDateTime = LocalDateTime.now()
)

data class ImpresionCajaEvent(
    val jobId: UUID,
    val tipoDocumento: TipoDocumentoImpresion,
    val pedidoId: UUID,
    val codigo: String,
    val sedeOrigenId: UUID,
    val sedeOrigenNombre: String,
    val mesaNumero: String?,
    val mozoNombre: String,
    val lineas: List<String>,
    val logoKey: LogoTicketKey? = null,
    val timestamp: LocalDateTime = LocalDateTime.now()
)

enum class LogoTicketKey {
    POLLERIA,
    RESTAURANTE
}

enum class TipoDocumentoImpresion {
    PRECUENTA,
    TICKET_VENTA
}

enum class TipoEventoCocina {
    NUEVO_PEDIDO,
    ADENDA
}

data class CocinaPedidoItemEvent(
    val itemId: UUID,
    val itemPadreId: UUID?,
    val productoNombre: String,
    val cantidad: Int,
    val notas: String?,
    val tipo: String,
    val esImprovisado: Boolean
)
