package com.example.quantifygourmet.dto.response

import java.math.BigDecimal
import java.util.UUID

/**
 * Projections para queries nativas del Dashboard
 */

// Proyección para KPIs de pedidos
interface KpiPedidoProjection {
    fun getVentas(): BigDecimal
    fun getOrdenes(): Long
    fun getTicketPromedio(): BigDecimal
}

// Proyección para ventas por hora
interface VentaHoraProjection {
    fun getHora(): Int
    fun getVentas(): BigDecimal
    fun getPedidos(): Long
}

// Proyección para top mozos
interface TopMozoProjection {
    fun getMozoId(): UUID
    fun getNombre(): String
    fun getInicialNombre(): String
    fun getInicialApellido(): String
    fun getVentas(): BigDecimal
    fun getPedidos(): Long
}

// Proyección para tipos de pedido
interface TipoPedidoCountProjection {
    fun getTipo(): String
    fun getCantidad(): Long
}

// Proyección para métodos de pago
interface MetodoPagoProjection {
    fun getMetodo(): String
    fun getMonto(): BigDecimal
    fun getCantidad(): Long
}

// Proyección para estado de mesas
interface EstadoMesasProjection {
    fun getEstado(): String
    fun getCantidad(): Long
}
