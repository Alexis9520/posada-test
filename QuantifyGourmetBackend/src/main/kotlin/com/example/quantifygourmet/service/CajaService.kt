package com.example.quantifygourmet.service

import org.slf4j.LoggerFactory
import com.example.quantifygourmet.dto.request.*
import com.example.quantifygourmet.dto.response.*
import com.example.quantifygourmet.entity.CajaSesion
import com.example.quantifygourmet.entity.Mesa
import com.example.quantifygourmet.entity.MovimientoCaja
import com.example.quantifygourmet.entity.Pago
import com.example.quantifygourmet.entity.PagoDetalleItem
import com.example.quantifygourmet.entity.Pedido
import com.example.quantifygourmet.entity.PedidoDetalle
import com.example.quantifygourmet.entity.Usuario
import com.example.quantifygourmet.dto.websocket.TipoEventoPedidoOperativo
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.exception.ResourceNotFoundException
import com.example.quantifygourmet.repository.*
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Clock
import java.math.BigDecimal
import java.time.LocalDateTime
import java.util.*

@Service
class CajaService(
    private val cajaSesionRepository: CajaSesionRepository,
    private val pagoRepository: PagoRepository,
    private val movimientoCajaRepository: MovimientoCajaRepository,
    private val sedeRepository: SedeRepository,
    private val usuarioRepository: UsuarioRepository,
    private val pedidoRepository: PedidoRepository,
    private val pedidoDetalleRepository: PedidoDetalleRepository,
    private val pagoDetalleItemRepository: PagoDetalleItemRepository,
    private val mesaRepository: MesaRepository,
    private val webSocketService: WebSocketService,
    private val clock: Clock
) {
    private val logger = LoggerFactory.getLogger(CajaService::class.java)

    @Transactional(readOnly = true)
    fun findAll(): List<CajaResponse> {
        return cajaSesionRepository.findAll().map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun findById(id: UUID): CajaResponse {
        val caja = cajaSesionRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Caja", id.toString()) }
        return caja.toResponse()
    }

    @Transactional(readOnly = true)
    fun findBySede(sedeId: UUID): List<CajaResponse> {
        return cajaSesionRepository.findAllBySedeId(sedeId)
            .map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun findCajaAbierta(sedeId: UUID): CajaResponse? {
        val caja = cajaSesionRepository.findBySedeIdAndEstado(sedeId, CajaSesion.EstadoCaja.ABIERTA)
        return caja?.toResponse()
    }

    @Transactional(readOnly = true)
    fun findCajaDelDia(sedeId: UUID): CajaResponse? {
        val hoy = LocalDateTime.now(clock)
        val inicioDelDia = hoy.toLocalDate().atStartOfDay()
        val finDelDia = hoy.toLocalDate().plusDays(1).atStartOfDay()

        val caja = cajaSesionRepository.findBySedeIdAndFechaAperturaBetween(
            sedeId, inicioDelDia, finDelDia
        )
        return caja?.toResponse()
    }

    @Transactional(readOnly = true)
    fun puedeAbrirCajaHoy(sedeId: UUID): Map<String, Any> {
        // Regla de negocio: apertura ilimitada por sede, pero nunca dos cajas abiertas simultaneas.
        val cajaAbierta = cajaSesionRepository.findBySedeIdAndEstado(sedeId, CajaSesion.EstadoCaja.ABIERTA)
        if (cajaAbierta != null) {
            return mapOf(
                "puedeAbrir" to false,
                "motivo" to "Ya existe una caja abierta para esta sede",
                "cajaExistente" to cajaAbierta.toResponse()
            )
        }

        return mapOf(
            "puedeAbrir" to true,
            "motivo" to "Puede abrir caja ahora"
        )
    }

    @Transactional
    fun abrirCaja(sedeId: UUID, usuarioId: UUID, request: AbrirCajaRequest): CajaResponse {
        // Verificar que no haya una caja abierta actualmente
        val cajaAbierta = cajaSesionRepository.findBySedeIdAndEstado(sedeId, CajaSesion.EstadoCaja.ABIERTA)
        if (cajaAbierta != null) {
            throw BusinessException("Ya existe una caja abierta para esta sede")
        }

        val sede = sedeRepository.findByActivoTrueAndId(sedeId)
            ?: throw ResourceNotFoundException("Sede", sedeId.toString())

        val usuario = usuarioRepository.findById(usuarioId)
            .orElseThrow { ResourceNotFoundException("Usuario", usuarioId.toString()) }

        // Validar permisos por rol:
        // - ADMIN_SISTEMA: puede abrir caja en cualquier sede
        // - ADMIN_SEDE: solo puede abrir caja en su sede asignada
        // - CAJA: solo puede abrir caja en su sede asignada
        when (usuario.rol) {
            Usuario.RolUsuario.ADMIN_SISTEMA -> {
                // Sin restricciones, puede operar en cualquier sede
            }
            Usuario.RolUsuario.ADMIN_SEDE, Usuario.RolUsuario.CAJA -> {
                // Deben tener una sede asignada
                if (usuario.sede == null) {
                    throw BusinessException("El usuario no tiene una sede asignada")
                }
                // La sede de la caja debe coincidir con la sede del usuario
                if (usuario.sede!!.id != sedeId) {
                    throw BusinessException("No tienes permiso para abrir caja en esta sede. Solo puedes operar en: ${usuario.sede!!.nombre}")
                }
            }
            else -> {
                throw BusinessException("El rol ${usuario.rol} no tiene permiso para abrir caja")
            }
        }

        // Determinar el modo de caja
        val modoCaja = try {
            request.modo?.let { CajaSesion.ModoCaja.valueOf(it) } ?: CajaSesion.ModoCaja.LIBRE
        } catch (e: IllegalArgumentException) {
            throw BusinessException("Modo de caja inválido. Use LIBRE o RESERVADO")
        }

        val caja = CajaSesion(
            sede = sede,
            usuario = usuario,
            montoApertura = request.montoApertura,
            estado = CajaSesion.EstadoCaja.ABIERTA,
            modo = modoCaja
        )

        val saved = cajaSesionRepository.save(caja)
        return saved.toResponse()
    }

    @Transactional
    fun cerrarCaja(cajaId: UUID, usuarioId: UUID, request: CerrarCajaRequest): CajaResponse {
        val caja = cajaSesionRepository.findById(cajaId)
            .orElseThrow { ResourceNotFoundException("Caja", cajaId.toString()) }

        if (caja.estado != CajaSesion.EstadoCaja.ABIERTA) {
            throw BusinessException("La caja no está abierta")
        }

        val usuario = usuarioRepository.findById(usuarioId)
            .orElseThrow { ResourceNotFoundException("Usuario", usuarioId.toString()) }

        // Verificar si hay pedidos pendientes de cobro en la sede
        val pedidosPendientes = pedidoRepository.findAllBySedeOrigenIdAndEstadoIn(
            caja.sede.id,
            listOf(Pedido.EstadoPedido.PENDIENTE, Pedido.EstadoPedido.ENTREGADO)
        )
        
        if (pedidosPendientes.isNotEmpty()) {
            throw BusinessException(
                "No se puede cerrar la caja. Existen ${pedidosPendientes.size} pedido(s) pendiente(s) de cobro en la sede. "
            )
        }

        // Solo ADMIN puede cerrar caja en modo RESERVADO si no es el dueño
        if (caja.modo == CajaSesion.ModoCaja.RESERVADO && caja.usuario.id != usuarioId) {
            if (usuario.rol != Usuario.RolUsuario.ADMIN_SISTEMA && usuario.rol != Usuario.RolUsuario.ADMIN_SEDE) {
                throw BusinessException("Solo el dueño de la caja o un administrador puede cerrarla")
            }
        }

        // Calcular monto del sistema
        val estado = calcularEstadoCaja(cajaId)

        caja.montoCierre = request.montoCierre
        caja.montoSistema = estado.saldoEsperado
        caja.diferencia = request.montoCierre.subtract(estado.saldoEsperado)
        caja.fechaCierre = LocalDateTime.now(clock)
        caja.estado = CajaSesion.EstadoCaja.CERRADA
        caja.arqueoEfectivo = request.arqueoEfectivo
        caja.arqueoNotas = request.arqueoNotas

        val saved = cajaSesionRepository.save(caja)
        return saved.toResponse()
    }

    @Transactional
    fun registrarPago(cajaId: UUID, usuarioId: UUID, request: RegistrarPagoRequest): PagoResponse {
        val caja = cajaSesionRepository.findById(cajaId)
            .orElseThrow { ResourceNotFoundException("Caja", cajaId.toString()) }

        if (caja.estado != CajaSesion.EstadoCaja.ABIERTA) {
            throw BusinessException("La caja no está abierta")
        }

        val pedido = pedidoRepository.findById(request.pedidoId)
            .orElseThrow { ResourceNotFoundException("Pedido", request.pedidoId.toString()) }

        if (pedido.sedeOrigen.id != caja.sede.id) {
            throw BusinessException("El pedido no pertenece a la sede de esta caja")
        }

        validarPedidoPagable(pedido)

        val usuario = usuarioRepository.findById(usuarioId)
            .orElseThrow { ResourceNotFoundException("Usuario", usuarioId.toString()) }

        validarPermisosDeCobro(caja, usuarioId, usuario)

        val detallesPendientes = pedidoDetalleRepository.findAllByPedidoId(pedido.id)
            .filter { !it.anulado && it.cantidadPagada < it.cantidad }

        if (detallesPendientes.isEmpty()) {
            throw BusinessException("El pedido ya no tiene items pendientes de cobro")
        }

        val asignaciones = detallesPendientes.map {
            val cantidadPendiente = it.cantidad - it.cantidadPagada
            DetalleCobro(
                pedidoDetalle = it,
                cantidad = cantidadPendiente,
                monto = it.productoPrecio.multiply(BigDecimal(cantidadPendiente))
            )
        }

        val totalCobro = asignaciones.sumOf { it.monto }

        return registrarPagoInterno(
            caja = caja,
            pedido = pedido,
            usuario = usuario,
            propina = request.propina,
            metodoPago = request.metodoPago,
            montoRecibido = request.montoRecibido,
            referencia = request.referencia,
            metodosPago = request.metodosPago,
            totalCobro = totalCobro,
            asignaciones = asignaciones
        )
    }

    @Transactional
    fun pagarPedidoAutomatico(pedidoId: UUID, usuarioId: UUID, request: RegistrarPagoPedidoRequest): PagoResponse {
        val pedido = pedidoRepository.findById(pedidoId)
            .orElseThrow { ResourceNotFoundException("Pedido", pedidoId.toString()) }

        val cajaAbierta = cajaSesionRepository.findBySedeIdAndEstado(
            pedido.sedeOrigen.id,
            CajaSesion.EstadoCaja.ABIERTA
        ) ?: throw BusinessException("No hay una caja abierta para la sede del pedido")

        val registrarPagoRequest = RegistrarPagoRequest(
            pedidoId = pedidoId,
            propina = request.propina,
            metodoPago = request.metodoPago,
            montoRecibido = request.montoRecibido,
            referencia = request.referencia,
            metodosPago = request.metodosPago
        )

        return registrarPago(cajaAbierta.id, usuarioId, registrarPagoRequest)
    }

    @Transactional
    fun pagarPedidoParcialAutomatico(
        pedidoId: UUID,
        usuarioId: UUID,
        request: RegistrarPagoParcialPedidoRequest
    ): PagoResponse {
        val pedido = pedidoRepository.findById(pedidoId)
            .orElseThrow { ResourceNotFoundException("Pedido", pedidoId.toString()) }

        val cajaAbierta = cajaSesionRepository.findBySedeIdAndEstado(
            pedido.sedeOrigen.id,
            CajaSesion.EstadoCaja.ABIERTA
        ) ?: throw BusinessException("No hay una caja abierta para la sede del pedido")

        return registrarPagoParcial(cajaAbierta.id, usuarioId, pedidoId, request)
    }

    @Transactional
    fun pagarAdelantado(pedidoId: UUID, usuarioId: UUID, request: RegistrarPagoPedidoRequest): PagoResponse {
        try {
        logger.info("Iniciando pago adelantado - pedidoId: $pedidoId, usuarioId: $usuarioId")
        val pedido = pedidoRepository.findById(pedidoId)
            .orElseThrow { ResourceNotFoundException("Pedido", pedidoId.toString()) }
        logger.info("Pedido encontrado - tipo: ${pedido.tipo}, estado: ${pedido.estado}, total: ${pedido.total}")

        val cajaAbierta = cajaSesionRepository.findBySedeIdAndEstado(
            pedido.sedeOrigen.id,
            CajaSesion.EstadoCaja.ABIERTA
        ) ?: throw BusinessException("No hay una caja abierta para la sede del pedido")

        // Validar que es un pedido en mesa, llevar o delivery
        if (pedido.tipo !in listOf(Pedido.TipoPedido.MESA, Pedido.TipoPedido.LLEVAR, Pedido.TipoPedido.DELIVERY)) {
            throw BusinessException("El pago avanzado solo está disponible para pedidos en mesa, para llevar o delivery")
        }
        logger.info("Validación de tipo pasada - tipo: ${pedido.tipo}")

        // Validar estado del pedido
        if (pedido.estado !in listOf(Pedido.EstadoPedido.PENDIENTE, Pedido.EstadoPedido.ENTREGADO)) {
            throw BusinessException("Solo se pueden hacer pagos avanzados en pedidos PENDIENTES o ENTREGADOS")
        }
        logger.info("Validación de estado pasada - estado: ${pedido.estado}")

        if (pedido.estado == Pedido.EstadoPedido.PAGADO) {
            throw BusinessException("El pedido ya fue pagado")
        }

        if (pedido.estado == Pedido.EstadoPedido.ANULADO) {
            throw BusinessException("No se puede pagar un pedido anulado")
        }

        val usuario = usuarioRepository.findById(usuarioId)
            .orElseThrow { ResourceNotFoundException("Usuario", usuarioId.toString()) }

        validarPermisosDeCobro(cajaAbierta, usuarioId, usuario)

        // Calcular total pendiente
        val detallesPedido = pedidoDetalleRepository.findAllByPedidoId(pedido.id)
            .filter { !it.anulado }
        
        val totalPendiente = detallesPedido
            .filter { it.cantidadPagada < it.cantidad }
            .sumOf { (it.cantidad - it.cantidadPagada).toBigDecimal() * it.productoPrecio }

        if (totalPendiente <= BigDecimal.ZERO) {
            throw BusinessException("No hay monto pendiente por cobrar")
        }

        // Crear asignaciones para todos los items pendientes
        val asignaciones = detallesPedido
            .filter { it.cantidadPagada < it.cantidad }
            .map { detalle ->
                val cantidadCobrar = detalle.cantidad - detalle.cantidadPagada
                DetalleCobro(
                    pedidoDetalle = detalle,
                    cantidad = cantidadCobrar,
                    monto = detalle.productoPrecio.multiply(BigDecimal(cantidadCobrar))
                )
            }

        // Establecer estado PAGO_ADELANTADO ANTES de procesar el pago
        // para que recalcularEstadoPedido no libere la mesa
        logger.info("Cambiando estado a PAGO_ADELANTADO")
        pedido.estado = Pedido.EstadoPedido.PAGO_ADELANTADO
        pedidoRepository.save(pedido)
        logger.info("Estado guardado correctamente")

        val registrarPagoRequest = RegistrarPagoRequest(
            pedidoId = pedidoId,
            propina = request.propina,
            metodoPago = request.metodoPago,
            montoRecibido = request.montoRecibido,
            referencia = request.referencia,
            metodosPago = request.metodosPago
        )

        logger.info("Llamando a registrarPago con cajaId: ${cajaAbierta.id}")
        val response = registrarPago(cajaAbierta.id, usuarioId, registrarPagoRequest)
        logger.info("Pago registrado correctamente - operacionPagoId: ${response.operacionPagoId}")
        
        webSocketService.notificarPedidoOperativoActualizado(pedido, TipoEventoPedidoOperativo.PAGADO)
        logger.info("Notificación WebSocket enviada")

        return response
        } catch (e: Exception) {
            logger.error("Error en pagarAdelantado - pedidoId: $pedidoId", e)
            throw e
        }
    }

    @Transactional
    fun cerrarCuenta(pedidoId: UUID): PedidoResponse {
        val pedido = pedidoRepository.findById(pedidoId)
            .orElseThrow { ResourceNotFoundException("Pedido", pedidoId.toString()) }

        if (pedido.estado != Pedido.EstadoPedido.PAGO_ADELANTADO) {
            throw BusinessException("Solo se puede cerrar la cuenta de pedidos en estado PAGO_ADELANTADO")
        }

        // Cambiar a PAGADO y liberar mesa
        val estadoAnterior = pedido.estado
        pedido.estado = Pedido.EstadoPedido.PAGADO
        pedido.horaCierre = LocalDateTime.now(clock)
        pedidoRepository.save(pedido)
        
        webSocketService.notificarPedidoOperativoActualizado(pedido, TipoEventoPedidoOperativo.PAGADO)
        
        // Liberar la mesa
        liberarMesaSiAplica(pedido)

        return pedido.toPedidoResponse()
    }

    // Extension function para convertir Pedido a PedidoResponse
    private fun Pedido.toPedidoResponse(): PedidoResponse {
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
            items = items.map { it.toDetalleResponse() }
        )
    }

    private fun PedidoDetalle.toDetalleResponse(): PedidoDetalleResponse =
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
            creadoPorNombre = this.creadoPor?.let { "${it.nombres} ${it.apellidos}" }
        )

    @Transactional
    fun registrarPagoParcial(
        cajaId: UUID,
        usuarioId: UUID,
        pedidoId: UUID,
        request: RegistrarPagoParcialPedidoRequest
    ): PagoResponse {
        val caja = cajaSesionRepository.findById(cajaId)
            .orElseThrow { ResourceNotFoundException("Caja", cajaId.toString()) }

        if (caja.estado != CajaSesion.EstadoCaja.ABIERTA) {
            throw BusinessException("La caja no está abierta")
        }

        val pedido = pedidoRepository.findById(pedidoId)
            .orElseThrow { ResourceNotFoundException("Pedido", pedidoId.toString()) }

        if (pedido.sedeOrigen.id != caja.sede.id) {
            throw BusinessException("El pedido no pertenece a la sede de esta caja")
        }

        validarPedidoPagable(pedido)

        val usuario = usuarioRepository.findById(usuarioId)
            .orElseThrow { ResourceNotFoundException("Usuario", usuarioId.toString()) }

        validarPermisosDeCobro(caja, usuarioId, usuario)

        val detallesPedido = pedidoDetalleRepository.findAllByPedidoId(pedido.id)
            .filter { !it.anulado }

        val itemsPorId = detallesPedido.associateBy { it.id }
        val asignaciones = request.items
            .groupBy { it.pedidoDetalleId }
            .map { (detalleId, items) ->
                val detalle = itemsPorId[detalleId]
                    ?: throw BusinessException("El item $detalleId no pertenece al pedido o está anulado")
                val cantidadCobrar = items.sumOf { it.cantidad }
                val pendiente = (detalle.cantidad - detalle.cantidadPagada).coerceAtLeast(0)
                if (cantidadCobrar > pendiente) {
                    throw BusinessException(
                        "La cantidad a cobrar (${cantidadCobrar}) excede el pendiente (${pendiente}) de ${detalle.productoNombre}"
                    )
                }

                DetalleCobro(
                    pedidoDetalle = detalle,
                    cantidad = cantidadCobrar,
                    monto = detalle.productoPrecio.multiply(BigDecimal(cantidadCobrar))
                )
            }

        if (asignaciones.isEmpty()) {
            throw BusinessException("Debe indicar al menos un item a cobrar")
        }

        val totalCobro = asignaciones.sumOf { it.monto }
        if (totalCobro <= BigDecimal.ZERO) {
            throw BusinessException("El total a cobrar debe ser mayor a 0")
        }

        val pagoResponse = registrarPagoInterno(
            caja = caja,
            pedido = pedido,
            usuario = usuario,
            propina = request.propina,
            metodoPago = request.metodoPago,
            montoRecibido = request.montoRecibido,
            referencia = request.referencia,
            metodosPago = request.metodosPago,
            totalCobro = totalCobro,
            asignaciones = asignaciones
        )

        return pagoResponse
    }

    private fun registrarPagoInterno(
        caja: CajaSesion,
        pedido: Pedido,
        usuario: Usuario,
        propina: BigDecimal,
        metodoPago: String?,
        montoRecibido: BigDecimal?,
        referencia: String?,
        metodosPago: List<MetodoPagoDetalleRequest>?,
        totalCobro: BigDecimal,
        asignaciones: List<DetalleCobro>
    ): PagoResponse {
        val tienePagoMixto = !metodosPago.isNullOrEmpty()
        val tienePagoSimple = metodoPago != null
        if (tienePagoMixto == tienePagoSimple) {
            throw BusinessException("Debe enviar un pago simple (metodoPago) o un pago mixto (metodosPago), no ambos")
        }

        if (totalCobro <= BigDecimal.ZERO) {
            throw BusinessException("El monto total a cobrar debe ser mayor a 0")
        }

        val operacionPagoId = UUID.randomUUID()

        val response = if (tienePagoMixto) {
            registrarPagoMixto(caja, pedido, usuario, propina, metodosPago!!, totalCobro, operacionPagoId)
        } else {
            registrarPagoSimple(caja, pedido, usuario, propina, metodoPago, montoRecibido, referencia, totalCobro, operacionPagoId)
        }

        aplicarCobroDetalles(asignaciones, operacionPagoId)
        recalcularEstadoPedido(pedido)

        return response
    }

    private fun registrarPagoSimple(
        caja: CajaSesion,
        pedido: Pedido,
        usuario: Usuario,
        propina: BigDecimal,
        metodoPagoRequest: String?,
        montoRecibido: BigDecimal?,
        referencia: String?,
        totalCobro: BigDecimal,
        operacionPagoId: UUID
    ): PagoResponse {
        val metodoPago = metodoPagoRequest
            ?.let { toMetodoPago(it) }
            ?: throw BusinessException("Debe especificar el método de pago o una lista de métodos")

        if (metodoPago != Pago.MetodoPago.EFECTIVO && montoRecibido != null) {
            throw BusinessException("montoRecibido solo aplica para pagos en efectivo")
        }

        if (metodoPago == Pago.MetodoPago.EFECTIVO && montoRecibido != null && montoRecibido < totalCobro) {
            throw BusinessException("El monto recibido no puede ser menor al total a cobrar")
        }

        val vuelto = if (metodoPago == Pago.MetodoPago.EFECTIVO && montoRecibido != null) {
            montoRecibido.subtract(totalCobro)
        } else {
            null
        }

        val pago = Pago(
            pedido = pedido,
            cajaSesion = caja,
            monto = totalCobro,
            propina = propina,
            metodoPago = metodoPago,
            referencia = referencia,
            montoRecibido = montoRecibido,
            vuelto = vuelto,
            registradoPor = usuario,
            operacionPagoId = operacionPagoId
        )

        return pagoRepository.save(pago).toResponseSimple()
    }

    private fun registrarPagoMixto(
        caja: CajaSesion,
        pedido: Pedido,
        usuario: Usuario,
        propina: BigDecimal,
        metodosPago: List<MetodoPagoDetalleRequest>,
        totalCobro: BigDecimal,
        operacionPagoId: UUID
    ): PagoResponse {
        if (metodosPago.isEmpty()) {
            throw BusinessException("Debe enviar al menos un método de pago para pago mixto")
        }

        val totalPagado = metodosPago.sumOf { it.monto }
        if (totalPagado.compareTo(totalCobro) != 0) {
            throw BusinessException(
                "La suma de los métodos de pago (S/$totalPagado) no coincide con el total a cobrar (S/$totalCobro)"
            )
        }

        val pagosCreados = metodosPago.map { metodo ->
            val metodoPago = toMetodoPago(metodo.metodoPago)

            if (metodo.monto <= BigDecimal.ZERO) {
                throw BusinessException("Cada método de pago debe tener un monto mayor a 0")
            }

            if (metodoPago != Pago.MetodoPago.EFECTIVO && metodo.montoRecibido != null) {
                throw BusinessException("montoRecibido solo aplica para EFECTIVO en pagos mixtos")
            }

            if (metodoPago == Pago.MetodoPago.EFECTIVO && metodo.montoRecibido != null && metodo.montoRecibido < metodo.monto) {
                throw BusinessException("El monto recibido en EFECTIVO no puede ser menor al monto del método")
            }

            val vuelto = if (metodoPago == Pago.MetodoPago.EFECTIVO && metodo.montoRecibido != null) {
                metodo.montoRecibido.subtract(metodo.monto)
            } else {
                null
            }

            val pago = Pago(
                pedido = pedido,
                cajaSesion = caja,
                monto = metodo.monto,
                propina = BigDecimal.ZERO,
                metodoPago = metodoPago,
                referencia = metodo.referencia,
                montoRecibido = metodo.montoRecibido,
                vuelto = vuelto,
                registradoPor = usuario,
                operacionPagoId = operacionPagoId
            )

            pagoRepository.save(pago)
        }

        if (propina > BigDecimal.ZERO && pagosCreados.isNotEmpty()) {
            val primerPago = pagosCreados.first()
            primerPago.propina = propina
            pagoRepository.save(primerPago)
        }

        return PagoResponse(
            id = pagosCreados.first().id,
            pedidoId = pedido.id,
            pedidoCodigo = pedido.codigo,
            monto = totalCobro,
            propina = propina,
            metodoPago = null,
            referencia = null,
            vuelto = pagosCreados.sumOf { it.vuelto ?: BigDecimal.ZERO },
            esPagoMixto = true,
            detalles = pagosCreados.map { it.toDetalleResponse() },
            fechaPago = pagosCreados.first().fechaPago,
            operacionPagoId = operacionPagoId
        )
    }

    private fun aplicarCobroDetalles(asignaciones: List<DetalleCobro>, operacionPagoId: UUID) {
        val pagoDetalleItems = asignaciones.map { asignacion ->
            asignacion.pedidoDetalle.cantidadPagada += asignacion.cantidad

            PagoDetalleItem(
                pedidoDetalle = asignacion.pedidoDetalle,
                cantidad = asignacion.cantidad,
                monto = asignacion.monto,
                operacionPagoId = operacionPagoId
            )
        }

        pedidoDetalleRepository.saveAll(asignaciones.map { it.pedidoDetalle })
        pagoDetalleItemRepository.saveAll(pagoDetalleItems)
    }

    private fun recalcularEstadoPedido(pedido: Pedido) {
        val items = pedidoDetalleRepository.findAllByPedidoId(pedido.id)
            .filter { !it.anulado }

        val tienePendientes = items.any { it.cantidadPagada < it.cantidad }

        if (!tienePendientes) {
            val estadoAnterior = pedido.estado
            val eraPagoAdelantado = pedido.estado == Pedido.EstadoPedido.PAGO_ADELANTADO
            
            if (pedido.estado != Pedido.EstadoPedido.PAGADO) {
                pedido.estado = Pedido.EstadoPedido.PAGADO
                pedido.horaCierre = LocalDateTime.now(clock)
                pedidoRepository.save(pedido)
                webSocketService.notificarPedidoOperativoActualizado(pedido, TipoEventoPedidoOperativo.PAGADO)
            }
            
            // Solo liberar mesa si NO era pago avanzado (el cliente ya terminó)
            // Si era pago avanzado, la mesa se libera manualmente al cerrar la cuenta
            if (!eraPagoAdelantado) {
                liberarMesaSiAplica(pedido)
            }
        }
    }

    private fun validarPedidoPagable(pedido: Pedido, esPagoAdelantado: Boolean = false) {
        if (pedido.estado == Pedido.EstadoPedido.PAGADO) {
            throw BusinessException("El pedido ya fue pagado")
        }

        if (pedido.estado == Pedido.EstadoPedido.ANULADO) {
            throw BusinessException("No se puede pagar un pedido anulado")
        }

        // Pago adelantado: solo para pedidos en mesa, llevar o delivery que estén PENDIENTE, ENTREGADOS o ya en PAGO_ADELANTADO
        if (esPagoAdelantado) {
            if (pedido.tipo !in listOf(Pedido.TipoPedido.MESA, Pedido.TipoPedido.LLEVAR, Pedido.TipoPedido.DELIVERY)) {
                throw BusinessException("El pago avanzado solo está disponible para pedidos en mesa, para llevar o delivery")
            }
            if (pedido.estado !in listOf(Pedido.EstadoPedido.PENDIENTE, Pedido.EstadoPedido.ENTREGADO, Pedido.EstadoPedido.PAGO_ADELANTADO)) {
                throw BusinessException("Solo se pueden hacer pagos avanzados en pedidos PENDIENTES, ENTREGADOS o ya en PAGO_ADELANTADO")
            }
            return
        }

        // Pago normal: validaciones originales
        val puedePagarPendiente = pedido.estado == Pedido.EstadoPedido.PENDIENTE &&
            pedido.tipo in listOf(Pedido.TipoPedido.LLEVAR, Pedido.TipoPedido.DELIVERY)

        if (pedido.estado != Pedido.EstadoPedido.ENTREGADO && pedido.estado != Pedido.EstadoPedido.PAGO_ADELANTADO && !puedePagarPendiente) {
            throw BusinessException("Solo se pueden pagar pedidos ENTREGADOS o con PAGO_ADELANTADO. Para LLEVAR/DELIVERY también se permite estado PENDIENTE")
        }
    }

    private fun validarPermisosDeCobro(caja: CajaSesion, usuarioId: UUID, usuario: Usuario) {
        if (caja.modo == CajaSesion.ModoCaja.RESERVADO) {
            val esDueno = caja.usuario.id == usuarioId
            val esAdmin = usuario.rol == Usuario.RolUsuario.ADMIN_SISTEMA ||
                usuario.rol == Usuario.RolUsuario.ADMIN_SEDE

            if (!esDueno && !esAdmin) {
                throw BusinessException(
                    "Esta caja está en modo RESERVADO. Solo ${caja.usuario.nombres} ${caja.usuario.apellidos} " +
                        "o un administrador puede registrar pagos."
                )
            }
        }
    }

    private fun liberarMesaSiAplica(pedido: Pedido) {
        if (pedido.tipo != Pedido.TipoPedido.MESA) {
            return
        }

        pedido.mesa?.let { mesa ->
            val estadoAnterior = mesa.estado
            mesa.estado = Mesa.EstadoMesa.LIBRE
            mesa.pedidoActual = null
            mesaRepository.save(mesa)
            webSocketService.notificarMesaEstadoCambiado(mesa, estadoAnterior)
        }
    }

    private fun toMetodoPago(metodoPago: String): Pago.MetodoPago {
        return try {
            Pago.MetodoPago.valueOf(metodoPago)
        } catch (_: IllegalArgumentException) {
            throw BusinessException("Método de pago inválido: $metodoPago")
        }
    }

    private data class DetalleCobro(
        val pedidoDetalle: PedidoDetalle,
        val cantidad: Int,
        val monto: BigDecimal
    )

    @Transactional
    fun registrarMovimiento(cajaId: UUID, usuarioId: UUID, request: MovimientoCajaRequest): MovimientoCajaResponse {
        val caja = cajaSesionRepository.findById(cajaId)
            .orElseThrow { ResourceNotFoundException("Caja", cajaId.toString()) }

        if (caja.estado != CajaSesion.EstadoCaja.ABIERTA) {
            throw BusinessException("La caja no está abierta")
        }

        val usuario = usuarioRepository.findById(usuarioId)
            .orElseThrow { ResourceNotFoundException("Usuario", usuarioId.toString()) }

        if (caja.modo == CajaSesion.ModoCaja.RESERVADO && caja.usuario.id != usuarioId) {
            throw BusinessException(
                "Esta caja esta en modo RESERVADO. Solo ${caja.usuario.nombres} ${caja.usuario.apellidos} puede registrar movimientos."
            )
        }

        val movimiento = MovimientoCaja(
            cajaSesion = caja,
            tipo = MovimientoCaja.TipoMovimiento.valueOf(request.tipo),
            concepto = request.concepto,
            monto = request.monto,
            categoria = MovimientoCaja.CategoriaMovimiento.valueOf(request.categoria),
            realizadoPor = usuario,
            notas = request.notas
        )

        val saved = movimientoCajaRepository.save(movimiento)
        return saved.toResponse()
    }

    @Transactional(readOnly = true)
    fun calcularEstadoCaja(cajaId: UUID): EstadoCajaResponse {
        val caja = cajaSesionRepository.findById(cajaId)
            .orElseThrow { ResourceNotFoundException("Caja", cajaId.toString()) }

        // Obtener todos los pagos de esta caja
        val pagos = pagoRepository.findAllByCajaSesionId(cajaId)
            .filter { it.estado == Pago.EstadoPago.COMPLETADO }

        // Calcular totales por método de pago
        val totalVentas = pagos.sumOf { it.monto }
        val totalEfectivo = pagos
            .filter { it.metodoPago == Pago.MetodoPago.EFECTIVO || it.metodoPago == Pago.MetodoPago.PAGO_CONTRA_ENTREGA }
            .sumOf { it.monto }
        val totalTarjetas = BigDecimal.ZERO
        val totalDigitales = pagos.filter { it.metodoPago in listOf(Pago.MetodoPago.YAPE, Pago.MetodoPago.PLIN) }.sumOf { it.monto }

        // Obtener movimientos de caja
        val movimientos = movimientoCajaRepository.findAll().filter { it.cajaSesion.id == cajaId }
        val totalEntradas = movimientos.filter { it.tipo == MovimientoCaja.TipoMovimiento.ENTRADA }.sumOf { it.monto }
        val totalSalidas = movimientos.filter { it.tipo == MovimientoCaja.TipoMovimiento.SALIDA }.sumOf { it.monto }

        // Calcular saldo esperado
        val saldoEsperado = caja.montoApertura
            .add(totalEfectivo)
            .add(totalEntradas)
            .subtract(totalSalidas)

        return EstadoCajaResponse(
            cajaId = cajaId,
            estado = caja.estado.name,
            totalVentas = totalVentas,
            totalEfectivo = totalEfectivo,
            totalTarjetas = totalTarjetas,
            totalDigitales = totalDigitales,
            totalEntradas = totalEntradas,
            totalSalidas = totalSalidas,
            saldoEsperado = saldoEsperado,
            cantidadPedidos = pagos.distinctBy { it.pedido.id }.count().toLong()
        )
    }

    @Transactional(readOnly = true)
    fun findPagosByCaja(cajaId: UUID): List<PagoResponse> {
        return pagoRepository.findAllByCajaSesionId(cajaId)
            .sortedByDescending { it.fechaPago }
            .map { it.toResponseSimple() }
    }

    @Transactional(readOnly = true)
    fun findPagosByCajaGrouped(cajaId: UUID): PagosGroupedResponse {
        val pagos = pagoRepository.findAllByCajaSesionId(cajaId)
            .sortedByDescending { it.fechaPago }

        val grupos = pagos
            .groupBy { it.pedido.id }
            .values
            .map { pagosPedido ->
                val pagosOrdenados = pagosPedido.sortedByDescending { it.fechaPago }
                val primerPago = pagosOrdenados.minByOrNull { it.fechaPago }
                    ?: throw BusinessException("No se pudo calcular fecha del primer pago")
                val ultimoPago = pagosOrdenados.maxByOrNull { it.fechaPago }
                    ?: throw BusinessException("No se pudo calcular fecha del ultimo pago")
                val pedido = pagosOrdenados.first().pedido

                PagoPedidoGrupoResponse(
                    pedidoId = pedido.id,
                    pedidoCodigo = pedido.codigo,
                    totalPagadoPedido = pagosOrdenados.sumOf { it.monto },
                    cantidadPagos = pagosOrdenados.size,
                    fechaPrimerPago = primerPago.fechaPago,
                    fechaUltimoPago = ultimoPago.fechaPago,
                    pagos = pagosOrdenados.map { it.toResponseSimple() }
                )
            }
            .sortedByDescending { it.fechaUltimoPago }

        return PagosGroupedResponse(grupos = grupos)
    }

    @Transactional(readOnly = true)
    fun findMovimientosByCaja(cajaId: UUID): List<MovimientoCajaResponse> {
        return movimientoCajaRepository.findAll()
            .filter { it.cajaSesion.id == cajaId }
            .map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun findPedidosAnuladosByCaja(cajaId: UUID): List<PedidoAnuladoAuditResponse> {
        val caja = cajaSesionRepository.findById(cajaId)
            .orElseThrow { ResourceNotFoundException("Caja", cajaId.toString()) }

        val desde = caja.fechaApertura
        val hasta = caja.fechaCierre ?: LocalDateTime.now(clock)

        return pedidoRepository.findAllBySedeOrigenIdAndEstadoAndAnuladoEnBetweenOrderByAnuladoEnDesc(
            sedeId = caja.sede.id,
            estado = Pedido.EstadoPedido.ANULADO,
            desde = desde,
            hasta = hasta
        ).map { pedido ->
            PedidoAnuladoAuditResponse(
                pedidoId = pedido.id,
                codigo = pedido.codigo,
                tipo = pedido.tipo.name,
                mesaNumero = pedido.mesa?.numero,
                clienteNombre = pedido.clienteNombre,
                mozoNombre = "${pedido.mozo.nombres} ${pedido.mozo.apellidos}",
                total = pedido.total,
                motivoAnulacion = pedido.motivoAnulacion,
                anuladoEn = pedido.anuladoEn,
                anuladoPorNombre = pedido.anuladoPor?.let { "${it.nombres} ${it.apellidos}" },
                horaCreacion = pedido.horaCreacion
            )
        }
    }

    @Transactional(readOnly = true)
    fun findItemsAnuladosByCaja(cajaId: UUID): List<PedidoItemAnuladoAuditResponse> {
        val caja = cajaSesionRepository.findById(cajaId)
            .orElseThrow { ResourceNotFoundException("Caja", cajaId.toString()) }

        val desde = caja.fechaApertura
        val hasta = caja.fechaCierre ?: LocalDateTime.now(clock)

        return pedidoDetalleRepository
            .findAllByAnuladoTrueAndPedidoSedeOrigenIdAndAnuladoEnBetweenOrderByAnuladoEnDesc(
                sedeId = caja.sede.id,
                desde = desde,
                hasta = hasta
            )
            .map { item ->
                val pedido = item.pedido
                PedidoItemAnuladoAuditResponse(
                    pedidoId = pedido.id,
                    codigo = pedido.codigo,
                    tipo = pedido.tipo.name,
                    mesaNumero = pedido.mesa?.numero,
                    mozoNombre = "${pedido.mozo.nombres} ${pedido.mozo.apellidos}",
                    itemId = item.id,
                    itemPadreId = item.itemPadre?.id,
                    productoNombre = item.productoNombre,
                    cantidadAnulada = item.cantidad,
                    subtotalAnulado = item.subtotal,
                    motivoAnulacion = item.motivoAnulacion,
                    anuladoEn = item.anuladoEn,
                    anuladoPorNombre = item.anuladoPor?.let { "${it.nombres} ${it.apellidos}" },
                    horaCreacionPedido = pedido.horaCreacion
                )
            }
    }

    // Extension functions para convertir a response
    private fun CajaSesion.toResponse(): CajaResponse = CajaResponse(
        id = this.id,
        sedeId = this.sede.id,
        sedeNombre = this.sede.nombre,
        usuarioId = this.usuario.id,
        usuarioNombre = "${this.usuario.nombres} ${this.usuario.apellidos}",
        montoApertura = this.montoApertura,
        montoCierre = this.montoCierre,
        montoSistema = this.montoSistema,
        diferencia = this.diferencia,
        estado = this.estado.name,
        fechaApertura = this.fechaApertura,
        fechaCierre = this.fechaCierre,
        modo = this.modo.name
    )

    private fun Pago.toResponseSimple(): PagoResponse = PagoResponse(
        id = this.id,
        pedidoId = this.pedido.id,
        pedidoCodigo = this.pedido.codigo,
        monto = this.monto,
        propina = this.propina,
        metodoPago = this.metodoPago.name,
        referencia = this.referencia,
        vuelto = this.vuelto,
        esPagoMixto = false,
        detalles = null,
        fechaPago = this.fechaPago,
        operacionPagoId = this.operacionPagoId
    )

    private fun Pago.toDetalleResponse(): PagoDetalleResponse = PagoDetalleResponse(
        id = this.id,
        metodoPago = this.metodoPago.name,
        monto = this.monto,
        referencia = this.referencia,
        vuelto = this.vuelto
    )

    private fun MovimientoCaja.toResponse(): MovimientoCajaResponse = MovimientoCajaResponse(
        id = this.id,
        tipo = this.tipo.name,
        concepto = this.concepto,
        monto = this.monto,
        categoria = this.categoria.name,
        realizadoPor = "${this.realizadoPor.nombres} ${this.realizadoPor.apellidos}",
        notas = this.notas,
        createdAt = this.createdAt ?: LocalDateTime.now(clock)
    )
}
