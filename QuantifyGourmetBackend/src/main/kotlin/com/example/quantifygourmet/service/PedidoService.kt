package com.example.quantifygourmet.service

import com.example.quantifygourmet.dto.request.*
import com.example.quantifygourmet.dto.response.OperacionCobroItemResponse
import com.example.quantifygourmet.dto.response.OperacionCobroMetodoResponse
import com.example.quantifygourmet.dto.response.OperacionCobroResumenResponse
import com.example.quantifygourmet.dto.response.PedidoHistorialDiarioResponse
import com.example.quantifygourmet.dto.response.PedidoHistorialItemResponse
import com.example.quantifygourmet.dto.response.PedidoHistorialResumenResponse
import com.example.quantifygourmet.dto.response.PedidoHistorialResponse
import com.example.quantifygourmet.dto.response.PedidoOperativoActividadItemResponse
import com.example.quantifygourmet.dto.response.PedidoOperativoActividadItemStatsResponse
import com.example.quantifygourmet.dto.response.PedidoOperativoActividadResponse
import com.example.quantifygourmet.dto.response.PedidoOperativoAdendaResponse
import com.example.quantifygourmet.dto.response.PedidoOperativoItemStatsResponse
import com.example.quantifygourmet.dto.response.PedidoOperativoResponse
import com.example.quantifygourmet.dto.response.PedidoResumenCobrosPedidoResponse
import com.example.quantifygourmet.dto.response.PedidoResumenCobrosResponse
import com.example.quantifygourmet.dto.response.PedidoDetalleResponse
import com.example.quantifygourmet.dto.response.PedidoResponse
import com.example.quantifygourmet.dto.response.TipoActividadOperativa
import com.example.quantifygourmet.dto.websocket.TipoEventoCocina
import com.example.quantifygourmet.dto.websocket.TipoEventoPedidoOperativo
import com.example.quantifygourmet.entity.Mesa
import com.example.quantifygourmet.entity.Menu
import com.example.quantifygourmet.entity.Pedido
import com.example.quantifygourmet.entity.PedidoDetalle
import com.example.quantifygourmet.entity.Producto
import com.example.quantifygourmet.entity.Sede
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.exception.ResourceNotFoundException
import com.example.quantifygourmet.repository.*
import com.example.quantifygourmet.security.SecurityUtils
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.math.BigDecimal
import java.time.Clock
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.util.*

