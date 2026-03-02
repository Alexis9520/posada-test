package com.example.quantifygourmet.service

import com.example.quantifygourmet.dto.response.*
import com.example.quantifygourmet.entity.Pago
import com.example.quantifygourmet.entity.Pedido
import com.example.quantifygourmet.entity.PedidoDetalle
import com.example.quantifygourmet.entity.Usuario
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.exception.ResourceNotFoundException
import com.example.quantifygourmet.repository.PagoRepository
import com.example.quantifygourmet.repository.PedidoDetalleRepository
import com.example.quantifygourmet.repository.PedidoRepository
import com.example.quantifygourmet.security.SecurityUtils
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.math.BigDecimal
import java.math.RoundingMode
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.temporal.ChronoUnit
import java.util.UUID

@Service
class WaiterKardexService(
    private val pedidoRepository: PedidoRepository,
    private val pedidoDetalleRepository: PedidoDetalleRepository,
    private val pagoRepository: PagoRepository,
    private val securityUtils: SecurityUtils
) {

    @Transactional(readOnly = true)
    fun getKardexByDate(fecha: LocalDate, sedeId: UUID?): List<WaiterKardexResponse> {
        return getKardexByRange(fecha, fecha, sedeId)
    }

    @Transactional(readOnly = true)
    fun getKardexByRange(fechaInicio: LocalDate, fechaFin: LocalDate, sedeId: UUID?): List<WaiterKardexResponse> {
        val currentUser = securityUtils.getCurrentUser()
            ?: throw BusinessException("No se pudo obtener el usuario autenticado")

        if (fechaFin.isBefore(fechaInicio)) {
            throw BusinessException("La fecha fin no puede ser menor que la fecha inicio")
        }

        val effectiveSedeId = resolveSedeId(currentUser, sedeId)
        val (inicio, fin) = dateRange(fechaInicio, fechaFin)

        val pedidos = if (effectiveSedeId != null) {
            pedidoRepository.findAllBySedeOrigenIdAndEstadoInAndHoraCreacionBetween(
                effectiveSedeId,
                listOf(Pedido.EstadoPedido.PAGADO),
                inicio,
                fin
            )
        } else {
            pedidoRepository.findAllByEstadoInAndHoraCreacionBetween(
                listOf(Pedido.EstadoPedido.PAGADO),
                inicio,
                fin
            )
        }

        return buildKardexList(pedidos, fechaInicio, fechaFin, effectiveSedeId)
    }

    @Transactional(readOnly = true)
    fun getKardexByWaiter(mozoId: UUID, fecha: LocalDate, sedeId: UUID?): WaiterKardexResponse {
        return getKardexByWaiter(mozoId, fecha, fecha, sedeId)
    }

    @Transactional(readOnly = true)
    fun getKardexByWaiter(mozoId: UUID, fechaInicio: LocalDate, fechaFin: LocalDate, sedeId: UUID?): WaiterKardexResponse {
        val kardexList = getKardexByRange(fechaInicio, fechaFin, sedeId)
        return kardexList.find { it.mozoId == mozoId }
            ?: throw ResourceNotFoundException("KardexMozo", "$mozoId-$fechaInicio-$fechaFin")
    }

    private fun buildKardexList(
        pedidos: List<Pedido>,
        fechaInicio: LocalDate,
        fechaFin: LocalDate,
        sedeId: UUID?
    ): List<WaiterKardexResponse> {
        if (pedidos.isEmpty()) return emptyList()

        val pedidoIds = pedidos.map { it.id }
        val detallesByPedido = pedidoDetalleRepository.findAllByPedidoIdIn(pedidoIds).groupBy { it.pedido.id }
        val pagosByPedido = pagoRepository.findAllByPedidoIdIn(pedidoIds)
            .filter { it.estado == Pago.EstadoPago.COMPLETADO }
            .groupBy { it.pedido.id }

        val baselineInicio = fechaInicio.minusDays(7).atStartOfDay()
        val baselineFin = fechaInicio.atStartOfDay().minusNanos(1)
        val pedidosBaseline = if (sedeId != null) {
            pedidoRepository.findAllBySedeOrigenIdAndEstadoInAndHoraCreacionBetween(
                sedeId,
                listOf(Pedido.EstadoPedido.PAGADO),
                baselineInicio,
                baselineFin
            )
        } else {
            pedidoRepository.findAllByEstadoInAndHoraCreacionBetween(
                listOf(Pedido.EstadoPedido.PAGADO),
                baselineInicio,
                baselineFin
            )
        }
        val baselineByMozo = pedidosBaseline.groupBy { it.mozo.id }

        return pedidos
            .groupBy { it.mozo.id }
            .values
            .map { pedidosMozo ->
                val mozo = pedidosMozo.first().mozo
                buildKardexForMozo(
                    mozo = mozo,
                    fechaInicio = fechaInicio,
                    fechaFin = fechaFin,
                    pedidosMozo = pedidosMozo,
                    detallesByPedido = detallesByPedido,
                    pagosByPedido = pagosByPedido,
                    pedidosBaseline = baselineByMozo[mozo.id].orEmpty()
                )
            }
            .sortedByDescending { it.totalVentas }
    }

    private fun buildKardexForMozo(
        mozo: Usuario,
        fechaInicio: LocalDate,
        fechaFin: LocalDate,
        pedidosMozo: List<Pedido>,
        detallesByPedido: Map<UUID, List<PedidoDetalle>>,
        pagosByPedido: Map<UUID, List<Pago>>,
        pedidosBaseline: List<Pedido>
    ): WaiterKardexResponse {
        val pedidosOrdenados = pedidosMozo.sortedBy { it.horaCreacion }
        val pedidosPagados = pedidosOrdenados

        val pedidosResponse = pedidosOrdenados.map { pedido ->
            val detalles = detallesByPedido[pedido.id].orEmpty()
            val itemsActivos = detalles.filter { !it.anulado }.map { it.toKardexItem() }
            val itemsAnulados = detalles.filter { it.anulado }.map { it.toKardexItemAnulado() }
            val metodoPago = pagosByPedido[pedido.id]
                ?.sortedByDescending { it.fechaPago }
                ?.firstOrNull()
                ?.metodoPago
                ?.name
                ?: "SIN_PAGO"

            WaiterPedidoKardexResponse(
                id = pedido.id,
                codigo = pedido.codigo,
                tipo = pedido.tipo.name,
                estado = pedido.estado.name,
                horaCreacion = pedido.horaCreacion,
                horaCierre = pedido.horaCierre,
                duracionMinutos = if (pedido.horaCierre != null)
                    ChronoUnit.MINUTES.between(pedido.horaCreacion, pedido.horaCierre) else null,
                mesaId = pedido.mesa?.id,
                mesaNumero = pedido.mesa?.numero,
                clienteNombre = pedido.clienteNombre,
                subtotal = pedido.subtotal,
                descuento = pedido.descuento,
                total = pedido.total,
                metodoPago = metodoPago,
                items = itemsActivos,
                itemsAnulados = itemsAnulados,
                notas = pedido.notas
            )
        }

        val totalVentas = pedidosPagados.fold(BigDecimal.ZERO) { acc, pedido -> acc.add(pedido.total) }
        val cantidadPedidos = pedidosPagados.size
        val cantidadItems = pedidosPagados.sumOf { pedido ->
            detallesByPedido[pedido.id].orEmpty().filter { !it.anulado }.sumOf { it.cantidad }
        }
        val mesasAtendidas = pedidosPagados.mapNotNull { it.mesa?.id }.distinct().size

        val ticketPromedio = if (cantidadPedidos > 0) {
            totalVentas.divide(BigDecimal(cantidadPedidos), 2, RoundingMode.HALF_UP)
        } else {
            BigDecimal.ZERO
        }

        val pedidosPorTipo = mapOf(
            "MESA" to pedidosPagados.count { it.tipo == Pedido.TipoPedido.MESA },
            "LLEVAR" to pedidosPagados.count { it.tipo == Pedido.TipoPedido.LLEVAR },
            "DELIVERY" to pedidosPagados.count { it.tipo == Pedido.TipoPedido.DELIVERY }
        )

        val ventasPorHoraMap = (0..23).associateWith { Pair(BigDecimal.ZERO, 0) }.toMutableMap()
        pedidosPagados.forEach { pedido ->
            val hour = pedido.horaCreacion.hour
            val current = ventasPorHoraMap[hour] ?: Pair(BigDecimal.ZERO, 0)
            ventasPorHoraMap[hour] = Pair(current.first.add(pedido.total), current.second + 1)
        }

        val ventasPorHora = (0..23).map { hour ->
            val values = ventasPorHoraMap[hour] ?: Pair(BigDecimal.ZERO, 0)
            WaiterVentaHoraResponse(
                hora = hour,
                horaLabel = "${hour.toString().padStart(2, '0')}h",
                ventas = values.first,
                pedidos = values.second
            )
        }

        val horaInicio = pedidosOrdenados.minByOrNull { it.horaCreacion }?.horaCreacion
        val horaFin = pedidosOrdenados.maxOfOrNull { it.horaCierre ?: it.horaCreacion }
        val duracionMinutos = if (horaInicio != null && horaFin != null) {
            ChronoUnit.MINUTES.between(horaInicio, horaFin)
        } else {
            0L
        }

        val baselineVentas = pedidosBaseline.fold(BigDecimal.ZERO) { acc, pedido -> acc.add(pedido.total) }
        val baselinePedidos = pedidosBaseline.size
        val promedioVentasDiarias7d = baselineVentas.divide(BigDecimal(7), 2, RoundingMode.HALF_UP)
        val promedioTicket7d = if (baselinePedidos > 0) {
            baselineVentas.divide(BigDecimal(baselinePedidos), 2, RoundingMode.HALF_UP)
        } else {
            BigDecimal.ZERO
        }

        val diasPeriodo = ChronoUnit.DAYS.between(fechaInicio, fechaFin) + 1
        val promedioVentasDiariasActual = if (diasPeriodo > 0) {
            totalVentas.divide(BigDecimal(diasPeriodo), 2, RoundingMode.HALF_UP)
        } else {
            totalVentas
        }

        val caidaVentasVs7dPorcentaje = porcentajeCaida(promedioVentasDiariasActual, promedioVentasDiarias7d)
        val caidaTicketVs7dPorcentaje = porcentajeCaida(ticketPromedio, promedioTicket7d)

        val inactividadMinutos = if (fechaFin == LocalDate.now() && horaFin != null) {
            ChronoUnit.MINUTES.between(horaFin, LocalDateTime.now()).coerceAtLeast(0)
        } else {
            0L
        }

        val semaforoVentas = resolverSemaforoPorCaida(caidaVentasVs7dPorcentaje)
        val semaforoTicket = resolverSemaforoPorCaida(caidaTicketVs7dPorcentaje)
        val semaforoRitmo = resolverSemaforoRitmo(inactividadMinutos)

        val mensajesAlertas = buildList {
            if (semaforoVentas != "VERDE") {
                add("Ventas por debajo del promedio de 7 dias (${caidaVentasVs7dPorcentaje.toPlainString()}%)")
            }
            if (semaforoTicket != "VERDE") {
                add("Ticket promedio por debajo de referencia 7 dias (${caidaTicketVs7dPorcentaje.toPlainString()}%)")
            }
            if (semaforoRitmo != "VERDE") {
                add("Inactividad mayor al umbral: ${inactividadMinutos} minutos")
            }
        }

        val pedidosPagadosIds = pedidosPagados.map { it.id }.toSet()
        val metodoAcumulado = mutableMapOf<String, Pair<Int, BigDecimal>>()
        pedidosPagados.forEach { pedido ->
            val pago = pagosByPedido[pedido.id]
                ?.sortedByDescending { it.fechaPago }
                ?.firstOrNull()
            val metodo = pago?.metodoPago?.name ?: "SIN_PAGO"
            val actual = metodoAcumulado[metodo] ?: Pair(0, BigDecimal.ZERO)
            metodoAcumulado[metodo] = Pair(actual.first + 1, actual.second.add(pedido.total))
        }
        val mixPagos = metodoAcumulado
            .map { (metodo, values) ->
                val porcentaje = if (cantidadPedidos > 0) {
                    BigDecimal(values.first)
                        .multiply(BigDecimal(100))
                        .divide(BigDecimal(cantidadPedidos), 2, RoundingMode.HALF_UP)
                } else {
                    BigDecimal.ZERO
                }
                WaiterPagoMixResponse(
                    metodo = metodo,
                    cantidadPedidos = values.first,
                    total = values.second,
                    porcentaje = porcentaje
                )
            }
            .sortedByDescending { it.total }

        val topProductos = detallesByPedido
            .filterKeys { it in pedidosPagadosIds }
            .values
            .flatten()
            .filter { !it.anulado }
            .groupBy { it.productoNombre }
            .map { (productoNombre, detalles) ->
                WaiterTopProductoResponse(
                    productoNombre = productoNombre,
                    cantidad = detalles.sumOf { it.cantidad },
                    total = detalles.fold(BigDecimal.ZERO) { acc, item -> acc.add(item.subtotal) }
                )
            }
            .sortedByDescending { it.cantidad }
            .take(5)

        val sede = mozo.sede ?: pedidosOrdenados.firstOrNull()?.sedeOrigen

        return WaiterKardexResponse(
            mozoId = mozo.id,
            mozoNombre = "${mozo.nombres} ${mozo.apellidos}",
            mozoRol = mozo.rol.name,
            mozoAvatar = "${mozo.nombres.firstOrNull() ?: 'M'}${mozo.apellidos.firstOrNull() ?: 'Z'}",
            sedeId = sede?.id,
            sedeNombre = sede?.nombre ?: "-",
            fechaInicio = fechaInicio.toString(),
            fechaFin = fechaFin.toString(),
            horaInicio = horaInicio,
            horaFin = horaFin,
            duracionMinutos = duracionMinutos,
            totalVentas = totalVentas,
            cantidadPedidos = cantidadPedidos,
            ticketPromedio = ticketPromedio,
            cantidadItems = cantidadItems,
            mesasAtendidas = mesasAtendidas,
            pedidosPorTipo = pedidosPorTipo,
            ventasPorHora = ventasPorHora,
            mixPagos = mixPagos,
            topProductos = topProductos,
            alertas = WaiterAlertasResponse(
                caidaVentasVs7dPorcentaje = caidaVentasVs7dPorcentaje,
                caidaTicketVs7dPorcentaje = caidaTicketVs7dPorcentaje,
                inactividadMinutos = inactividadMinutos,
                semaforoVentas = semaforoVentas,
                semaforoTicket = semaforoTicket,
                semaforoRitmo = semaforoRitmo,
                mensajes = mensajesAlertas
            ),
            pedidos = pedidosResponse
        )
    }

    private fun resolveSedeId(currentUser: Usuario, sedeId: UUID?): UUID? {
        return when (currentUser.rol) {
            Usuario.RolUsuario.ADMIN_SISTEMA -> sedeId
            Usuario.RolUsuario.ADMIN_SEDE -> {
                val assignedSedeId = currentUser.sede?.id
                    ?: throw BusinessException("ADMIN_SEDE no tiene sede asignada")
                if (sedeId != null && sedeId != assignedSedeId) {
                    throw BusinessException("No tienes permisos para consultar otra sede")
                }
                assignedSedeId
            }
            else -> throw BusinessException("No tienes permisos para consultar kardex de mozos")
        }
    }

    private fun dateRange(fechaInicio: LocalDate, fechaFin: LocalDate) =
        Pair(fechaInicio.atStartOfDay(), fechaFin.atTime(LocalTime.MAX))

    private fun porcentajeCaida(valorActual: BigDecimal, valorReferencia: BigDecimal): BigDecimal {
        if (valorReferencia <= BigDecimal.ZERO) return BigDecimal.ZERO
        if (valorActual >= valorReferencia) return BigDecimal.ZERO

        return valorReferencia
            .subtract(valorActual)
            .multiply(BigDecimal(100))
            .divide(valorReferencia, 2, RoundingMode.HALF_UP)
    }

    private fun resolverSemaforoPorCaida(caidaPorcentaje: BigDecimal): String {
        return when {
            caidaPorcentaje >= BigDecimal("25") -> "ROJO"
            caidaPorcentaje >= BigDecimal("10") -> "AMARILLO"
            else -> "VERDE"
        }
    }

    private fun resolverSemaforoRitmo(inactividadMinutos: Long): String {
        return when {
            inactividadMinutos > 90 -> "ROJO"
            inactividadMinutos > 45 -> "AMARILLO"
            else -> "VERDE"
        }
    }

    private fun PedidoDetalle.toKardexItem() = WaiterItemKardexResponse(
        id = this.id,
        productoId = this.producto?.id,
        productoNombre = this.productoNombre,
        cantidad = this.cantidad,
        precioUnitario = this.productoPrecio,
        subtotal = this.subtotal,
        notas = this.notas
    )

    private fun PedidoDetalle.toKardexItemAnulado() = WaiterItemAnuladoResponse(
        itemId = this.id,
        productoNombre = this.productoNombre,
        cantidad = this.cantidad,
        monto = this.subtotal,
        motivo = this.motivoAnulacion,
        anuladoEn = this.anuladoEn
    )
}
