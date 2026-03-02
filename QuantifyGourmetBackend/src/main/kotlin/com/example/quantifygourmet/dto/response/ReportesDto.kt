package com.example.quantifygourmet.dto.response

import java.math.BigDecimal
import java.util.UUID

/**
 * DTO para productos más vendidos
 * Usado por DashboardService y PedidoDetalleRepository
 */
data class TopProductoResponse(
    val productoId: UUID,
    val nombre: String,
    val cantidadVendida: Long,
    val totalGenerado: BigDecimal
)
