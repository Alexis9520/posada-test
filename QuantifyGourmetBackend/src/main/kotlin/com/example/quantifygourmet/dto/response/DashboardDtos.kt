package com.example.quantifygourmet.dto.response

import java.math.BigDecimal
import java.time.LocalDate
import java.util.UUID

/**
 * DTOs para el Dashboard de administración
 */

// KPIs Principales
data class DashboardKpisResponse(
    val ventasTotales: BigDecimal,
    val totalOrdenes: Int,
    val ticketPromedio: BigDecimal,
    val ocupacion: Double,
    val tendencias: TendenciasKpiResponse,
    val periodo: String,
    val sedeId: UUID?
)

data class TendenciasKpiResponse(
    val ventas: Double,      // Porcentaje vs período anterior
    val ordenes: Double,
    val ticket: Double,
    val ocupacion: Double
)

// Ventas por hora
data class VentaHoraResponse(
    val hora: Int,  // 0-23
    val ventas: BigDecimal,
    val pedidos: Int
)

// Top Mozos (Kardex)
data class TopMozoResponse(
    val mozoId: UUID,
    val nombre: String,
    val iniciales: String,
    val ventasTotal: BigDecimal,
    val cantidadPedidos: Int,
    val ticketPromedio: BigDecimal,
    val rating: Double,      // Total de ingresos / cantidad de pedidos (eficiencia)
    val turnover: Double     // Tiempo promedio en minutos (horaEnvioCocina a horaEntrega)
)

// Picos de demanda (Heatmap)
data class PicoDemandaResponse(
    val dia: String,        // LUNES, MARTES, etc.
    val horas: List<Int>    // Horas pico del día
)

// Tipos de pedido (Pie chart)
data class TipoPedidoResponse(
    val tipo: String,       // MESA, LLEVAR, DELIVERY
    val cantidad: Int,
    val porcentaje: Double
)

// Métodos de pago
data class MetodoPagoResponse(
    val metodo: String,     // EFECTIVO, YAPE, PLIN, etc.
    val monto: BigDecimal,
    val porcentaje: Double
)

// Estado de mesas
data class EstadoMesasResponse(
    val libres: Int,
    val ocupadas: Int,
    val reservadas: Int,
    val total: Int,
    val porcentajeOcupacion: Double
)
