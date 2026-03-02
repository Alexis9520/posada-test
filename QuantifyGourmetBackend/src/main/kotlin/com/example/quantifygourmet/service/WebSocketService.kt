package com.example.quantifygourmet.service

import com.example.quantifygourmet.dto.websocket.*
import com.example.quantifygourmet.entity.Pedido
import com.example.quantifygourmet.entity.PedidoDetalle
import com.example.quantifygourmet.entity.Mesa
import com.example.quantifygourmet.entity.Pago
import com.example.quantifygourmet.entity.PagoDetalleItem
import com.example.quantifygourmet.entity.PrintJob
import com.example.quantifygourmet.entity.Sede
import org.springframework.messaging.simp.SimpMessagingTemplate
import org.springframework.stereotype.Service
import java.math.BigDecimal
import java.math.RoundingMode
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.UUID

/**
 * Servicio para enviar notificaciones WebSocket
 */
@Service
class WebSocketService(
    private val messagingTemplate: SimpMessagingTemplate,
    private val printJobService: PrintJobService
) {

    private companion object {
        val TICKET_DATE_TIME_FORMATTER: DateTimeFormatter = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")
        const val KITCHEN_TICKET_WIDTH = 48
    }

    // ==========================================
    //  EVENTOS DE MESAS
    // ==========================================

    /**
     * Notifica que cambió el estado de una mesa
     */
    fun notificarMesaEstadoCambiado(mesa: Mesa, estadoAnterior: Mesa.EstadoMesa) {
        val event = MesaEstadoCambiadoEvent(
            mesaId = mesa.id,
            sedeId = mesa.sede.id,
            sedeNombre = mesa.sede.nombre,
            numero = mesa.numero,
            estadoAnterior = estadoAnterior.name,
            estadoNuevo = mesa.estado.name,
            pedidoActualId = mesa.pedidoActual?.id,
            pedidoActualCodigo = mesa.pedidoActual?.codigo
        )
        
        // Enviar a todos los suscriptores de la sede
        messagingTemplate.convertAndSend(
            "/topic/sede/${mesa.sede.id}/mesas/estado",
            event
        )
        
        // También enviar a canal general de mesas
        messagingTemplate.convertAndSend(
            "/topic/mesas/estado",
            event
        )
    }

    /**
     * Notifica que se actualizó una mesa (posición, dimensiones, etc)
     */
    fun notificarMesaActualizada(mesa: Mesa) {
        val event = MesaActualizadaEvent(
            mesaId = mesa.id,
            sedeId = mesa.sede.id,
            sedeNombre = mesa.sede.nombre,
            numero = mesa.numero,
            capacidad = mesa.capacidad,
            posX = mesa.posX,
            posY = mesa.posY,
            width = mesa.width,
            height = mesa.height,
            rotation = mesa.rotation,
            forma = mesa.forma.name,
            ubicacion = mesa.ubicacion
        )
        
        // Enviar a la sede específica
        messagingTemplate.convertAndSend(
            "/topic/sede/${mesa.sede.id}/mesas/actualizada",
            event
        )
    }

    /**
     * Notifica que se creó una nueva mesa
     */
    fun notificarMesaCreada(mesa: Mesa) {
        val event = MesaCreadaEvent(
            mesa = mesa.toResponse()
        )
        
        // Enviar a la sede específica
        messagingTemplate.convertAndSend(
            "/topic/sede/${mesa.sede.id}/mesas/nueva",
            event
        )
        
        // También notificar en canal general
        messagingTemplate.convertAndSend(
            "/topic/mesas/nueva",
            event
        )
    }

    /**
     * Notifica que se eliminó una mesa (marcada como INACTIVA)
     */
    fun notificarMesaEliminada(mesa: Mesa) {
        val event = MesaEliminadaEvent(
            mesaId = mesa.id,
            sedeId = mesa.sede.id,
            sedeNombre = mesa.sede.nombre,
            numero = mesa.numero
        )
        
        // Enviar a la sede específica
        messagingTemplate.convertAndSend(
            "/topic/sede/${mesa.sede.id}/mesas/eliminada",
            event
        )
    }

    /**
     * Notifica que se reactivó una mesa inactiva
     */
    fun notificarMesaReactivada(mesa: Mesa) {
        val event = MesaReactivadaEvent(
            mesaId = mesa.id,
            sedeId = mesa.sede.id,
            sedeNombre = mesa.sede.nombre,
            numero = mesa.numero
        )
        
        // Enviar a la sede específica
        messagingTemplate.convertAndSend(
            "/topic/sede/${mesa.sede.id}/mesas/reactivada",
            event
        )
    }

    // Helper para convertir Mesa a Response (extensión privada)
    private fun Mesa.toResponse() = com.example.quantifygourmet.dto.response.MesaResponse(
        id = this.id,
        sedeId = this.sede.id,
        sedeNombre = this.sede.nombre,
        numero = this.numero,
        capacidad = this.capacidad,
        ubicacion = this.ubicacion,
        estado = this.estado.name,
        pedidoActualId = this.pedidoActual?.id,
        pedidoActualCodigo = this.pedidoActual?.codigo,
        qrCode = this.qrCode,
        posX = this.posX,
        posY = this.posY,
        rotation = this.rotation,
        width = this.width,
        height = this.height,
        forma = this.forma.name,
        createdAt = this.createdAt
    )

    // ==========================================
    //  EVENTOS DE PEDIDOS (CÓDIGO EXISTENTE)
    // ==========================================

    /**
     * Notifica a todas las sedes que se creó un nuevo pedido
     */
    fun notificarPedidoCreado(pedido: Pedido) {
        val event = PedidoCreadoEvent(
            pedidoId = pedido.id,
            codigo = pedido.codigo,
            sedeOrigenId = pedido.sedeOrigen.id,
            sedeOrigenNombre = pedido.sedeOrigen.nombre,
            mesaNumero = pedido.mesa?.numero,
            mozoNombre = "${pedido.mozo.nombres} ${pedido.mozo.apellidos}",
            total = pedido.total
        )
        
        // Enviar a todos los suscriptores de pedidos nuevos
        messagingTemplate.convertAndSend("/topic/pedidos/nuevos", event)
        
        // Enviar específicamente a la sede origen
        messagingTemplate.convertAndSend(
            "/topic/sede/${pedido.sedeOrigen.id}/pedidos", 
            event
        )
    }

    fun notificarPedidoOperativoActualizado(pedido: Pedido, tipoEvento: TipoEventoPedidoOperativo) {
        val event = PedidoOperativoUpdatedEvent(
            tipoEvento = tipoEvento,
            pedidoId = pedido.id,
            codigo = pedido.codigo,
            sedeOrigenId = pedido.sedeOrigen.id,
            tipoPedido = pedido.tipo.name,
            estadoPedido = pedido.estado.name,
            mesaNumero = pedido.mesa?.numero
        )

        messagingTemplate.convertAndSend(
            "/topic/sede/${pedido.sedeOrigen.id}/pedidos/operativos",
            event
        )
    }

    fun notificarPedidoEnviadoACocina(
        pedido: Pedido,
        items: List<PedidoDetalle>,
        tipoEvento: TipoEventoCocina = TipoEventoCocina.NUEVO_PEDIDO
    ) {
        val horaEnvio = pedido.horaEnvioCocina ?: java.time.LocalDateTime.now()

        val itemsPorSede = items
            .filter { !it.anulado }
            .groupBy { it.sedeCocina?.id }

        itemsPorSede.forEach { (sedeCocinaId, detalles) ->
            if (sedeCocinaId == null || detalles.isEmpty()) {
                return@forEach
            }

            val sedeCocinaNombre = detalles.first().sedeCocina?.nombre ?: "Sede cocina"
            val event = CocinaPedidoRecibidoEvent(
                pedidoId = pedido.id,
                codigo = pedido.codigo,
                sedeOrigenId = pedido.sedeOrigen.id,
                sedeOrigenNombre = pedido.sedeOrigen.nombre,
                sedeCocinaId = sedeCocinaId,
                sedeCocinaNombre = sedeCocinaNombre,
                mesaNumero = pedido.mesa?.numero,
                mozoNombre = "${pedido.mozo.nombres} ${pedido.mozo.apellidos}",
                tipoEvento = tipoEvento,
                horaEnvioCocina = horaEnvio,
                items = detalles.map {
                    CocinaPedidoItemEvent(
                        itemId = it.id,
                        itemPadreId = it.itemPadre?.id,
                        productoNombre = it.productoNombre,
                        cantidad = it.cantidad,
                        notas = it.notas,
                        tipo = it.tipo.name,
                        esImprovisado = it.esImprovisado
                    )
                }
            )

            messagingTemplate.convertAndSend("/topic/cocina/$sedeCocinaId/pedidos", event)

            val lineasComanda = buildKitchenTicketLines(pedido, sedeCocinaNombre, detalles, tipoEvento, horaEnvio)
            val job = printJobService.crearJobComanda(
                pedidoId = pedido.id,
                sedeId = sedeCocinaId,
                lineas = lineasComanda,
                itemIds = detalles.map { it.id }
            )

            val printJob = ImpresionComandaEvent(
                jobId = job.id,
                pedidoId = pedido.id,
                codigo = pedido.codigo,
                sedeOrigenNombre = pedido.sedeOrigen.nombre,
                sedeCocinaId = sedeCocinaId,
                sedeCocinaNombre = sedeCocinaNombre,
                mesaNumero = pedido.mesa?.numero,
                mozoNombre = "${pedido.mozo.nombres} ${pedido.mozo.apellidos}",
                tipoEvento = tipoEvento,
                horaEnvioCocina = horaEnvio,
                lineas = lineasComanda
            )

            messagingTemplate.convertAndSend("/topic/impresion/cocina/$sedeCocinaId/comandas", printJob)
        }
    }

    private fun buildKitchenTicketLines(
        pedido: Pedido,
        sedeCocinaNombre: String,
        detalles: List<PedidoDetalle>,
        tipoEvento: TipoEventoCocina,
        horaEnvio: java.time.LocalDateTime
    ): List<String> {
        val fechaHora = formatTicketDateTime(horaEnvio)
        val encabezado = if (tipoEvento == TipoEventoCocina.ADENDA) "ADENDA COCINA" else "COMANDA COCINA"

        val lineas = mutableListOf<String>()
        lineas += kitchenSeparator('=')
        lineas += centerKitchenText(encabezado)
        lineas += centerKitchenText("PEDIDO ${pedido.codigo}")
        lineas += kitchenSeparator('=')
        lineas += formatKitchenField("ORIGEN", pedido.sedeOrigen.nombre)
        lineas += formatKitchenField("COCINA", sedeCocinaNombre)
        lineas += formatKitchenField("TIPO", pedido.tipo.name)
        lineas += formatKitchenField("MESA", pedido.mesa?.numero ?: "-")
        lineas += formatKitchenField("MOZO", "${pedido.mozo.nombres} ${pedido.mozo.apellidos}")
        lineas += formatKitchenField("FECHA", fechaHora)
        val notaPedido = pedido.notas?.trim().takeIf { !it.isNullOrBlank() }
        if (notaPedido != null) {
            lineas += kitchenSeparator('-')
            lineas += "NOTA PEDIDO:"
            lineas += wrapKitchenText(notaPedido, "  ")
        }
        lineas += kitchenSeparator('-')
        lineas += centerKitchenText("DETALLE")
        lineas += kitchenSeparator('-')

        val itemsPorPadre = detalles
            .filter { it.itemPadre != null }
            .groupBy { it.itemPadre?.id }
        val itemsPadre = detalles.filter { it.itemPadre == null }

        itemsPadre.forEachIndexed { index, item ->
            val tipoProducto = resolveTipoProductoLabel(item)
            val itemTitulo = "${index + 1}. ${item.cantidad} x ${item.productoNombre}"
            lineas += wrapKitchenText(itemTitulo)
            lineas += "   [${tipoProducto}] [${item.tipo.name}]"
            val notaItem = item.notas?.trim().takeIf { !it.isNullOrBlank() }
            if (notaItem != null) {
                lineas += "   Nota item:"
                lineas += wrapKitchenText(notaItem, "     ")
            }

            itemsPorPadre[item.id].orEmpty().forEach { extra ->
                lineas += wrapKitchenText("   + ${extra.cantidad} x ${extra.productoNombre}", "   ")
                val notaExtra = extra.notas?.trim().takeIf { !it.isNullOrBlank() }
                if (notaExtra != null) {
                    lineas += "      Nota extra:"
                    lineas += wrapKitchenText(notaExtra, "        ")
                }
            }

            lineas += kitchenSeparator('.')
        }

        val idsPadre = itemsPadre.map { it.id }.toSet()
        val extrasHuerfanos = detalles.filter { it.itemPadre != null && it.itemPadre?.id !in idsPadre }
        extrasHuerfanos.forEach { extra ->
            lineas += wrapKitchenText("+ ${extra.cantidad} x ${extra.productoNombre}")
            lineas += kitchenSeparator('.')
        }

        lineas += kitchenSeparator('-')
        lineas += formatKitchenField("TOTAL ITEMS", detalles.sumOf { it.cantidad }.toString())
        lineas += kitchenSeparator('=')
        lineas += "\n\n"

        return lineas
    }

    private fun kitchenSeparator(char: Char): String = char.toString().repeat(KITCHEN_TICKET_WIDTH)

    private fun centerKitchenText(text: String): String {
        val clean = text.trim()
        if (clean.length >= KITCHEN_TICKET_WIDTH) {
            return clean.take(KITCHEN_TICKET_WIDTH)
        }
        val leftPadding = (KITCHEN_TICKET_WIDTH - clean.length) / 2
        return " ".repeat(leftPadding) + clean
    }

    private fun formatKitchenField(label: String, value: String): List<String> {
        val prefix = "$label: "
        val availableWidth = (KITCHEN_TICKET_WIDTH - prefix.length).coerceAtLeast(8)
        val wrapped = wrapTextToWidth(value.trim(), availableWidth)
        return wrapped.mapIndexed { index, part ->
            if (index == 0) {
                prefix + part
            } else {
                " ".repeat(prefix.length) + part
            }
        }
    }

    private fun formatTicketAmountLine(label: String, amount: BigDecimal): List<String> {
        val monto = "S/ ${amount.setScale(2, RoundingMode.HALF_UP)}"
        return formatTicketKeyValueLine(label, monto)
    }

    private fun formatTicketKeyValueLine(label: String, value: String): List<String> {
        val cleanLabel = label.trim()
        val cleanValue = value.trim()

        if (cleanLabel.isBlank()) {
            return wrapTextToWidth(cleanValue, KITCHEN_TICKET_WIDTH)
        }

        val maxLabelWidth = (KITCHEN_TICKET_WIDTH - cleanValue.length - 1).coerceAtLeast(8)
        val wrappedLabel = wrapTextToWidth(cleanLabel, maxLabelWidth)
        return wrappedLabel.mapIndexed { index, part ->
            if (index < wrappedLabel.lastIndex) {
                part
            } else {
                val spaces = (KITCHEN_TICKET_WIDTH - part.length - cleanValue.length).coerceAtLeast(1)
                part + " ".repeat(spaces) + cleanValue
            }
        }
    }

    private fun wrapKitchenText(text: String, indent: String = ""): List<String> {
        val availableWidth = (KITCHEN_TICKET_WIDTH - indent.length).coerceAtLeast(8)
        return wrapTextToWidth(text.trim(), availableWidth).map { indent + it }
    }

    private fun wrapTextToWidth(text: String, width: Int): List<String> {
        if (text.isBlank()) {
            return listOf("")
        }

        val normalized = text.trim().replace("\\s+".toRegex(), " ")
        val words = normalized.split(" ")
        val lines = mutableListOf<String>()
        var current = StringBuilder()

        fun flushCurrent() {
            if (current.isNotEmpty()) {
                lines += current.toString()
                current = StringBuilder()
            }
        }

        words.forEach { word ->
            if (word.length > width) {
                flushCurrent()
                var start = 0
                while (start < word.length) {
                    val end = (start + width).coerceAtMost(word.length)
                    lines += word.substring(start, end)
                    start = end
                }
                return@forEach
            }

            val candidateLength = if (current.isEmpty()) word.length else current.length + 1 + word.length
            if (candidateLength <= width) {
                if (current.isNotEmpty()) current.append(' ')
                current.append(word)
            } else {
                flushCurrent()
                current.append(word)
            }
        }

        flushCurrent()
        return lines
    }

    private fun resolveTipoProductoLabel(item: PedidoDetalle): String {
        val tipoProducto = item.producto?.tipo ?: return "PLATO"
        return when (tipoProducto) {
            com.example.quantifygourmet.entity.Producto.TipoProducto.ELABORADO -> "PLATO"
            com.example.quantifygourmet.entity.Producto.TipoProducto.BEBIDA -> "BEBIDA"
            com.example.quantifygourmet.entity.Producto.TipoProducto.COMBO -> "COMBO"
        }
    }

    private fun resolveLogoTicketKey(pedido: Pedido): LogoTicketKey? = when (pedido.sedeOrigen.tipo) {
        Sede.TipoSede.POLLERIA -> LogoTicketKey.POLLERIA
        Sede.TipoSede.RESTAURANTE -> LogoTicketKey.RESTAURANTE
        Sede.TipoSede.BAR,
        Sede.TipoSede.DELIVERY_HUB -> null
    }

    private fun formatTicketDateTime(dateTime: LocalDateTime): String =
        dateTime.format(TICKET_DATE_TIME_FORMATTER)

    fun notificarPrecuentaImpresion(pedido: Pedido, items: List<PedidoDetalle>) {
        val fechaHoraImpresion = LocalDateTime.now()
        val lineasPrecuenta = buildPrecuentaLines(pedido, items, fechaHoraImpresion)
        val job = printJobService.crearJobCaja(
            tipoDocumento = PrintJob.TipoDocumento.PRECUENTA,
            pedidoId = pedido.id,
            sedeId = pedido.sedeOrigen.id,
            lineas = lineasPrecuenta
        )

        val event = ImpresionCajaEvent(
            jobId = job.id,
            tipoDocumento = TipoDocumentoImpresion.PRECUENTA,
            pedidoId = pedido.id,
            codigo = pedido.codigo,
            sedeOrigenId = pedido.sedeOrigen.id,
            sedeOrigenNombre = pedido.sedeOrigen.nombre,
            mesaNumero = pedido.mesa?.numero,
            mozoNombre = "${pedido.mozo.nombres} ${pedido.mozo.apellidos}",
            lineas = lineasPrecuenta
        )

        messagingTemplate.convertAndSend(
            "/topic/impresion/caja/${pedido.sedeOrigen.id}/precuentas",
            event
        )
    }

    fun notificarTicketVentaImpresion(pedido: Pedido, items: List<PedidoDetalle>, pagos: List<Pago>) {
        val fechaHoraImpresion = pedido.horaCierre ?: LocalDateTime.now()
        val lineasTicket = buildTicketVentaLines(pedido, items, pagos, fechaHoraImpresion)
        val job = printJobService.crearJobCaja(
            tipoDocumento = PrintJob.TipoDocumento.TICKET_VENTA,
            pedidoId = pedido.id,
            sedeId = pedido.sedeOrigen.id,
            lineas = lineasTicket
        )

        val event = ImpresionCajaEvent(
            jobId = job.id,
            tipoDocumento = TipoDocumentoImpresion.TICKET_VENTA,
            pedidoId = pedido.id,
            codigo = pedido.codigo,
            sedeOrigenId = pedido.sedeOrigen.id,
            sedeOrigenNombre = pedido.sedeOrigen.nombre,
            mesaNumero = pedido.mesa?.numero,
            mozoNombre = "${pedido.mozo.nombres} ${pedido.mozo.apellidos}",
            lineas = lineasTicket,
            logoKey = resolveLogoTicketKey(pedido)
        )

        messagingTemplate.convertAndSend(
            "/topic/impresion/caja/${pedido.sedeOrigen.id}/tickets-venta",
            event
        )
    }

    fun notificarTicketOperacionImpresion(
        pedido: Pedido,
        operacionPagoId: UUID,
        itemsOperacion: List<PagoDetalleItem>,
        pagosOperacion: List<Pago>
    ) {
        val pagosCompletados = pagosOperacion.filter { it.estado == Pago.EstadoPago.COMPLETADO }
        if (pagosCompletados.isEmpty()) {
            return
        }

        val fechaHoraImpresion = pagosCompletados.minByOrNull { it.fechaPago }?.fechaPago ?: LocalDateTime.now()
        val lineasTicket = buildTicketOperacionLines(
            pedido = pedido,
            operacionPagoId = operacionPagoId,
            itemsOperacion = itemsOperacion,
            pagosOperacion = pagosCompletados,
            fechaHoraImpresion = fechaHoraImpresion
        )

        val job = printJobService.crearJobCaja(
            tipoDocumento = PrintJob.TipoDocumento.TICKET_VENTA,
            pedidoId = pedido.id,
            sedeId = pedido.sedeOrigen.id,
            lineas = lineasTicket
        )

        val event = ImpresionCajaEvent(
            jobId = job.id,
            tipoDocumento = TipoDocumentoImpresion.TICKET_VENTA,
            pedidoId = pedido.id,
            codigo = pedido.codigo,
            sedeOrigenId = pedido.sedeOrigen.id,
            sedeOrigenNombre = pedido.sedeOrigen.nombre,
            mesaNumero = pedido.mesa?.numero,
            mozoNombre = "${pedido.mozo.nombres} ${pedido.mozo.apellidos}",
            lineas = lineasTicket
        )

        messagingTemplate.convertAndSend(
            "/topic/impresion/caja/${pedido.sedeOrigen.id}/tickets-venta",
            event
        )
    }

    private fun buildPrecuentaLines(
        pedido: Pedido,
        items: List<PedidoDetalle>,
        fechaHoraImpresion: LocalDateTime
    ): List<String> {
        val itemsActivos = items.filter { !it.anulado }
        val lineas = mutableListOf<String>()
        lineas += kitchenSeparator('=')
        lineas += centerKitchenText("PRECUENTA")
        lineas += centerKitchenText("PEDIDO ${pedido.codigo}")
        lineas += kitchenSeparator('=')
        lineas += formatKitchenField("SEDE", pedido.sedeOrigen.nombre)
        lineas += formatKitchenField("TIPO", pedido.tipo.name)
        lineas += formatKitchenField("MESA", pedido.mesa?.numero ?: "-")
        lineas += formatKitchenField("MOZO", "${pedido.mozo.nombres} ${pedido.mozo.apellidos}")
        lineas += formatKitchenField("FECHA", formatTicketDateTime(fechaHoraImpresion))
        lineas += kitchenSeparator('-')
        lineas += centerKitchenText("DETALLE")
        lineas += kitchenSeparator('-')

        itemsActivos.forEachIndexed { index, item ->
            val itemTitulo = "${index + 1}. ${item.cantidad} x ${item.productoNombre}"
            lineas += wrapKitchenText(itemTitulo)
            lineas += formatTicketAmountLine("IMPORTE", item.subtotal)
            lineas += kitchenSeparator('.')
        }

        lineas += kitchenSeparator('-')
        lineas += formatTicketAmountLine("SUBTOTAL", pedido.subtotal)
        lineas += formatTicketAmountLine("TOTAL", pedido.total)
        lineas += kitchenSeparator('=')
        lineas += centerKitchenText("DOCUMENTO REFERENCIAL")
        lineas += "\n\n"
        return lineas
    }

    private fun buildTicketVentaLines(
        pedido: Pedido,
        items: List<PedidoDetalle>,
        pagos: List<Pago>,
        fechaHoraImpresion: LocalDateTime
    ): List<String> {
        val itemsActivos = items.filter { !it.anulado }
        val pagosCompletados = pagos.filter { it.estado == Pago.EstadoPago.COMPLETADO }
        val lineas = mutableListOf<String>()
        lineas += kitchenSeparator('=')
        lineas += centerKitchenText("TICKET DE VENTA")
        lineas += centerKitchenText("PEDIDO ${pedido.codigo}")
        lineas += kitchenSeparator('=')
        lineas += formatKitchenField("SEDE", pedido.sedeOrigen.nombre)
        lineas += formatKitchenField("TIPO", pedido.tipo.name)
        lineas += formatKitchenField("MESA", pedido.mesa?.numero ?: "-")
        lineas += formatKitchenField("MOZO", "${pedido.mozo.nombres} ${pedido.mozo.apellidos}")
        lineas += formatKitchenField("FECHA", formatTicketDateTime(fechaHoraImpresion))
        lineas += kitchenSeparator('-')
        lineas += centerKitchenText("DETALLE")
        lineas += kitchenSeparator('-')

        itemsActivos.forEachIndexed { index, item ->
            val itemTitulo = "${index + 1}. ${item.cantidad} x ${item.productoNombre}"
            lineas += wrapKitchenText(itemTitulo)
            lineas += formatTicketAmountLine("IMPORTE", item.subtotal)
            lineas += kitchenSeparator('.')
        }

        val propina = pagos.sumOf { it.propina }
        val totalPagado = pagos.sumOf { it.monto.add(it.propina) }
        val vuelto = pagos.sumOf { it.vuelto ?: BigDecimal.ZERO }

        lineas += kitchenSeparator('-')
        lineas += formatTicketAmountLine("SUBTOTAL", pedido.subtotal)
        if (propina > BigDecimal.ZERO) {
            lineas += formatTicketAmountLine("PROPINA", propina)
        }
        lineas += formatTicketAmountLine("TOTAL", pedido.total)
        lineas += kitchenSeparator('-')
        lineas += centerKitchenText("PAGOS")
        lineas += kitchenSeparator('-')

        pagosCompletados.forEach { pago ->
            val metodo = pago.metodoPago.name.replace('_', ' ')
            val montoPago = pago.monto.add(pago.propina)
            lineas += formatTicketAmountLine("PAGO $metodo", montoPago)
        }

        lineas += kitchenSeparator('-')
        lineas += formatTicketAmountLine("TOTAL PAGADO", totalPagado)
        if (vuelto > BigDecimal.ZERO) {
            lineas += formatTicketAmountLine("VUELTO", vuelto)
        }
        lineas += kitchenSeparator('=')
        lineas += centerKitchenText("GRACIAS POR SU PREFERENCIA")
        lineas += "\n\n"
        return lineas
    }

    private fun buildTicketOperacionLines(
        pedido: Pedido,
        operacionPagoId: UUID,
        itemsOperacion: List<PagoDetalleItem>,
        pagosOperacion: List<Pago>,
        fechaHoraImpresion: LocalDateTime
    ): List<String> {
        val lineas = mutableListOf<String>()
        val totalOperacion = pagosOperacion.sumOf { it.monto }.setScale(2, RoundingMode.HALF_UP)
        val propinaOperacion = pagosOperacion.sumOf { it.propina }.setScale(2, RoundingMode.HALF_UP)
        val totalCobrado = totalOperacion.add(propinaOperacion).setScale(2, RoundingMode.HALF_UP)
        val vueltoOperacion = pagosOperacion.sumOf { it.vuelto ?: BigDecimal.ZERO }.setScale(2, RoundingMode.HALF_UP)

        lineas += kitchenSeparator('=')
        lineas += centerKitchenText("COMPROBANTE DE PAGO")
        lineas += centerKitchenText("PEDIDO ${pedido.codigo}")
        lineas += kitchenSeparator('=')
        lineas += formatKitchenField("SEDE", pedido.sedeOrigen.nombre)
        lineas += formatKitchenField("TIPO", pedido.tipo.name)
        lineas += formatKitchenField("MESA", pedido.mesa?.numero ?: "-")
        lineas += formatKitchenField("MOZO", "${pedido.mozo.nombres} ${pedido.mozo.apellidos}")
        lineas += formatKitchenField("OPERACION", operacionPagoId.toString().take(8))
        lineas += formatKitchenField("FECHA", formatTicketDateTime(fechaHoraImpresion))
        lineas += kitchenSeparator('-')
        lineas += centerKitchenText("ITEMS COBRADOS")
        lineas += kitchenSeparator('-')

        if (itemsOperacion.isEmpty()) {
            lineas += "Sin detalle de items en esta operacion"
        } else {
            itemsOperacion.forEachIndexed { index, item ->
                val itemTitulo = "${index + 1}. ${item.cantidad} x ${item.pedidoDetalle.productoNombre}"
                lineas += wrapKitchenText(itemTitulo)
                lineas += formatTicketAmountLine("IMPORTE", item.monto)
                lineas += kitchenSeparator('.')
            }
        }

        lineas += kitchenSeparator('-')
        lineas += centerKitchenText("METODOS DE PAGO")
        lineas += kitchenSeparator('-')

        pagosOperacion.forEach { pago ->
            val metodo = formatTicketPaymentMethod(pago.metodoPago.name)
            val montoPago = pago.monto.add(pago.propina)
            lineas += formatTicketAmountLine("PAGO $metodo", montoPago)

            val referencia = pago.referencia?.trim().takeIf { !it.isNullOrBlank() }
            if (referencia != null) {
                lineas += formatTicketKeyValueLine("REF", referencia)
            }
        }

        lineas += kitchenSeparator('-')
        lineas += formatTicketAmountLine("TOTAL OPERACION", totalOperacion)
        if (propinaOperacion > BigDecimal.ZERO) {
            lineas += formatTicketAmountLine("PROPINA", propinaOperacion)
        }
        lineas += formatTicketAmountLine("TOTAL COBRADO", totalCobrado)
        if (vueltoOperacion > BigDecimal.ZERO) {
            lineas += formatTicketAmountLine("VUELTO", vueltoOperacion)
        }
        lineas += kitchenSeparator('=')
        lineas += centerKitchenText("GRACIAS POR SU PREFERENCIA")
        lineas += "\n\n"
        return lineas
    }

    private fun formatTicketPaymentMethod(rawMethod: String): String {
        return rawMethod
            .lowercase()
            .replace('_', ' ')
            .split(' ')
            .joinToString(" ") { part ->
                part.replaceFirstChar { if (it.isLowerCase()) it.titlecase() else it.toString() }
            }
    }

    /**
     * Notifica que un pedido fue entregado
     */
    fun notificarPedidoEntregado(pedido: Pedido) {
        val event = PedidoEntregadoEvent(
            pedidoId = pedido.id,
            codigo = pedido.codigo,
            mesaNumero = pedido.mesa?.numero
        )
        
        messagingTemplate.convertAndSend(
            "/topic/sede/${pedido.sedeOrigen.id}/pedidos-entregados",
            event
        )
    }

    /**
     * Notifica que un pedido fue anulado
     */
    fun notificarPedidoAnulado(pedido: Pedido) {
        val event = PedidoAnuladoEvent(
            pedidoId = pedido.id,
            codigo = pedido.codigo,
            motivo = pedido.motivoAnulacion ?: "Sin motivo",
            anuladoPor = pedido.anuladoPor?.let { "${it.nombres} ${it.apellidos}" } ?: "Desconocido"
        )
        
        // Notificar a todos
        messagingTemplate.convertAndSend("/topic/pedidos/anulados", event)
        
        // Notificar específicamente a la sede
        messagingTemplate.convertAndSend(
            "/topic/sede/${pedido.sedeOrigen.id}/pedidos-anulados",
            event
        )
    }

    /**
     * Envía una notificación general
     */
    fun enviarNotificacion(tipo: TipoNotificacion, mensaje: String, pedidoId: java.util.UUID? = null) {
        val event = NotificacionEvent(
            tipo = tipo,
            mensaje = mensaje,
            pedidoId = pedidoId
        )
        
        messagingTemplate.convertAndSend("/topic/notificaciones", event)
    }

}
