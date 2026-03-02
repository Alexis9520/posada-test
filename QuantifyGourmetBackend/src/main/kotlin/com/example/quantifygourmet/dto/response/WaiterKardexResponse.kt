package com.example.quantifygourmet.dto.response

import java.math.BigDecimal
import java.time.LocalDateTime
import java.util.UUID

data class WaiterKardexResponse(
    val mozoId: UUID,
    val mozoNombre: String,
    val mozoRol: String,
    val mozoAvatar: String,
    val sedeId: UUID?,
    val sedeNombre: String,
    val fechaInicio: String,
    val fechaFin: String,
    val horaInicio: LocalDateTime?,
    val horaFin: LocalDateTime?,
    val duracionMinutos: Long,
    val totalVentas: BigDecimal,
    val cantidadPedidos: Int,
    val ticketPromedio: BigDecimal,
    val cantidadItems: Int,
    val mesasAtendidas: Int,
    val pedidosPorTipo: Map<String, Int>,
    val ventasPorHora: List<WaiterVentaHoraResponse>,
    val mixPagos: List<WaiterPagoMixResponse>,
    val topProductos: List<WaiterTopProductoResponse>,
    val alertas: WaiterAlertasResponse,
    val pedidos: List<WaiterPedidoKardexResponse>
)

data class WaiterPagoMixResponse(
    val metodo: String,
    val cantidadPedidos: Int,
    val total: BigDecimal,
    val porcentaje: BigDecimal
)

data class WaiterTopProductoResponse(
    val productoNombre: String,
    val cantidad: Int,
    val total: BigDecimal
)

data class WaiterAlertasResponse(
    val caidaVentasVs7dPorcentaje: BigDecimal,
    val caidaTicketVs7dPorcentaje: BigDecimal,
    val inactividadMinutos: Long,
    val semaforoVentas: String,
    val semaforoTicket: String,
    val semaforoRitmo: String,
    val mensajes: List<String>
)

data class WaiterVentaHoraResponse(
    val hora: Int,
    val horaLabel: String,
    val ventas: BigDecimal,
    val pedidos: Int
)

data class WaiterPedidoKardexResponse(
    val id: UUID,
    val codigo: String,
    val tipo: String,
    val estado: String,
    val horaCreacion: LocalDateTime,
    val horaCierre: LocalDateTime?,
    val duracionMinutos: Long?,
    val mesaId: UUID?,
    val mesaNumero: String?,
    val clienteNombre: String?,
    val subtotal: BigDecimal,
    val descuento: BigDecimal,
    val total: BigDecimal,
    val metodoPago: String,
    val items: List<WaiterItemKardexResponse>,
    val itemsAnulados: List<WaiterItemAnuladoResponse>,
    val notas: String?
)

data class WaiterItemKardexResponse(
    val id: UUID,
    val productoId: UUID?,
    val productoNombre: String,
    val cantidad: Int,
    val precioUnitario: BigDecimal,
    val subtotal: BigDecimal,
    val notas: String?
)

data class WaiterItemAnuladoResponse(
    val itemId: UUID,
    val productoNombre: String,
    val cantidad: Int,
    val monto: BigDecimal,
    val motivo: String?,
    val anuladoEn: LocalDateTime?
)
