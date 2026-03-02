package com.example.quantifygourmet.service

import com.example.quantifygourmet.dto.response.*
import com.example.quantifygourmet.repository.*
import org.springframework.data.domain.PageRequest
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.math.BigDecimal
import java.math.RoundingMode
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.temporal.ChronoUnit
import java.util.*

@Service
class DashboardService(
    private val pedidoRepository: PedidoRepository,
    private val pedidoDetalleRepository: PedidoDetalleRepository,
    private val pagoRepository: PagoRepository,
    private val mesaRepository: MesaRepository
) {

    /**
     * Obtiene los KPIs principales del dashboard con tendencias
     */
    @Transactional(readOnly = true)
    fun getKpis(sedeId: UUID?, periodo: String, fechaInicio: LocalDate?, fechaFin: LocalDate?): DashboardKpisResponse {
        val (inicio, fin) = calcularRangoFechas(periodo, fechaInicio, fechaFin)
        
        // Obtener KPIs del período actual
        val kpisActuales = pedidoRepository.getKpisPedidos(sedeId, inicio.atStartOfDay(), fin.atTime(LocalTime.MAX))
        
        // Calcular período anterior para tendencias
        val (inicioAnterior, finAnterior) = calcularPeriodoAnterior(inicio, fin)
        val kpisAnteriores = pedidoRepository.getKpisPedidos(sedeId, inicioAnterior.atStartOfDay(), finAnterior.atTime(LocalTime.MAX))
        
        // Calcular ocupación
        val ocupacionActual = calcularOcupacion(sedeId)
        val ocupacionAnterior = calcularOcupacion(sedeId) // TODO: Podría calcularse por período si se guarda histórico
        
        // Calcular tendencias
        val tendencias = TendenciasKpiResponse(
            ventas = calcularTendenciaPorcentaje(kpisActuales.getVentas(), kpisAnteriores.getVentas()),
            ordenes = calcularTendenciaPorcentaje(
                BigDecimal(kpisActuales.getOrdenes()), 
                BigDecimal(kpisAnteriores.getOrdenes())
            ),
            ticket = calcularTendenciaPorcentaje(kpisActuales.getTicketPromedio(), kpisAnteriores.getTicketPromedio()),
            ocupacion = calcularTendenciaPorcentaje(BigDecimal(ocupacionActual), BigDecimal(ocupacionAnterior))
        )
        
        return DashboardKpisResponse(
            ventasTotales = kpisActuales.getVentas(),
            totalOrdenes = kpisActuales.getOrdenes().toInt(),
            ticketPromedio = kpisActuales.getTicketPromedio(),
            ocupacion = ocupacionActual,
            tendencias = tendencias,
            periodo = periodo,
            sedeId = sedeId
        )
    }

    /**
     * Obtiene las ventas por hora para un día específico
     */
    @Transactional(readOnly = true)
    fun getVentasPorHora(sedeId: UUID?, fecha: LocalDate): List<VentaHoraResponse> {
        val resultados = pedidoRepository.getVentasPorHora(sedeId, fecha)
        return completarHoras(resultados)
    }

    /**
     * Obtiene las ventas por hora agregadas en un periodo
     */
    @Transactional(readOnly = true)
    fun getVentasPorHoraPeriodo(
        sedeId: UUID?,
        periodo: String,
        fechaInicio: LocalDate?,
        fechaFin: LocalDate?
    ): List<VentaHoraResponse> {
        val (inicio, fin) = calcularRangoFechas(periodo, fechaInicio, fechaFin)
        val resultados = pedidoRepository.getVentasPorHoraEnRango(
            sedeId,
            inicio.atStartOfDay(),
            fin.atTime(LocalTime.MAX)
        )
        return completarHoras(resultados)
    }

    /**
     * Obtiene los productos más vendidos
     */
    @Transactional(readOnly = true)
    fun getTopProductos(sedeId: UUID?, fechaInicio: LocalDate, fechaFin: LocalDate, limit: Int): List<TopProductoResponse> {
        val pageable = PageRequest.of(0, limit)
        return pedidoDetalleRepository.findTopProductos(
            sedeId,
            fechaInicio.atStartOfDay(),
            fechaFin.plusDays(1).atStartOfDay(),
            pageable
        )
    }

    /**
     * Obtiene el ranking de mozos con métricas de rendimiento
     */
    @Transactional(readOnly = true)
    fun getTopMozos(sedeId: UUID?, fechaInicio: LocalDate, fechaFin: LocalDate, limit: Int): List<TopMozoResponse> {
        val pageable = PageRequest.of(0, limit)
        val resultados = pedidoRepository.getTopMozos(
            sedeId,
            fechaInicio.atStartOfDay(),
            fechaFin.atTime(LocalTime.MAX),
            pageable
        )
        
        return resultados.map { mozo ->
            val pedidos = mozo.getPedidos().toInt()
            val ventas = mozo.getVentas()
            val ticketPromedio = if (pedidos > 0) {
                ventas.divide(BigDecimal(pedidos), 2, RoundingMode.HALF_UP)
            } else BigDecimal.ZERO
            
            // Rating = eficiencia (ingresos por pedido normalizado)
            val rating = if (pedidos > 0) {
                ventas.divide(BigDecimal(pedidos), 2, RoundingMode.HALF_UP).toDouble()
            } else 0.0
            
            // Calcular turnover promedio (horaEnvioCocina a horaEntrega)
            val turnover = calcularTurnoverMozo(mozo.getMozoId(), fechaInicio, fechaFin, sedeId)
            
            TopMozoResponse(
                mozoId = mozo.getMozoId(),
                nombre = mozo.getNombre(),
                iniciales = "${mozo.getInicialNombre()}${mozo.getInicialApellido()}",
                ventasTotal = ventas,
                cantidadPedidos = pedidos,
                ticketPromedio = ticketPromedio,
                rating = rating,
                turnover = turnover
            )
        }
    }

    /**
     * Obtiene los picos de demanda para el heatmap
     */
    @Transactional(readOnly = true)
    fun getPicosDemanda(sedeId: UUID?, dias: Int): List<PicoDemandaResponse> {
        val fin = LocalDate.now()
        val inicio = fin.minusDays(dias.toLong())
        
        val resultados = pedidoRepository.getVentasPorDiaYHora(
            sedeId,
            inicio.atStartOfDay(),
            fin.atTime(LocalTime.MAX)
        )
        
        // Agrupar por día de la semana (0=Domingo, 6=Sábado)
        val diasSemana = mapOf(
            0 to "DOMINGO",
            1 to "LUNES",
            2 to "MARTES",
            3 to "MIERCOLES",
            4 to "JUEVES",
            5 to "VIERNES",
            6 to "SABADO"
        )
        
        // Agrupar datos por día
        val datosPorDia = resultados.groupBy { it[0] as Int }
        
        return diasSemana.map { (numeroDia, nombreDia) ->
            val datosDia = datosPorDia[numeroDia] ?: emptyList()
            
            // Encontrar horas pico (top 4 horas con más pedidos)
            val horasPico = datosDia
                .sortedByDescending { (it[2] as Number).toLong() }
                .take(4)
                .map { (it[1] as Number).toInt() }
                .sorted()
            
            PicoDemandaResponse(
                dia = nombreDia,
                horas = horasPico
            )
        }
    }

    /**
     * Obtiene la distribución de tipos de pedido
     */
    @Transactional(readOnly = true)
    fun getTiposPedido(sedeId: UUID?, fechaInicio: LocalDate, fechaFin: LocalDate): List<TipoPedidoResponse> {
        val resultados = pedidoRepository.getTiposPedido(
            sedeId,
            fechaInicio.atStartOfDay(),
            fechaFin.atTime(LocalTime.MAX)
        )
        
        val total = resultados.sumOf { it.getCantidad() }.toDouble()
        
        return resultados.map { tipo ->
            val cantidad = tipo.getCantidad().toInt()
            TipoPedidoResponse(
                tipo = tipo.getTipo(),
                cantidad = cantidad,
                porcentaje = if (total > 0) (cantidad / total * 100) else 0.0
            )
        }
    }

    /**
     * Obtiene la distribución de métodos de pago
     */
    @Transactional(readOnly = true)
    fun getMetodosPago(sedeId: UUID?, fechaInicio: LocalDate, fechaFin: LocalDate): List<MetodoPagoResponse> {
        val resultados = pagoRepository.getMetodosPago(
            sedeId,
            fechaInicio.atStartOfDay(),
            fechaFin.atTime(LocalTime.MAX)
        )
        
        val total = resultados.sumOf { it.getMonto() }.toDouble()
        
        return resultados.map { metodo ->
            val monto = metodo.getMonto()
            MetodoPagoResponse(
                metodo = metodo.getMetodo(),
                monto = monto,
                porcentaje = if (total > 0) (monto.toDouble() / total * 100) else 0.0
            )
        }
    }

    /**
     * Obtiene el estado actual de las mesas
     */
    @Transactional(readOnly = true)
    fun getEstadoMesas(sedeId: UUID?): EstadoMesasResponse {
        val conteos = mesaRepository.countByEstado(sedeId)
        val total = mesaRepository.countActivas(sedeId)
        
        val conteoMap = conteos.associate { 
            (it[0] as String) to (it[1] as Number).toInt() 
        }
        
        val libres = conteoMap["LIBRE"] ?: 0
        val ocupadas = conteoMap["OCUPADA"] ?: 0
        val reservadas = conteoMap["RESERVADA"] ?: 0
        
        val porcentajeOcupacion = if (total > 0) {
            (ocupadas.toDouble() / total.toDouble() * 100)
        } else 0.0
        
        return EstadoMesasResponse(
            libres = libres,
            ocupadas = ocupadas,
            reservadas = reservadas,
            total = total.toInt(),
            porcentajeOcupacion = porcentajeOcupacion
        )
    }

    // ═══════════════════════════════════════════════════════
    // MÉTODOS PRIVADOS AUXILIARES
    // ═══════════════════════════════════════════════════════

    /**
     * Calcula el rango de fechas según el período seleccionado
     */
    private fun calcularRangoFechas(
        periodo: String, 
        fechaInicio: LocalDate?, 
        fechaFin: LocalDate?
    ): Pair<LocalDate, LocalDate> {
        val hoy = LocalDate.now()
        
        return when (periodo.uppercase()) {
            "HOY" -> Pair(hoy, hoy)
            "AYER" -> {
                val ayer = hoy.minusDays(1)
                Pair(ayer, ayer)
            }
            "ULTIMOS_7_DIAS" -> Pair(hoy.minusDays(6), hoy)
            "ESTE_MES" -> Pair(hoy.withDayOfMonth(1), hoy.withDayOfMonth(hoy.lengthOfMonth()))
            "RANGO" -> {
                if (fechaInicio == null || fechaFin == null) {
                    throw IllegalArgumentException("Para período RANGO se requieren fechaInicio y fechaFin")
                }
                Pair(fechaInicio, fechaFin)
            }
            else -> Pair(hoy, hoy) // Default a hoy
        }
    }

    private fun completarHoras(resultados: List<VentaHoraProjection>): List<VentaHoraResponse> {
        val ventasPorHora = resultados.associateBy { it.getHora() }
        return (0..23).map { hora ->
            val venta = ventasPorHora[hora]
            VentaHoraResponse(
                hora = hora,
                ventas = venta?.getVentas() ?: BigDecimal.ZERO,
                pedidos = venta?.getPedidos()?.toInt() ?: 0
            )
        }
    }

    /**
     * Calcula el período anterior para comparar tendencias
     */
    private fun calcularPeriodoAnterior(inicio: LocalDate, fin: LocalDate): Pair<LocalDate, LocalDate> {
        val dias = ChronoUnit.DAYS.between(inicio, fin) + 1
        val inicioAnterior = inicio.minusDays(dias)
        val finAnterior = inicio.minusDays(1)
        return Pair(inicioAnterior, finAnterior)
    }

    /**
     * Calcula el porcentaje de tendencia entre dos valores
     */
    private fun calcularTendenciaPorcentaje(actual: BigDecimal, anterior: BigDecimal): Double {
        if (anterior.compareTo(BigDecimal.ZERO) == 0) {
            return if (actual.compareTo(BigDecimal.ZERO) > 0) 100.0 else 0.0
        }
        return actual.subtract(anterior)
            .divide(anterior, 4, RoundingMode.HALF_UP)
            .multiply(BigDecimal(100))
            .toDouble()
    }

    /**
     * Calcula el porcentaje de ocupación actual
     */
    private fun calcularOcupacion(sedeId: UUID?): Double {
        val estado = getEstadoMesas(sedeId)
        return if (estado.total > 0) {
            (estado.ocupadas.toDouble() / estado.total.toDouble() * 100)
        } else 0.0
    }

    /**
     * Calcula el tiempo promedio (turnover) de un mozo
     * Desde horaEnvioCocina hasta horaEntrega
     */
    private fun calcularTurnoverMozo(mozoId: UUID, inicio: LocalDate, fin: LocalDate, sedeId: UUID?): Double {
        // Obtener pedidos del mozo con horaEnvioCocina y horaEntrega
        val pedidos = pedidoRepository.findAllByMozoId(mozoId)
            .filter { pedido ->
                val fechaPedido = pedido.horaCreacion.toLocalDate()
                fechaPedido >= inicio && fechaPedido <= fin &&
                pedido.estado.name == "PAGADO" &&
                (sedeId == null || pedido.sedeOrigen.id == sedeId) &&
                pedido.horaEnvioCocina != null &&
                pedido.horaEntrega != null
            }
        
        if (pedidos.isEmpty()) return 0.0
        
        val minutosTotales = pedidos.sumOf { pedido ->
            val envio = pedido.horaEnvioCocina!!
            val entrega = pedido.horaEntrega!!
            ChronoUnit.MINUTES.between(envio, entrega)
        }
        
        return minutosTotales.toDouble() / pedidos.size.toDouble()
    }
}