@Service
class PedidoService(
    private val pedidoRepository: PedidoRepository,
    private val pedidoDetalleRepository: PedidoDetalleRepository,
    private val pagoRepository: PagoRepository,
    private val pagoDetalleItemRepository: PagoDetalleItemRepository,
    private val sedeRepository: SedeRepository,
    private val mesaRepository: MesaRepository,
    private val usuarioRepository: UsuarioRepository,
    private val productoRepository: ProductoRepository,
    private val menuRepository: MenuRepository,
    private val menuItemRepository: MenuItemRepository,
    private val webSocketService: WebSocketService,
    private val securityUtils: SecurityUtils,
    private val clock: Clock
) {

    @Transactional(readOnly = true)
    fun findAll(): List<PedidoResponse> {
        return pedidoRepository.findAll().map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun findById(id: UUID): PedidoResponse {
        val pedido = pedidoRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Pedido", id.toString()) }
        return pedido.toResponse()
    }

    @Transactional(readOnly = true)
    fun getResumenCobrosByPedidoId(id: UUID): PedidoResumenCobrosResponse {
        val pedido = pedidoRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Pedido", id.toString()) }

        val pagos = pagoRepository.findAllByPedidoId(id)
            .filter { it.estado == com.example.quantifygourmet.entity.Pago.EstadoPago.COMPLETADO }
        val detalleCobros = pagoDetalleItemRepository.findAllByPedidoDetallePedidoId(id)

        val totalPagado = detalleCobros.sumOf { it.monto }
        val totalPendiente = pedido.total.subtract(totalPagado).max(BigDecimal.ZERO)

        val operaciones = pagos
            .groupBy { it.operacionPagoId }
            .map { (operacionPagoId, pagosOperacion) ->
                val fechaOperacion = pagosOperacion.minByOrNull { it.fechaPago }?.fechaPago
                    ?: throw BusinessException("No se pudo calcular fecha de operacion $operacionPagoId")

                val itemsOperacion = detalleCobros
                    .filter { it.operacionPagoId == operacionPagoId }
                    .map {
                        OperacionCobroItemResponse(
                            pagoDetalleItemId = it.id,
                            pedidoDetalleId = it.pedidoDetalle.id,
                            productoNombre = it.pedidoDetalle.productoNombre,
                            cantidad = it.cantidad,
                            precioUnitario = it.pedidoDetalle.productoPrecio,
                            monto = it.monto,
                            notas = it.pedidoDetalle.notas
                        )
                    }

                OperacionCobroResumenResponse(
                    operacionPagoId = operacionPagoId,
                    fechaOperacion = fechaOperacion,
                    totalOperacion = pagosOperacion.sumOf { it.monto },
                    propina = pagosOperacion.sumOf { it.propina },
                    vuelto = pagosOperacion.sumOf { it.vuelto ?: BigDecimal.ZERO },
                    metodos = pagosOperacion.map {
                        OperacionCobroMetodoResponse(
                            pagoId = it.id,
                            metodoPago = it.metodoPago.name,
                            monto = it.monto,
                            referencia = it.referencia,
                            montoRecibido = it.montoRecibido,
                            vuelto = it.vuelto
                        )
                    },
                    items = itemsOperacion
                )
            }
            .sortedByDescending { it.fechaOperacion }

        return PedidoResumenCobrosResponse(
            pedido = PedidoResumenCobrosPedidoResponse(
                id = pedido.id,
                codigo = pedido.codigo,
                estado = pedido.estado.name,
                tipo = pedido.tipo.name,
                sedeOrigenId = pedido.sedeOrigen.id,
                sedeOrigenNombre = pedido.sedeOrigen.nombre,
                mesaNumero = pedido.mesa?.numero,
                mozoNombre = "${pedido.mozo.nombres} ${pedido.mozo.apellidos}",
                horaCreacion = pedido.horaCreacion
            ),
            total = pedido.total,
            totalPagado = totalPagado,
            totalPendiente = totalPendiente,
            operaciones = operaciones
        )
    }

    @Transactional(readOnly = true)
    fun findBySede(sedeId: UUID): List<PedidoResponse> {
        return pedidoRepository.findAllBySedeOrigenId(sedeId)
            .map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun findPedidosActivosBySede(sedeId: UUID): List<PedidoResponse> {
        return pedidoRepository.findPedidosActivosBySede(sedeId)
            .map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun findPendientesPagoBySede(sedeId: UUID): List<PedidoResponse> {
        return pedidoRepository
            .findAllBySedeOrigenIdAndEstadoIn(
                sedeId,
                listOf(Pedido.EstadoPedido.PENDIENTE, Pedido.EstadoPedido.ENTREGADO)
            )
            .sortedByDescending { it.horaCreacion }
            .map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun findOperativosBySede(
        sedeId: UUID,
        tipos: String?,
        onlyActive: Boolean,
        order: String
    ): List<PedidoOperativoResponse> {
        val tiposPedido = resolveTipos(tipos)
        val estados = resolveEstadosOperativos(onlyActive)
        val direction = resolveOrderDirection(order)

        val pedidos = pedidoRepository.findAllBySedeOrigenIdAndEstadoInAndTipoIn(
            sedeId = sedeId,
            estados = estados,
            tipos = tiposPedido,
            sort = Sort.by(
                Sort.Order(direction, "horaCreacion"),
                Sort.Order(direction, "id")
            )
        )

        if (pedidos.isEmpty()) {
            return emptyList()
        }

        val detallesByPedidoId = pedidoDetalleRepository.findAllByPedidoIdIn(pedidos.map { it.id })
            .groupBy { it.pedido.id }

        return pedidos.map { pedido ->
            pedido.toOperativoResponse(detallesByPedidoId[pedido.id].orEmpty())
        }
    }

    @Transactional(readOnly = true)
    fun findOperativeActivitiesBySede(
        sedeId: UUID,
        tipos: String?,
        onlyActive: Boolean,
        order: String
    ): List<PedidoOperativoActividadResponse> {
        val tiposPedido = resolveTipos(tipos)
        val estados = resolveEstadosOperativos(onlyActive)
        val direction = resolveOrderDirection(order)

        val pedidos = pedidoRepository.findAllBySedeOrigenIdAndEstadoInAndTipoIn(
            sedeId = sedeId,
            estados = estados,
            tipos = tiposPedido,
            sort = Sort.by(
                Sort.Order(direction, "horaCreacion"),
                Sort.Order(direction, "id")
            )
        )

        if (pedidos.isEmpty()) {
            return emptyList()
        }

        val detallesByPedidoId = pedidoDetalleRepository.findAllByPedidoIdIn(pedidos.map { it.id })
            .groupBy { it.pedido.id }

        val actividades = pedidos.flatMap { pedido ->
            pedido.toOperativeActivities(detallesByPedidoId[pedido.id].orEmpty())
        }

        val sorted = actividades.sortedWith(
            compareBy<PedidoOperativoActividadResponse> { it.timestampActividad }
                .thenBy { it.activityId }
        )

        return if (direction == Sort.Direction.ASC) sorted else sorted.asReversed()
    }

    /**
     * Obtiene el historial completo de pedidos del día para el timeline
     */
    @Transactional(readOnly = true)
    fun findHistorialDiario(
        sedeId: UUID,
        fecha: LocalDate?,
        tipos: List<String>?,
        estados: List<String>?
    ): PedidoHistorialDiarioResponse {
        // Determinar rango de fecha (día completo)
        val fechaConsulta = fecha ?: LocalDate.now(clock)
        val inicio = fechaConsulta.atStartOfDay()
        val fin = fechaConsulta.atTime(LocalTime.MAX)

        // Parsear tipos a enums (solo si hay valores)
        val tiposFilter = tipos?.filter { it.isNotBlank() }?.map {
            Pedido.TipoPedido.valueOf(it)
        }?.takeIf { it.isNotEmpty() }

        // Parsear estados a enums (solo si hay valores)
        val estadosFilter = estados?.filter { it.isNotBlank() }?.map {
            Pedido.EstadoPedido.valueOf(it)
        }?.takeIf { it.isNotEmpty() }

        // Obtener pedidos usando el método apropiado según los filtros
        val pedidos = when {
            // Sin filtros - traer todos
            tiposFilter == null && estadosFilter == null -> {
                pedidoRepository.findAllBySedeOrigenIdAndHoraCreacionBetweenOrderByHoraCreacionDesc(
                    sedeId = sedeId,
                    inicio = inicio,
                    fin = fin
                )
            }
            // Solo filtro de tipos
            tiposFilter != null && estadosFilter == null -> {
                pedidoRepository.findAllBySedeOrigenIdAndTipoInAndHoraCreacionBetweenOrderByHoraCreacionDesc(
                    sedeId = sedeId,
                    tipos = tiposFilter,
                    inicio = inicio,
                    fin = fin
                )
            }
            // Solo filtro de estados
            tiposFilter == null && estadosFilter != null -> {
                pedidoRepository.findAllBySedeOrigenIdAndEstadoInAndHoraCreacionBetweenOrderByHoraCreacionDesc(
                    sedeId = sedeId,
                    estados = estadosFilter,
                    inicio = inicio,
                    fin = fin
                )
            }
            // Ambos filtros
            else -> {
                pedidoRepository.findAllBySedeOrigenIdAndTipoInAndEstadoInAndHoraCreacionBetweenOrderByHoraCreacionDesc(
                    sedeId = sedeId,
                    tipos = tiposFilter!!,
                    estados = estadosFilter!!,
                    inicio = inicio,
                    fin = fin
                )
            }
        }

        // Obtener detalles de todos los pedidos
        val pedidoIds = pedidos.map { it.id }
        val detallesByPedidoId = if (pedidoIds.isNotEmpty()) {
            pedidoDetalleRepository.findAllByPedidoIdIn(pedidoIds)
                .groupBy { it.pedido.id }
        } else {
            emptyMap()
        }

        // Convertir a responses
        val pedidosResponse = pedidos.map { pedido ->
            pedido.toHistorialResponse(detallesByPedidoId[pedido.id].orEmpty())
        }

        // Calcular resumen
        val pedidosPagados = pedidos.filter { it.estado == Pedido.EstadoPedido.PAGADO }
        val pedidosAnulados = pedidos.filter { it.estado == Pedido.EstadoPedido.ANULADO }
        val pedidosActivos = pedidos.filter {
            it.estado == Pedido.EstadoPedido.PENDIENTE || it.estado == Pedido.EstadoPedido.ENTREGADO
        }

        val totalVendido = pedidosPagados.sumOf { it.total }
        val ticketPromedio = if (pedidosPagados.isNotEmpty()) {
            totalVendido.divide(BigDecimal(pedidosPagados.size), 2, java.math.RoundingMode.HALF_UP)
        } else {
            BigDecimal.ZERO
        }

        val porTipo = pedidosPagados.groupBy { it.tipo.name }
            .mapValues { (_, pedidosTipo) -> pedidosTipo.sumOf { it.total } }

        val cantidadPorTipo = pedidos.groupBy { it.tipo.name }
            .mapValues { (_, pedidosTipo) -> pedidosTipo.size }

        val resumen = PedidoHistorialResumenResponse(
            totalVendido = totalVendido,
            totalPedidos = pedidos.size,
            pedidosPagados = pedidosPagados.size,
            pedidosAnulados = pedidosAnulados.size,
            pedidosActivos = pedidosActivos.size,
            ticketPromedio = ticketPromedio,
            porTipo = porTipo,
            cantidadPorTipo = cantidadPorTipo
        )

        return PedidoHistorialDiarioResponse(
            pedidos = pedidosResponse,
            resumen = resumen
        )
    }

    @Transactional
    fun create(request: CreatePedidoRequest): PedidoResponse {
        val tipoPedido = Pedido.TipoPedido.valueOf(request.tipo)

        // Validar que tenga al menos un item (normal o improvisado)
        if (!request.tieneItems()) {
            throw BusinessException("El pedido debe tener al menos un item")
        }

        // Validar sede origen
        val sedeOrigen = sedeRepository.findByActivoTrueAndId(request.sedeOrigenId)
            ?: throw ResourceNotFoundException("Sede", request.sedeOrigenId.toString())

        val mozoId = securityUtils.getCurrentUserId() ?: request.mozoId
            ?: throw BusinessException("No se pudo determinar el mozo autenticado")

        // Validar mozo
        val mozo = usuarioRepository.findById(mozoId)
            .orElseThrow { ResourceNotFoundException("Usuario", mozoId.toString()) }
        if (!mozo.activo) {
            throw BusinessException("El mozo no está activo")
        }

        if (tipoPedido == Pedido.TipoPedido.MESA && request.mesaId == null) {
            throw BusinessException("Los pedidos tipo MESA requieren mesaId")
        }

        if (tipoPedido != Pedido.TipoPedido.MESA && request.mesaId != null) {
            throw BusinessException("Los pedidos tipo ${request.tipo} no deben incluir mesaId")
        }

        // Validar mesa si es pedido en mesa
        val mesa = request.mesaId?.let {
            val mesaEncontrada = mesaRepository.findById(it)
                .orElseThrow { ResourceNotFoundException("Mesa", it.toString()) }

            if (mesaEncontrada.sede.id != sedeOrigen.id) {
                throw BusinessException("La mesa no pertenece a la sede de origen")
            }

            if (mesaEncontrada.estado == Mesa.EstadoMesa.INACTIVA) {
                throw BusinessException("La mesa está inactiva")
            }

            if (mesaEncontrada.estado == Mesa.EstadoMesa.OCUPADA) {
                throw BusinessException("La mesa ya está ocupada")
            }
            mesaEncontrada
        }

        // Generar código de pedido
        val codigo = generarCodigoPedido(request.tipo)

        // Crear pedido
        val pedido = Pedido(
            codigo = codigo,
            tipo = tipoPedido,
            sedeOrigen = sedeOrigen,
            sedeCocina = null, // Se determina por los items
            estado = Pedido.EstadoPedido.PENDIENTE,
            mesa = mesa,
            mozo = mozo,
            clienteNombre = request.clienteNombre,
            clienteTelefono = request.clienteTelefono,
            clienteDireccion = request.clienteDireccion,
            notas = request.notas
        )

        val savedPedido = pedidoRepository.save(pedido)

        val horaEnvio = LocalDateTime.now(clock)
        val (items, subtotalAgregado) = construirItemsPedido(
            pedido = savedPedido,
            tipoPedido = savedPedido.tipo,
            mozo = mozo,
            itemsRequest = request.items,
            itemsImprovisadosRequest = request.itemsImprovisados,
            horaEnvio = horaEnvio
        )

        pedidoDetalleRepository.saveAll(items)

        // Actualizar totales del pedido
        savedPedido.subtotal = subtotalAgregado
        savedPedido.total = subtotalAgregado // Por ahora sin descuento ni impuestos
        savedPedido.horaEnvioCocina = horaEnvio
        pedidoRepository.save(savedPedido)

        // Actualizar estado de la mesa si aplica
        mesa?.let {
            it.estado = Mesa.EstadoMesa.OCUPADA
            it.pedidoActual = savedPedido
            mesaRepository.save(it)
        }

        // Notificar por WebSocket
        webSocketService.notificarPedidoCreado(savedPedido)
        webSocketService.notificarPedidoEnviadoACocina(savedPedido, items)
        webSocketService.notificarPedidoOperativoActualizado(savedPedido, TipoEventoPedidoOperativo.CREADO)

        return savedPedido.toResponse()
    }

    @Transactional
    fun addItems(id: UUID, request: AddPedidoItemsRequest): PedidoResponse {
        if (!request.tieneItems()) {
            throw BusinessException("Debes enviar al menos un item para agregar")
        }

        val pedido = pedidoRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Pedido", id.toString()) }

        if (pedido.estado == Pedido.EstadoPedido.PAGADO) {
            throw BusinessException("No se pueden agregar items a un pedido pagado")
        }

        if (pedido.estado == Pedido.EstadoPedido.ANULADO) {
            throw BusinessException("No se pueden agregar items a un pedido anulado")
        }

        val usuarioId = securityUtils.getCurrentUserId()
            ?: throw BusinessException("No se pudo determinar el usuario autenticado")
        val usuario = usuarioRepository.findById(usuarioId)
            .orElseThrow { ResourceNotFoundException("Usuario", usuarioId.toString()) }

        val horaEnvio = LocalDateTime.now(clock)
        val (itemsNuevos, subtotalAgregado) = construirItemsPedido(
            pedido = pedido,
            tipoPedido = pedido.tipo,
            mozo = usuario,
            itemsRequest = request.items,
            itemsImprovisadosRequest = request.itemsImprovisados,
            horaEnvio = horaEnvio
        )

        pedidoDetalleRepository.saveAll(itemsNuevos)

        pedido.subtotal = pedido.subtotal.add(subtotalAgregado)
        pedido.total = pedido.total.add(subtotalAgregado)
        pedido.horaEnvioCocina = horaEnvio

        if (pedido.estado == Pedido.EstadoPedido.ENTREGADO) {
            pedido.estado = Pedido.EstadoPedido.PENDIENTE
            pedido.horaEntrega = null
        }

        if (!request.notasAdenda.isNullOrBlank()) {
            pedido.notas = listOfNotNull(pedido.notas, "ADENDA: ${request.notasAdenda}").joinToString(" | ")
        }

        val saved = pedidoRepository.save(pedido)
        webSocketService.notificarPedidoEnviadoACocina(saved, itemsNuevos, TipoEventoCocina.ADENDA)
        webSocketService.notificarPedidoOperativoActualizado(saved, TipoEventoPedidoOperativo.ADENDA)

        return saved.toResponse()
    }

    @Transactional
    fun marcarEntregado(id: UUID): PedidoResponse {
        val pedido = pedidoRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Pedido", id.toString()) }

        if (pedido.estado != Pedido.EstadoPedido.PENDIENTE) {
            throw BusinessException("El pedido no está en estado pendiente")
        }

        pedido.estado = Pedido.EstadoPedido.ENTREGADO
        pedido.horaEntrega = LocalDateTime.now(clock)

        val saved = pedidoRepository.save(pedido)

        // Notificar entrega por WebSocket
        webSocketService.notificarPedidoEntregado(saved)
        webSocketService.notificarPedidoOperativoActualizado(saved, TipoEventoPedidoOperativo.ACTUALIZADO)

        return saved.toResponse()
    }

    @Transactional
    fun marcarItemsEntregados(id: UUID, request: MarcarItemsEntregadosRequest): PedidoResponse {
        val pedido = pedidoRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Pedido", id.toString()) }

        if (pedido.estado == Pedido.EstadoPedido.PAGADO) {
            throw BusinessException("No se pueden marcar items de un pedido pagado")
        }

        if (pedido.estado == Pedido.EstadoPedido.ANULADO) {
            throw BusinessException("No se pueden marcar items de un pedido anulado")
        }

        val allItems = pedidoDetalleRepository.findAllByPedidoId(id)
        val horaEntrega = LocalDateTime.now(clock)

        // Si la lista está vacía, marcar TODOS los items pendientes como entregados
        val itemsAMarcar = if (request.itemIds.isEmpty()) {
            allItems.filter { !it.anulado && it.estadoCocina != PedidoDetalle.EstadoCocina.ENTREGADO }
        } else {
            // Validar que los IDs existen
            val itemsEncontrados = allItems.filter { it.id in request.itemIds }
            if (itemsEncontrados.size != request.itemIds.size) {
                throw BusinessException("Algunos items no existen o no pertenecen a este pedido")
            }
            itemsEncontrados
        }

        // Marcar items como entregados
        itemsAMarcar.forEach { item ->
            if (!item.anulado) {
                item.estadoCocina = PedidoDetalle.EstadoCocina.ENTREGADO
                item.horaEntrega = horaEntrega
            }
        }

        pedidoDetalleRepository.saveAll(itemsAMarcar)

        // Verificar si TODOS los items del pedido están entregados o anulados
        val todosItemsEntregadosOAnulados = allItems.all { 
            it.anulado || it.estadoCocina == PedidoDetalle.EstadoCocina.ENTREGADO 
        }

        // Auto-cambiar pedido a ENTREGADO si todos los items están entregados
        if (todosItemsEntregadosOAnulados && pedido.estado == Pedido.EstadoPedido.PENDIENTE) {
            pedido.estado = Pedido.EstadoPedido.ENTREGADO
            pedido.horaEntrega = horaEntrega
            webSocketService.notificarPedidoEntregado(pedido)
        }

        val saved = pedidoRepository.save(pedido)
        webSocketService.notificarPedidoOperativoActualizado(saved, TipoEventoPedidoOperativo.ACTUALIZADO)
        return saved.toResponse()
    }

    @Transactional
    fun anularPedido(id: UUID, request: AnularPedidoRequest, usuarioId: UUID): PedidoResponse {
        val pedido = pedidoRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Pedido", id.toString()) }

        if (pedido.estado == Pedido.EstadoPedido.PAGADO) {
            throw BusinessException("No se puede anular un pedido ya pagado")
        }

        val usuario = usuarioRepository.findById(usuarioId)
            .orElseThrow { ResourceNotFoundException("Usuario", usuarioId.toString()) }

        val motivo = request.motivo.trim()
        if (motivo.length < 8) {
            throw BusinessException("El motivo debe tener al menos 8 caracteres")
        }

        pedido.estado = Pedido.EstadoPedido.ANULADO
        pedido.anuladoPor = usuario
        pedido.anuladoEn = LocalDateTime.now(clock)
        pedido.motivoAnulacion = motivo

        liberarMesaSiAplica(pedido)

        // Anular items
        val items = pedidoDetalleRepository.findAllByPedidoId(id)
        val fechaAnulacion = pedido.anuladoEn ?: LocalDateTime.now(clock)
        items.forEach {
            it.anulado = true
            it.anuladoPor = usuario
            it.anuladoEn = fechaAnulacion
            it.motivoAnulacion = motivo
        }
        pedidoDetalleRepository.saveAll(items)

        val saved = pedidoRepository.save(pedido)

        // Notificar anulación por WebSocket
        webSocketService.notificarPedidoAnulado(saved)
        webSocketService.notificarPedidoOperativoActualizado(saved, TipoEventoPedidoOperativo.ANULADO)

        return saved.toResponse()
    }

    @Transactional
    fun anularItemPedido(id: UUID, request: AnularPedidoItemRequest, usuarioId: UUID): PedidoResponse {
        val pedido = pedidoRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Pedido", id.toString()) }

        if (pedido.estado == Pedido.EstadoPedido.PAGADO) {
            throw BusinessException("No se pueden anular items de un pedido pagado")
        }

        if (pedido.estado == Pedido.EstadoPedido.ANULADO) {
            throw BusinessException("No se pueden anular items de un pedido anulado")
        }

        val usuario = usuarioRepository.findById(usuarioId)
            .orElseThrow { ResourceNotFoundException("Usuario", usuarioId.toString()) }
        val motivo = request.motivo.trim()
        if (motivo.length < 8) {
            throw BusinessException("El motivo debe tener al menos 8 caracteres")
        }
        val fechaAnulacion = LocalDateTime.now(clock)
        val allItems = pedidoDetalleRepository.findAllByPedidoId(id)

        val itemObjetivo = allItems.firstOrNull { it.id == request.itemId }
            ?: throw BusinessException("El item indicado no pertenece al pedido")

        if (itemObjetivo.anulado) {
            throw BusinessException("El item ya fue anulado")
        }

        if (itemObjetivo.estadoCocina == PedidoDetalle.EstadoCocina.ENTREGADO) {
            throw BusinessException("No se permite anular items entregados")
        }

        val nuevosItemsAnulados = mutableListOf<PedidoDetalle>()
        val itemAnulado = anularCantidadPendienteItem(
            item = itemObjetivo,
            cantidadAnular = request.cantidad,
            motivo = motivo,
            usuario = usuario,
            fechaAnulacion = fechaAnulacion
        )
        if (itemAnulado != null) {
            nuevosItemsAnulados.add(itemAnulado)
        }

        if (itemObjetivo.itemPadre == null) {
            val extrasVigentes = allItems.filter { !it.anulado && it.itemPadre?.id == itemObjetivo.id }
            extrasVigentes.forEach { extra ->
                if (extra.estadoCocina == PedidoDetalle.EstadoCocina.ENTREGADO) {
                    throw BusinessException("No se permite anular extras entregados del item ${itemObjetivo.productoNombre}")
                }

                val pendienteExtra = (extra.cantidad - extra.cantidadPagada).coerceAtLeast(0)
                if (pendienteExtra <= 0) {
                    return@forEach
                }

                val cantidadAnularExtra = minOf(request.cantidad, pendienteExtra)
                val extraAnulado = anularCantidadPendienteItem(
                    item = extra,
                    cantidadAnular = cantidadAnularExtra,
                    motivo = "Extra vinculado: $motivo",
                    usuario = usuario,
                    fechaAnulacion = fechaAnulacion
                )
                if (extraAnulado != null) {
                    nuevosItemsAnulados.add(extraAnulado)
                }
            }
        }

        if (nuevosItemsAnulados.isNotEmpty()) {
            pedidoDetalleRepository.saveAll(nuevosItemsAnulados)
        }

        val itemsActualizados = pedidoDetalleRepository.findAllByPedidoId(id)
        recalcularMontosPedido(pedido, itemsActualizados)

        val activos = itemsActualizados.filter { !it.anulado }
        if (activos.isEmpty()) {
            pedido.estado = Pedido.EstadoPedido.ANULADO
            pedido.anuladoPor = usuario
            pedido.anuladoEn = fechaAnulacion
            pedido.motivoAnulacion = "Todos los items fueron anulados. Motivo: $motivo"
            liberarMesaSiAplica(pedido)
        } else if (pedido.estado == Pedido.EstadoPedido.PENDIENTE &&
            activos.all { it.estadoCocina == PedidoDetalle.EstadoCocina.ENTREGADO }
        ) {
            pedido.estado = Pedido.EstadoPedido.ENTREGADO
            pedido.horaEntrega = fechaAnulacion
            webSocketService.notificarPedidoEntregado(pedido)
        }

        pedido.modificadoPor = usuario
        pedido.modificadoEn = fechaAnulacion

        val saved = pedidoRepository.save(pedido)
        val evento = if (saved.estado == Pedido.EstadoPedido.ANULADO) {
            webSocketService.notificarPedidoAnulado(saved)
            TipoEventoPedidoOperativo.ANULADO
        } else {
            TipoEventoPedidoOperativo.ACTUALIZADO
        }
        webSocketService.notificarPedidoOperativoActualizado(saved, evento)

        return saved.toResponse()
    }

    @Transactional
    fun editarPedido(id: UUID, request: EditPedidoRequest): PedidoResponse {
        val pedido = pedidoRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Pedido", id.toString()) }

        if (pedido.estado == Pedido.EstadoPedido.PAGADO) {
            throw BusinessException("No se puede editar un pedido ya pagado")
        }

        if (pedido.estado == Pedido.EstadoPedido.ANULADO) {
            throw BusinessException("No se puede editar un pedido anulado")
        }

        pedido.clienteNombre = request.clienteNombre?.trim()?.takeIf { it.isNotBlank() }
        pedido.clienteTelefono = request.clienteTelefono?.trim()?.takeIf { it.isNotBlank() }
        pedido.clienteDireccion = request.clienteDireccion?.trim()?.takeIf { it.isNotBlank() }
        pedido.notas = request.notas?.trim()?.takeIf { it.isNotBlank() }
        pedido.modificadoEn = LocalDateTime.now(clock)

        val saved = pedidoRepository.save(pedido)
        webSocketService.notificarPedidoOperativoActualizado(saved, TipoEventoPedidoOperativo.ACTUALIZADO)
        return saved.toResponse()
    }

    private fun resolveTipos(tipos: String?): List<Pedido.TipoPedido> {
        if (tipos.isNullOrBlank()) {
            return DEFAULT_TIPOS_OPERATIVOS
        }

        val parsedTipos = tipos.split(",")
            .map { it.trim() }
            .filter { it.isNotBlank() }
            .map {
                try {
                    Pedido.TipoPedido.valueOf(it.uppercase())
                } catch (_: IllegalArgumentException) {
                    throw BusinessException("Tipo de pedido no soportado: $it")
                }
            }
            .distinct()

        if (parsedTipos.isEmpty()) {
            throw BusinessException("Debe indicar al menos un tipo de pedido valido en 'tipos'")
        }

        return parsedTipos
    }

    private fun resolveEstadosOperativos(onlyActive: Boolean): List<Pedido.EstadoPedido> {
        if (onlyActive) {
            return ESTADOS_ACTIVOS_OPERATIVOS
        }

        return Pedido.EstadoPedido.entries.filterNot {
            it == Pedido.EstadoPedido.PAGADO || it == Pedido.EstadoPedido.ANULADO
        }
    }

    private fun resolveOrderDirection(order: String): Sort.Direction {
        return try {
            Sort.Direction.fromString(order)
        } catch (_: IllegalArgumentException) {
            throw BusinessException("Parametro 'order' invalido. Valores soportados: ASC, DESC")
        }
    }

    private fun generarCodigoPedido(tipo: String): String {
        val prefijo = when (tipo) {
            "MESA" -> "M"
            "LLEVAR" -> "L"
            "DELIVERY" -> "D"
            else -> "P"
        }
        val fecha = LocalDateTime.now(clock).format(java.time.format.DateTimeFormatter.ofPattern("yyMMdd"))
        val random = (100..999).random()
        return "$prefijo-$fecha-$random"
    }

    private fun construirItemsPedido(
        pedido: Pedido,
        tipoPedido: Pedido.TipoPedido,
        mozo: com.example.quantifygourmet.entity.Usuario,
        itemsRequest: List<CreatePedidoItemRequest>,
        itemsImprovisadosRequest: List<CreatePedidoItemImprovisadoRequest>,
        horaEnvio: LocalDateTime
    ): Pair<List<PedidoDetalle>, BigDecimal> {
        val items = mutableListOf<PedidoDetalle>()
        var subtotalAgregado = BigDecimal.ZERO

        val menuPolleriaActivo = obtenerMenuActivoPolleriaSiAplica(sedeOrigen = pedido.sedeOrigen)
        val menuActivo = obtenerMenuActivoParaPrecio(pedido.sedeOrigen.id)

        itemsRequest.forEach { itemRequest ->
            val tipoConsumo = validarTipoConsumoParaPedido(tipoPedido, itemRequest.tipo)
            val producto = productoRepository.findById(itemRequest.productoId)
                .orElseThrow { ResourceNotFoundException("Producto", itemRequest.productoId.toString()) }

            if (!producto.activo) {
                throw BusinessException("El producto ${producto.nombre} no está activo")
            }

            validarProductoEnMenuPolleriaSiAplica(producto, menuPolleriaActivo, pedido.sedeOrigen.nombre)

            val precio = resolverPrecioProducto(producto, menuActivo)
            val itemSubtotal = precio.multiply(BigDecimal(itemRequest.cantidad))
            subtotalAgregado = subtotalAgregado.add(itemSubtotal)

            val itemPadre = PedidoDetalle(
                pedido = pedido,
                producto = producto,
                productoNombre = producto.nombre,
                productoPrecio = precio,
                cantidad = itemRequest.cantidad,
                subtotal = itemSubtotal,
                notas = itemRequest.notas,
                esImprovisado = false,
                creadoPor = null,
                tipo = tipoConsumo,
                sedeCocina = resolverSedeCocinaProducto(producto),
                horaEnvioCocina = horaEnvio
            )
            items.add(itemPadre)

            if (itemRequest.extras.isNotEmpty()) {
                validarExtrasPermitidosParaTipo(tipoConsumo)
            }

            itemRequest.extras.forEach { extraRequest ->
                val extraProducto = productoRepository.findById(extraRequest.productoId)
                    .orElseThrow { ResourceNotFoundException("Producto", extraRequest.productoId.toString()) }

                if (!extraProducto.activo) {
                    throw BusinessException("El producto extra ${extraProducto.nombre} no está activo")
                }

                if (!extraProducto.esExtraSugerible) {
                    throw BusinessException("El producto ${extraProducto.nombre} no está marcado como extra sugerible")
                }

                validarProductoExtraGlobal(extraProducto)

                val precioExtra = resolverPrecioExtra(extraProducto)
                val subtotalExtra = precioExtra.multiply(BigDecimal(extraRequest.cantidad))
                subtotalAgregado = subtotalAgregado.add(subtotalExtra)

                items.add(
                    PedidoDetalle(
                        pedido = pedido,
                        producto = extraProducto,
                        itemPadre = itemPadre,
                        productoNombre = extraProducto.nombre,
                        productoPrecio = precioExtra,
                        cantidad = extraRequest.cantidad,
                        subtotal = subtotalExtra,
                        esImprovisado = false,
                        creadoPor = null,
                        tipo = tipoConsumo,
                        sedeCocina = resolverSedeCocinaExtra(extraProducto, pedido.sedeOrigen),
                        horaEnvioCocina = horaEnvio
                    )
                )
            }
        }

        itemsImprovisadosRequest.forEach { impRequest ->
            val tipoConsumo = validarTipoConsumoParaPedido(tipoPedido, impRequest.tipo)
            val itemSubtotal = impRequest.precio.multiply(BigDecimal(impRequest.cantidad))
            subtotalAgregado = subtotalAgregado.add(itemSubtotal)

            val sedeCocina = sedeRepository.findByActivoTrueAndId(impRequest.sedeCocinaId)
                ?: throw BusinessException("La sede de cocina indicada para improvisado no existe o está inactiva")

            items.add(
                PedidoDetalle(
                    pedido = pedido,
                    producto = null,
                    productoNombre = impRequest.descripcion,
                    productoPrecio = impRequest.precio,
                    cantidad = impRequest.cantidad,
                    subtotal = itemSubtotal,
                    notas = impRequest.notas,
                    esImprovisado = true,
                    creadoPor = mozo,
                    tipo = tipoConsumo,
                    sedeCocina = sedeCocina,
                    horaEnvioCocina = horaEnvio
                )
            )
        }

        return Pair(items, subtotalAgregado)
    }

    private fun anularCantidadPendienteItem(
        item: PedidoDetalle,
        cantidadAnular: Int,
        motivo: String,
        usuario: com.example.quantifygourmet.entity.Usuario,
        fechaAnulacion: LocalDateTime
    ): PedidoDetalle? {
        val pendiente = (item.cantidad - item.cantidadPagada).coerceAtLeast(0)
        if (pendiente <= 0) {
            throw BusinessException("El item ${item.productoNombre} no tiene cantidad pendiente para anular")
        }

        if (cantidadAnular <= 0 || cantidadAnular > pendiente) {
            throw BusinessException(
                "La cantidad a anular ($cantidadAnular) debe ser mayor a 0 y no exceder lo pendiente ($pendiente) para ${item.productoNombre}"
            )
        }

        if (item.estadoCocina == PedidoDetalle.EstadoCocina.ENTREGADO) {
            throw BusinessException("No se permite anular items entregados")
        }

        if (cantidadAnular == pendiente && item.cantidadPagada == 0) {
            item.anulado = true
            item.anuladoPor = usuario
            item.anuladoEn = fechaAnulacion
            item.motivoAnulacion = motivo
            return null
        }

        item.cantidad = item.cantidad - cantidadAnular
        item.subtotal = item.productoPrecio.multiply(BigDecimal(item.cantidad))

        return PedidoDetalle(
            pedido = item.pedido,
            producto = item.producto,
            itemPadre = item.itemPadre,
            productoNombre = item.productoNombre,
            productoPrecio = item.productoPrecio,
            cantidad = cantidadAnular,
            cantidadPagada = 0,
            subtotal = item.productoPrecio.multiply(BigDecimal(cantidadAnular)),
            notas = item.notas,
            esImprovisado = item.esImprovisado,
            creadoPor = item.creadoPor,
            estadoCocina = item.estadoCocina,
            tipo = item.tipo,
            sedeCocina = item.sedeCocina,
            horaEnvioCocina = item.horaEnvioCocina,
            horaListo = item.horaListo,
            horaEntrega = item.horaEntrega,
            impresoCocina = item.impresoCocina,
            horaImpresion = item.horaImpresion,
            anulado = true,
            anuladoPor = usuario,
            anuladoEn = fechaAnulacion,
            motivoAnulacion = motivo
        )
    }

    private fun recalcularMontosPedido(pedido: Pedido, items: List<PedidoDetalle>) {
        val subtotalActivo = items
            .filter { !it.anulado }
            .sumOf { it.subtotal }

        pedido.subtotal = subtotalActivo
        pedido.total = subtotalActivo
            .subtract(pedido.descuento)
            .add(pedido.impuestos)
            .max(BigDecimal.ZERO)
    }

    private fun liberarMesaSiAplica(pedido: Pedido) {
        pedido.mesa?.let { mesa ->
            val estadoAnterior = mesa.estado
            mesa.estado = Mesa.EstadoMesa.LIBRE
            mesa.pedidoActual = null
            mesaRepository.save(mesa)
            webSocketService.notificarMesaEstadoCambiado(mesa, estadoAnterior)
        }
    }

    private fun obtenerMenuActivoPolleriaSiAplica(sedeOrigen: Sede): Menu? {
        if (sedeOrigen.tipo != Sede.TipoSede.POLLERIA) {
            return null
        }

        val hoy = LocalDate.now(clock)
        val ahora = LocalTime.now(clock)
        return menuRepository.findMenuActivo(sedeOrigen.id, hoy, ahora)
            ?: throw BusinessException(
                "La sede POLLERIA ${sedeOrigen.nombre} no tiene menu activo. " +
                    "Debe crear su primer y unico menu antes de tomar pedidos."
            )
    }

    private fun obtenerMenuActivoParaPrecio(sedeId: UUID): Menu? {
        val hoy = LocalDate.now(clock)
        val ahora = LocalTime.now(clock)
        return menuRepository.findMenuActivo(sedeId, hoy, ahora)
    }

    private fun validarProductoEnMenuPolleriaSiAplica(producto: Producto, menuPolleriaActivo: Menu?, sedeNombre: String) {
        menuPolleriaActivo?.let { menuActivo ->
            val menuItem = menuItemRepository.findByMenuIdAndProductoId(menuActivo.id, producto.id)
                ?: throw BusinessException(
                    "El producto ${producto.nombre} no pertenece al menu vigente de la sede POLLERIA $sedeNombre"
                )

            if (!menuItem.disponible) {
                throw BusinessException(
                    "El producto ${producto.nombre} no está disponible en el menu vigente de la sede POLLERIA $sedeNombre"
                )
            }
        }
    }

    private fun resolverPrecioProducto(producto: Producto, menuActivo: Menu?): BigDecimal {
        val precioEspecial = menuActivo
            ?.let { menuItemRepository.findByMenuIdAndProductoId(it.id, producto.id) }
            ?.precioEspecial

        return precioEspecial
            ?: producto.precioVenta
            ?: throw BusinessException("El producto ${producto.nombre} no tiene precio definido")
    }

    private fun resolverPrecioExtra(producto: Producto): BigDecimal {
        return producto.precioVenta
            ?: throw BusinessException("El producto extra ${producto.nombre} no tiene precio de venta definido")
    }

    private fun resolverSedeCocinaProducto(producto: Producto): Sede {
        val sedeCocina = producto.sedeCocina
            ?: throw BusinessException("El producto ${producto.nombre} no tiene sede de cocina asignada")

        if (!sedeCocina.activo) {
            throw BusinessException("La sede de cocina del producto ${producto.nombre} está inactiva")
        }

        return sedeCocina
    }

    private fun resolverSedeCocinaExtra(producto: Producto, sedeOrigenPedido: Sede): Sede {
        val sedeCocina = producto.sedeCocina ?: sedeOrigenPedido
        if (!sedeCocina.activo) {
            throw BusinessException("La sede de cocina del producto extra ${producto.nombre} está inactiva")
        }

        return sedeCocina
    }

    private fun validarProductoExtraGlobal(producto: Producto) {
        if (producto.categoria != Producto.CategoriaProducto.EXTRAS) {
            throw BusinessException("El producto ${producto.nombre} no pertenece a la categoria EXTRAS")
        }
    }

    private fun validarExtrasPermitidosParaTipo(tipoConsumo: PedidoDetalle.TipoConsumo) {
        if (tipoConsumo == PedidoDetalle.TipoConsumo.MESA) {
            throw BusinessException("Los extras sugeridos solo están permitidos para items LLEVAR o DELIVERY")
        }
    }

    private fun validarTipoConsumoParaPedido(tipoPedido: Pedido.TipoPedido, tipoItemRaw: String): PedidoDetalle.TipoConsumo {
        val tipoItem = PedidoDetalle.TipoConsumo.valueOf(tipoItemRaw)

        return when (tipoPedido) {
            Pedido.TipoPedido.MESA -> {
                if (tipoItem == PedidoDetalle.TipoConsumo.DELIVERY) {
                    throw BusinessException("En pedidos de mesa solo se permiten items tipo MESA o LLEVAR")
                }
                tipoItem
            }

            Pedido.TipoPedido.LLEVAR -> {
                if (tipoItem != PedidoDetalle.TipoConsumo.LLEVAR) {
                    throw BusinessException("En pedidos LLEVAR todos los items deben ser tipo LLEVAR")
                }
                tipoItem
            }

            Pedido.TipoPedido.DELIVERY -> {
                if (tipoItem != PedidoDetalle.TipoConsumo.DELIVERY) {
                    throw BusinessException("En pedidos DELIVERY todos los items deben ser tipo DELIVERY")
                }
                tipoItem
            }
        }
    }

    private fun Pedido.toOperativoResponse(items: List<PedidoDetalle>): PedidoOperativoResponse {
        val itemsVigentes = items.filter { !it.anulado }
        val totalPagado = itemsVigentes.sumOf {
            it.productoPrecio.multiply(BigDecimal(it.cantidadPagada.coerceAtLeast(0)))
        }
        val totalPendiente = this.total.subtract(totalPagado).max(BigDecimal.ZERO)

        val totalItems = itemsVigentes.sumOf { it.cantidad.coerceAtLeast(0) }
        val pendientesCocina = itemsVigentes
            .filter { it.estadoCocina != PedidoDetalle.EstadoCocina.ENTREGADO }
            .sumOf { it.cantidad.coerceAtLeast(0) }
        val entregadosPendientesPago = itemsVigentes
            .filter { it.estadoCocina == PedidoDetalle.EstadoCocina.ENTREGADO && it.cantidadPagada < it.cantidad }
            .sumOf { (it.cantidad - it.cantidadPagada).coerceAtLeast(0) }

        val adendaCutoff = this.horaCreacion.plusMinutes(ADENDA_INITIAL_WINDOW_MINUTES)
        val adendaItems = itemsVigentes.filter { item ->
            val createdAt = item.createdAt
            when {
                createdAt != null && createdAt.isAfter(adendaCutoff) -> true
                createdAt == null && item.itemPadre != null -> true
                else -> false
            }
        }

        val adendaCount = adendaItems.size
        val lastAdendaAt = adendaItems.maxOfOrNull { it.createdAt ?: this.horaCreacion }
        val hasPendingAdenda = adendaItems.any {
            it.estadoCocina != PedidoDetalle.EstadoCocina.ENTREGADO || it.cantidadPagada < it.cantidad
        }

        return PedidoOperativoResponse(
            id = this.id,
            codigo = this.codigo,
            tipo = this.tipo.name,
            estado = this.estado.name,
            horaCreacion = this.horaCreacion,
            updatedAt = this.updatedAt,
            mesaNumero = this.mesa?.numero,
            mozoNombre = "${this.mozo.nombres} ${this.mozo.apellidos}",
            total = this.total,
            totalPendiente = totalPendiente,
            itemStats = PedidoOperativoItemStatsResponse(
                totalItems = totalItems,
                pendientesCocina = pendientesCocina,
                entregadosPendientesPago = entregadosPendientesPago
            ),
            adenda = PedidoOperativoAdendaResponse(
                adendaCount = adendaCount,
                lastAdendaAt = lastAdendaAt,
                hasPendingAdenda = hasPendingAdenda
            )
        )
    }

    private fun Pedido.toOperativeActivities(items: List<PedidoDetalle>): List<PedidoOperativoActividadResponse> {
        val itemsVigentes = items.filter { !it.anulado }
        if (itemsVigentes.isEmpty()) {
            return emptyList()
        }

        val groupedByTimestamp = itemsVigentes.groupBy { resolveActivityTimestamp(it, this.horaCreacion) }
        val sortedTimestamps = groupedByTimestamp.keys.sorted()
        val initialTimestamp = sortedTimestamps.first()
        val now = LocalDateTime.now(clock)

        return sortedTimestamps.map { timestampActividad ->
            val itemsActividad = groupedByTimestamp[timestampActividad].orEmpty()
            val tipoActividad = if (timestampActividad == initialTimestamp) {
                TipoActividadOperativa.PEDIDO_INICIAL
            } else {
                TipoActividadOperativa.ADENDA
            }

            val totalItems = itemsActividad.sumOf { it.cantidad.coerceAtLeast(0) }
            val pendientesCocina = itemsActividad
                .filter { it.estadoCocina != PedidoDetalle.EstadoCocina.ENTREGADO }
                .sumOf { it.cantidad.coerceAtLeast(0) }
            val entregadosPendientesPago = itemsActividad
                .filter { it.estadoCocina == PedidoDetalle.EstadoCocina.ENTREGADO && it.cantidadPagada < it.cantidad }
                .sumOf { (it.cantidad - it.cantidadPagada).coerceAtLeast(0) }
            val totalExtras = itemsActividad.filter { it.itemPadre != null }.sumOf { it.cantidad.coerceAtLeast(0) }
            val pendienteOperativa = pendientesCocina > 0
            val urgente = pendienteOperativa && timestampActividad.isBefore(now.minusMinutes(URGENT_ACTIVITY_MINUTES))

            PedidoOperativoActividadResponse(
                activityId = buildActivityId(this.id, tipoActividad, timestampActividad),
                pedidoId = this.id,
                codigoPedido = this.codigo,
                tipoPedido = this.tipo.name,
                tipoActividad = tipoActividad,
                mesaNumero = this.mesa?.numero,
                timestampActividad = timestampActividad,
                estadoPedido = this.estado.name,
                items = itemsActividad
                    .sortedWith(compareBy<PedidoDetalle> { it.itemPadre != null }.thenBy { it.createdAt }.thenBy { it.id })
                    .map {
                        PedidoOperativoActividadItemResponse(
                            itemId = it.id,
                            itemPadreId = it.itemPadre?.id,
                            productoNombre = it.productoNombre,
                            cantidad = it.cantidad,
                            notas = it.notas,
                            tipo = it.tipo.name,
                            estadoCocina = it.estadoCocina.name,
                            esExtra = it.itemPadre != null,
                            esImprovisado = it.esImprovisado
                        )
                    },
                itemStats = PedidoOperativoActividadItemStatsResponse(
                    totalItems = totalItems,
                    pendientesCocina = pendientesCocina,
                    entregadosPendientesPago = entregadosPendientesPago,
                    totalExtras = totalExtras
                ),
                totalActividad = itemsActividad.sumOf { it.subtotal },
                pendienteOperativa = pendienteOperativa,
                urgente = urgente
            )
        }
    }

    private fun resolveActivityTimestamp(item: PedidoDetalle, fallback: LocalDateTime): LocalDateTime {
        return item.horaEnvioCocina
            ?: item.createdAt
            ?: fallback
    }

    private fun buildActivityId(pedidoId: UUID, tipoActividad: TipoActividadOperativa, timestamp: LocalDateTime): String {
        return "${pedidoId}_${tipoActividad.name}_${timestamp}"
    }

    // Extension functions para convertir a response
    private fun Pedido.toResponse(): PedidoResponse {
        val items = pedidoDetalleRepository.findAllByPedidoId(this.id)
        val totalPagado = items
            .filter { !it.anulado }
            .sumOf { it.productoPrecio.multiply(BigDecimal(it.cantidadPagada)) }
        val totalPendiente = this.total.subtract(totalPagado).max(BigDecimal.ZERO)

        return PedidoResponse(
            id = this.id,
            codigo = this.codigo,
            tipo = this.tipo.name,
            estado = this.estado.name,
            sedeOrigenId = this.sedeOrigen.id,
            sedeOrigenNombre = this.sedeOrigen.nombre,
            mesaId = this.mesa?.id,
            mesaNumero = this.mesa?.numero,
            mozoId = this.mozo.id,
            mozoNombre = "${this.mozo.nombres} ${this.mozo.apellidos}",
            clienteNombre = this.clienteNombre,
            clienteTelefono = this.clienteTelefono,
            subtotal = this.subtotal,
            descuento = this.descuento,
            total = this.total,
            totalPagado = totalPagado,
            totalPendiente = totalPendiente,
            notas = this.notas,
            horaCreacion = this.horaCreacion,
            items = items.map { it.toResponse() }
        )
    }

    private fun PedidoDetalle.toResponse(): PedidoDetalleResponse =
        PedidoDetalleResponse(
            id = this.id,
            productoId = this.producto?.id,
            itemPadreId = this.itemPadre?.id,
            productoNombre = this.productoNombre,
            productoPrecio = this.productoPrecio,
            cantidad = this.cantidad,
            cantidadPagada = this.cantidadPagada,
            cantidadPendiente = (this.cantidad - this.cantidadPagada).coerceAtLeast(0),
            subtotal = this.subtotal,
            subtotalPagado = this.productoPrecio.multiply(BigDecimal(this.cantidadPagada)),
            subtotalPendiente = this.subtotal.subtract(this.productoPrecio.multiply(BigDecimal(this.cantidadPagada))).max(BigDecimal.ZERO),
            notas = this.notas,
            tipo = this.tipo.name,
            estadoCocina = this.estadoCocina.name,
            sedeCocinaId = this.sedeCocina?.id,
            sedeCocinaNombre = this.sedeCocina?.nombre,
            esImprovisado = this.esImprovisado,
            creadoPorNombre = this.creadoPor?.let { "${it.nombres} ${it.apellidos}" },
            anulado = this.anulado,
            motivoAnulacion = this.motivoAnulacion,
            anuladoEn = this.anuladoEn,
            anuladoPorNombre = this.anuladoPor?.let { "${it.nombres} ${it.apellidos}" }
        )

    /**
     * Convierte un Pedido a PedidoHistorialResponse para el timeline
     */
    private fun Pedido.toHistorialResponse(detalles: List<PedidoDetalle>): PedidoHistorialResponse {
        val nombres = this.mozo.nombres.trim().split(" ").firstOrNull() ?: ""
        val apellidos = this.mozo.apellidos.trim().split(" ").firstOrNull() ?: ""
        val iniciales = "${nombres.take(1)}${apellidos.take(1)}".uppercase()

        // Calcular tiempo de preparación
        val tiempoPreparacion = this.horaEntrega?.let { entrega ->
            java.time.Duration.between(this.horaCreacion, entrega).toMinutes().toInt()
        }

        // Determinar estado de cocina resumido
        val estadoCocinaResumen = when {
            this.estado == Pedido.EstadoPedido.ANULADO -> "ANULADO"
            detalles.isEmpty() -> "PENDIENTE"
            detalles.all { it.estadoCocina == PedidoDetalle.EstadoCocina.ENTREGADO } -> "ENTREGADO_TODO"
            detalles.all { it.estadoCocina == PedidoDetalle.EstadoCocina.LISTO } -> "LISTO"
            detalles.any { it.estadoCocina == PedidoDetalle.EstadoCocina.EN_PREPARACION || it.estadoCocina == PedidoDetalle.EstadoCocina.LISTO } -> "EN_PROCESO"
            else -> "PENDIENTE"
        }

        val itemsEntregados = detalles.count { it.estadoCocina == PedidoDetalle.EstadoCocina.ENTREGADO }

        return PedidoHistorialResponse(
            id = this.id,
            codigo = this.codigo,
            tipo = this.tipo.name,
            estado = this.estado.name,
            clienteNombre = this.clienteNombre,
            clienteTelefono = this.clienteTelefono,
            clienteDireccion = this.clienteDireccion,
            mesaId = this.mesa?.id,
            mesaNumero = this.mesa?.numero,
            subtotal = this.subtotal,
            descuento = this.descuento,
            total = this.total,
            metodoPago = null, // Se llenará desde los pagos si es necesario
            horaCreacion = this.horaCreacion,
            horaEntrega = this.horaEntrega,
            tiempoPreparacionMinutos = tiempoPreparacion,
            mozoId = this.mozo.id,
            mozoNombre = "${this.mozo.nombres} ${this.mozo.apellidos}",
            mozoIniciales = iniciales,
            items = detalles.map { it.toHistorialItemResponse() },
            totalItems = detalles.sumOf { it.cantidad },
            itemsEntregados = itemsEntregados,
            notas = this.notas,
            motivoAnulacion = this.motivoAnulacion,
            estadoCocina = estadoCocinaResumen
        )
    }

    private fun PedidoDetalle.toHistorialItemResponse(): PedidoHistorialItemResponse =
        PedidoHistorialItemResponse(
            id = this.id,
            productoId = this.producto?.id,
            productoNombre = this.productoNombre,
            cantidad = this.cantidad,
            precioUnitario = this.productoPrecio,
            subtotal = this.subtotal,
            estadoCocina = this.estadoCocina.name,
            anulado = this.anulado,
            notas = this.notas
        )

    companion object {
        private val DEFAULT_TIPOS_OPERATIVOS = listOf(Pedido.TipoPedido.MESA, Pedido.TipoPedido.LLEVAR)
        private val ESTADOS_ACTIVOS_OPERATIVOS = listOf(Pedido.EstadoPedido.PENDIENTE, Pedido.EstadoPedido.ENTREGADO)
        private const val ADENDA_INITIAL_WINDOW_MINUTES = 2L
        private const val URGENT_ACTIVITY_MINUTES = 18L
    }
}
