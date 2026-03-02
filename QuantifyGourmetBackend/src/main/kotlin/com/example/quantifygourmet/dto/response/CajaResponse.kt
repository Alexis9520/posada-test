package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.math.BigDecimal
import java.time.LocalDateTime
import java.util.*

@Schema(description = "Response de caja")
data class CajaResponse(
    @field:Schema(description = "ID de la caja")
    val id: UUID,

    @field:Schema(description = "ID de la sede")
    val sedeId: UUID,

    @field:Schema(description = "Nombre de la sede")
    val sedeNombre: String,

    @field:Schema(description = "ID del cajero")
    val usuarioId: UUID,

    @field:Schema(description = "Nombre del cajero")
    val usuarioNombre: String,

    @field:Schema(description = "Monto de apertura")
    val montoApertura: BigDecimal,

    @field:Schema(description = "Monto de cierre")
    val montoCierre: BigDecimal?,

    @field:Schema(description = "Monto según sistema")
    val montoSistema: BigDecimal?,

    @field:Schema(description = "Diferencia (cierre - sistema)")
    val diferencia: BigDecimal?,

    @field:Schema(description = "Estado de la caja")
    val estado: String,

    @field:Schema(description = "Fecha de apertura")
    val fechaApertura: LocalDateTime,

    @field:Schema(description = "Fecha de cierre")
    val fechaCierre: LocalDateTime?,

    @field:Schema(description = "Modo de caja (LIBRE/RESERVADO)")
    val modo: String
)

@Schema(description = "Detalle de un método de pago en un pago mixto")
data class PagoDetalleResponse(
    @field:Schema(description = "ID del detalle")
    val id: UUID,

    @field:Schema(description = "Método de pago")
    val metodoPago: String,

    @field:Schema(description = "Monto pagado con este método")
    val monto: BigDecimal,

    @field:Schema(description = "Referencia")
    val referencia: String?,

    @field:Schema(description = "Vuelto (solo para efectivo)")
    val vuelto: BigDecimal?
)

@Schema(description = "Response de pago")
data class PagoResponse(
    @field:Schema(description = "ID del pago")
    val id: UUID,

    @field:Schema(description = "ID del pedido")
    val pedidoId: UUID,

    @field:Schema(description = "Código del pedido")
    val pedidoCodigo: String,

    @field:Schema(description = "Monto total pagado")
    val monto: BigDecimal,

    @field:Schema(description = "Propina")
    val propina: BigDecimal,

    @field:Schema(description = "Método de pago principal (para pagos simples)")
    val metodoPago: String? = null,

    @field:Schema(description = "Referencia")
    val referencia: String? = null,

    @field:Schema(description = "Vuelto total")
    val vuelto: BigDecimal? = null,

    @field:Schema(description = "Indica si es un pago mixto")
    val esPagoMixto: Boolean = false,

    @field:Schema(description = "Detalles de los métodos de pago (para pagos mixtos)")
    val detalles: List<PagoDetalleResponse>? = null,

    @field:Schema(description = "Fecha del pago")
    val fechaPago: LocalDateTime,

    @field:Schema(description = "ID de operación de pago para trazabilidad")
    val operacionPagoId: UUID
)

@Schema(description = "Respuesta de pagos agrupados por pedido")
data class PagosGroupedResponse(
    @field:Schema(description = "Vista solicitada")
    val view: String = "grouped",

    @field:Schema(description = "Lista de grupos por pedido")
    val grupos: List<PagoPedidoGrupoResponse>
)

@Schema(description = "Grupo de pagos por pedido")
data class PagoPedidoGrupoResponse(
    @field:Schema(description = "ID del pedido")
    val pedidoId: UUID,

    @field:Schema(description = "Codigo del pedido")
    val pedidoCodigo: String,

    @field:Schema(description = "Total pagado del pedido")
    val totalPagadoPedido: BigDecimal,

    @field:Schema(description = "Cantidad de pagos registrados para el pedido")
    val cantidadPagos: Int,

    @field:Schema(description = "Fecha del primer pago del pedido")
    val fechaPrimerPago: LocalDateTime,

    @field:Schema(description = "Fecha del ultimo pago del pedido")
    val fechaUltimoPago: LocalDateTime,

    @field:Schema(description = "Pagos hijos del pedido")
    val pagos: List<PagoResponse>
)

@Schema(description = "Response de movimiento de caja")
data class MovimientoCajaResponse(
    @field:Schema(description = "ID del movimiento")
    val id: UUID,

    @field:Schema(description = "Tipo (ENTRADA/SALIDA)")
    val tipo: String,

    @field:Schema(description = "Concepto")
    val concepto: String,

    @field:Schema(description = "Monto")
    val monto: BigDecimal,

    @field:Schema(description = "Categoría")
    val categoria: String,

    @field:Schema(description = "Realizado por")
    val realizadoPor: String,

    @field:Schema(description = "Notas")
    val notas: String?,

    @field:Schema(description = "Fecha")
    val createdAt: LocalDateTime
)

@Schema(description = "Estado actual de la caja")
data class EstadoCajaResponse(
    @field:Schema(description = "ID de la caja")
    val cajaId: UUID,

    @field:Schema(description = "Estado")
    val estado: String,

    @field:Schema(description = "Total ventas")
    val totalVentas: BigDecimal,

    @field:Schema(description = "Total en efectivo")
    val totalEfectivo: BigDecimal,

    @field:Schema(description = "Total en tarjetas")
    val totalTarjetas: BigDecimal,

    @field:Schema(description = "Total digitales (YAPE/PLIN)")
    val totalDigitales: BigDecimal,

    @field:Schema(description = "Total entradas de caja")
    val totalEntradas: BigDecimal,

    @field:Schema(description = "Total salidas de caja")
    val totalSalidas: BigDecimal,

    @field:Schema(description = "Saldo esperado en caja")
    val saldoEsperado: BigDecimal,

    @field:Schema(description = "Cantidad de pedidos pagados")
    val cantidadPedidos: Long
)
