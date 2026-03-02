package com.example.quantifygourmet.service

import com.example.quantifygourmet.exception.ResourceNotFoundException
import com.example.quantifygourmet.repository.PagoDetalleItemRepository
import com.example.quantifygourmet.repository.PagoRepository
import com.example.quantifygourmet.repository.PedidoDetalleRepository
import com.example.quantifygourmet.repository.PedidoRepository
import com.lowagie.text.Document
import com.lowagie.text.Element
import com.lowagie.text.Font
import com.lowagie.text.Paragraph
import com.lowagie.text.Phrase
import com.lowagie.text.Rectangle
import com.lowagie.text.pdf.PdfPCell
import com.lowagie.text.pdf.PdfPTable
import com.lowagie.text.pdf.PdfWriter
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.io.ByteArrayOutputStream
import java.math.RoundingMode
import java.time.format.DateTimeFormatter
import java.util.UUID

@Service
class PrecuentaPdfService(
    private val pedidoRepository: PedidoRepository,
    private val pedidoDetalleRepository: PedidoDetalleRepository,
    private val pagoRepository: PagoRepository,
    private val pagoDetalleItemRepository: PagoDetalleItemRepository,
    private val webSocketService: WebSocketService
) {

    companion object {
        private const val TICKET_WIDTH_80MM = 226.77f
        private const val TICKET_HEIGHT = 1200f
    }

    @Transactional(readOnly = true)
    fun generarPrecuentaPdf(pedidoId: UUID): ByteArray {
        val pedido = pedidoRepository.findById(pedidoId)
            .orElseThrow { ResourceNotFoundException("Pedido", pedidoId.toString()) }
        val items = pedidoDetalleRepository.findAllByPedidoId(pedidoId).filter { !it.anulado }

        webSocketService.notificarPrecuentaImpresion(pedido, items)

        val output = ByteArrayOutputStream()
        val ticketSize = Rectangle(TICKET_WIDTH_80MM, TICKET_HEIGHT)
        val document = Document(ticketSize, 10f, 10f, 10f, 10f)
        PdfWriter.getInstance(document, output)
        document.open()

        val titleFont = Font(Font.HELVETICA, 11f, Font.BOLD)
        val subtitleFont = Font(Font.HELVETICA, 8.5f, Font.BOLD)
        val bodyFont = Font(Font.HELVETICA, 8f, Font.NORMAL)
        val smallFont = Font(Font.HELVETICA, 7f, Font.NORMAL)
        val totalFont = Font(Font.HELVETICA, 10f, Font.BOLD)

        val header = Paragraph("LA POSADA", titleFont).apply {
            alignment = Element.ALIGN_CENTER
            spacingAfter = 2f
        }
        document.add(header)

        val precuenta = Paragraph("PRE-CUENTA", subtitleFont).apply {
            alignment = Element.ALIGN_CENTER
            spacingAfter = 6f
        }
        document.add(precuenta)

        val sedeTipo = formatSedeTipo(pedido.sedeOrigen.tipo.name)
        document.add(Paragraph("Sede: ${pedido.sedeOrigen.nombre} ($sedeTipo)", bodyFont))
        if (!pedido.sedeOrigen.direccion.isNullOrBlank()) {
            document.add(Paragraph("Dir: ${pedido.sedeOrigen.direccion}", smallFont))
        }
        if (!pedido.sedeOrigen.telefono.isNullOrBlank()) {
            document.add(Paragraph("Tel: ${pedido.sedeOrigen.telefono}", smallFont))
        }
        document.add(Paragraph("--------------------------------", smallFont))

        document.add(Paragraph("Pedido: ${pedido.codigo}", bodyFont))
        document.add(Paragraph("Fecha: ${pedido.horaCreacion.format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"))}", bodyFont))
        document.add(Paragraph("Mesa: ${pedido.mesa?.numero ?: "-"}", bodyFont))
        document.add(Paragraph("Mozo: ${pedido.mozo.nombres} ${pedido.mozo.apellidos}", bodyFont))
        document.add(Paragraph("--------------------------------", smallFont))

        val itemsTable = PdfPTable(floatArrayOf(0.72f, 0.28f)).apply {
            widthPercentage = 100f
            setSpacingBefore(2f)
            setSpacingAfter(4f)
        }

        items.forEach { item ->
            val precio = item.productoPrecio.setScale(2, RoundingMode.HALF_UP)
            val subtotal = item.subtotal.setScale(2, RoundingMode.HALF_UP)
            val descripcion = "${item.cantidad} x ${item.productoNombre}\nS/ $precio c/u"

            val leftCell = PdfPCell(Phrase(descripcion, bodyFont)).apply {
                border = Rectangle.NO_BORDER
                horizontalAlignment = Element.ALIGN_LEFT
                verticalAlignment = Element.ALIGN_TOP
                paddingTop = 1f
                paddingBottom = if (item.notas.isNullOrBlank()) 3f else 1f
                paddingLeft = 0f
                paddingRight = 4f
            }
            itemsTable.addCell(leftCell)

            val rightCell = PdfPCell(Phrase("S/ $subtotal", bodyFont)).apply {
                border = Rectangle.NO_BORDER
                horizontalAlignment = Element.ALIGN_RIGHT
                verticalAlignment = Element.ALIGN_TOP
                paddingTop = 1f
                paddingBottom = if (item.notas.isNullOrBlank()) 3f else 1f
                paddingLeft = 0f
                paddingRight = 0f
            }
            itemsTable.addCell(rightCell)

            if (!item.notas.isNullOrBlank()) {
                val noteCell = PdfPCell(Phrase("Nota: ${item.notas}", smallFont)).apply {
                    border = Rectangle.NO_BORDER
                    setColspan(2)
                    horizontalAlignment = Element.ALIGN_LEFT
                    paddingTop = 0f
                    paddingBottom = 3f
                    paddingLeft = 0f
                    paddingRight = 0f
                }
                itemsTable.addCell(noteCell)
            }
        }

        document.add(itemsTable)
        document.add(Paragraph("--------------------------------", smallFont))

        val subtotal = pedido.subtotal.setScale(2, RoundingMode.HALF_UP)
        val total = pedido.total.setScale(2, RoundingMode.HALF_UP)

        val subtotalTable = PdfPTable(floatArrayOf(0.6f, 0.4f)).apply { widthPercentage = 100f }
        subtotalTable.addCell(PdfPCell(Phrase("Subtotal", bodyFont)).apply {
            border = Rectangle.NO_BORDER
            horizontalAlignment = Element.ALIGN_LEFT
            paddingTop = 0f
            paddingBottom = 0f
            paddingLeft = 0f
            paddingRight = 0f
        })
        subtotalTable.addCell(PdfPCell(Phrase("S/ $subtotal", bodyFont)).apply {
            border = Rectangle.NO_BORDER
            horizontalAlignment = Element.ALIGN_RIGHT
            paddingTop = 0f
            paddingBottom = 0f
            paddingLeft = 0f
            paddingRight = 0f
        })
        document.add(subtotalTable)

        val totalTable = PdfPTable(floatArrayOf(0.6f, 0.4f)).apply {
            widthPercentage = 100f
            setSpacingBefore(2f)
        }
        totalTable.addCell(PdfPCell(Phrase("TOTAL", totalFont)).apply {
            border = Rectangle.NO_BORDER
            horizontalAlignment = Element.ALIGN_LEFT
            paddingTop = 0f
            paddingBottom = 0f
            paddingLeft = 0f
            paddingRight = 0f
        })
        totalTable.addCell(PdfPCell(Phrase("S/ $total", totalFont)).apply {
            border = Rectangle.NO_BORDER
            horizontalAlignment = Element.ALIGN_RIGHT
            paddingTop = 0f
            paddingBottom = 0f
            paddingLeft = 0f
            paddingRight = 0f
        })
        document.add(totalTable)

        document.add(Paragraph("--------------------------------", smallFont))

        val footer = Paragraph("Documento referencial - no fiscal\nGracias por su preferencia", smallFont).apply {
            alignment = Element.ALIGN_CENTER
            spacingBefore = 4f
        }
        document.add(footer)

        document.close()
        return output.toByteArray()
    }

    @Transactional(readOnly = true)
    fun generarTicketVentaPdf(pedidoId: UUID): ByteArray {
        val pedido = pedidoRepository.findById(pedidoId)
            .orElseThrow { ResourceNotFoundException("Pedido", pedidoId.toString()) }
        val items = pedidoDetalleRepository.findAllByPedidoId(pedidoId).filter { !it.anulado }
        val pagos = pagoRepository.findAllByPedidoId(pedidoId)
            .filter { it.estado.name == "COMPLETADO" }

        webSocketService.notificarTicketVentaImpresion(pedido, items, pagos)

        val output = ByteArrayOutputStream()
        val ticketSize = Rectangle(TICKET_WIDTH_80MM, TICKET_HEIGHT)
        val document = Document(ticketSize, 10f, 10f, 10f, 10f)
        PdfWriter.getInstance(document, output)
        document.open()

        val titleFont = Font(Font.HELVETICA, 11f, Font.BOLD)
        val subtitleFont = Font(Font.HELVETICA, 8.5f, Font.BOLD)
        val bodyFont = Font(Font.HELVETICA, 8f, Font.NORMAL)
        val smallFont = Font(Font.HELVETICA, 7f, Font.NORMAL)
        val totalFont = Font(Font.HELVETICA, 10f, Font.BOLD)

        document.add(Paragraph("LA POSADA", titleFont).apply {
            alignment = Element.ALIGN_CENTER
            spacingAfter = 2f
        })
        document.add(Paragraph("TICKET DE VENTA", subtitleFont).apply {
            alignment = Element.ALIGN_CENTER
            spacingAfter = 6f
        })

        val sedeTipo = formatSedeTipo(pedido.sedeOrigen.tipo.name)
        document.add(Paragraph("Sede: ${pedido.sedeOrigen.nombre} ($sedeTipo)", bodyFont))
        if (!pedido.sedeOrigen.direccion.isNullOrBlank()) {
            document.add(Paragraph("Dir: ${pedido.sedeOrigen.direccion}", smallFont))
        }
        if (!pedido.sedeOrigen.telefono.isNullOrBlank()) {
            document.add(Paragraph("Tel: ${pedido.sedeOrigen.telefono}", smallFont))
        }
        document.add(Paragraph("--------------------------------", smallFont))

        document.add(Paragraph("Pedido: ${pedido.codigo}", bodyFont))
        document.add(Paragraph("Fecha: ${pedido.horaCreacion.format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"))}", bodyFont))
        document.add(Paragraph("Mesa: ${pedido.mesa?.numero ?: "-"}", bodyFont))
        document.add(Paragraph("Mozo: ${pedido.mozo.nombres} ${pedido.mozo.apellidos}", bodyFont))
        document.add(Paragraph("--------------------------------", smallFont))

        val itemsTable = PdfPTable(floatArrayOf(0.72f, 0.28f)).apply {
            widthPercentage = 100f
            setSpacingBefore(2f)
            setSpacingAfter(4f)
        }

        items.forEach { item ->
            val precio = item.productoPrecio.setScale(2, RoundingMode.HALF_UP)
            val subtotal = item.subtotal.setScale(2, RoundingMode.HALF_UP)

            itemsTable.addCell(PdfPCell(Phrase("${item.cantidad} x ${item.productoNombre}\nS/ $precio c/u", bodyFont)).apply {
                border = Rectangle.NO_BORDER
                horizontalAlignment = Element.ALIGN_LEFT
                verticalAlignment = Element.ALIGN_TOP
                paddingTop = 1f
                paddingBottom = if (item.notas.isNullOrBlank()) 3f else 1f
                paddingLeft = 0f
                paddingRight = 4f
            })
            itemsTable.addCell(PdfPCell(Phrase("S/ $subtotal", bodyFont)).apply {
                border = Rectangle.NO_BORDER
                horizontalAlignment = Element.ALIGN_RIGHT
                verticalAlignment = Element.ALIGN_TOP
                paddingTop = 1f
                paddingBottom = if (item.notas.isNullOrBlank()) 3f else 1f
                paddingLeft = 0f
                paddingRight = 0f
            })

            if (!item.notas.isNullOrBlank()) {
                itemsTable.addCell(PdfPCell(Phrase("Nota: ${item.notas}", smallFont)).apply {
                    border = Rectangle.NO_BORDER
                    setColspan(2)
                    horizontalAlignment = Element.ALIGN_LEFT
                    paddingTop = 0f
                    paddingBottom = 3f
                    paddingLeft = 0f
                    paddingRight = 0f
                })
            }
        }

        document.add(itemsTable)
        document.add(Paragraph("--------------------------------", smallFont))

        val subtotal = pedido.subtotal.setScale(2, RoundingMode.HALF_UP)
        val total = pedido.total.setScale(2, RoundingMode.HALF_UP)
        val propina = pagos.sumOf { it.propina }.setScale(2, RoundingMode.HALF_UP)
        val totalPagado = pagos.sumOf { it.monto.add(it.propina) }.setScale(2, RoundingMode.HALF_UP)
        val vuelto = pagos.sumOf { it.vuelto ?: java.math.BigDecimal.ZERO }.setScale(2, RoundingMode.HALF_UP)

        val subtotalTable = PdfPTable(floatArrayOf(0.6f, 0.4f)).apply { widthPercentage = 100f }
        subtotalTable.addCell(PdfPCell(Phrase("Subtotal", bodyFont)).apply {
            border = Rectangle.NO_BORDER
            horizontalAlignment = Element.ALIGN_LEFT
            paddingTop = 0f
            paddingBottom = 0f
            paddingLeft = 0f
            paddingRight = 0f
        })
        subtotalTable.addCell(PdfPCell(Phrase("S/ $subtotal", bodyFont)).apply {
            border = Rectangle.NO_BORDER
            horizontalAlignment = Element.ALIGN_RIGHT
            paddingTop = 0f
            paddingBottom = 0f
            paddingLeft = 0f
            paddingRight = 0f
        })
        document.add(subtotalTable)

        if (propina > java.math.BigDecimal.ZERO) {
            val propinaTable = PdfPTable(floatArrayOf(0.6f, 0.4f)).apply { widthPercentage = 100f }
            propinaTable.addCell(PdfPCell(Phrase("Propina", bodyFont)).apply {
                border = Rectangle.NO_BORDER
                horizontalAlignment = Element.ALIGN_LEFT
                paddingTop = 0f
                paddingBottom = 0f
                paddingLeft = 0f
                paddingRight = 0f
            })
            propinaTable.addCell(PdfPCell(Phrase("S/ $propina", bodyFont)).apply {
                border = Rectangle.NO_BORDER
                horizontalAlignment = Element.ALIGN_RIGHT
                paddingTop = 0f
                paddingBottom = 0f
                paddingLeft = 0f
                paddingRight = 0f
            })
            document.add(propinaTable)
        }

        val totalTable = PdfPTable(floatArrayOf(0.6f, 0.4f)).apply {
            widthPercentage = 100f
            setSpacingBefore(2f)
        }
        totalTable.addCell(PdfPCell(Phrase("TOTAL", totalFont)).apply {
            border = Rectangle.NO_BORDER
            horizontalAlignment = Element.ALIGN_LEFT
            paddingTop = 0f
            paddingBottom = 0f
            paddingLeft = 0f
            paddingRight = 0f
        })
        totalTable.addCell(PdfPCell(Phrase("S/ $total", totalFont)).apply {
            border = Rectangle.NO_BORDER
            horizontalAlignment = Element.ALIGN_RIGHT
            paddingTop = 0f
            paddingBottom = 0f
            paddingLeft = 0f
            paddingRight = 0f
        })
        document.add(totalTable)

        document.add(Paragraph("--------------------------------", smallFont))
        pagos.forEach { pago ->
            val metodo = formatMetodoPago(pago.metodoPago.name)
            val montoPago = pago.monto.add(pago.propina).setScale(2, RoundingMode.HALF_UP)
            document.add(Paragraph("Pago: $metodo  S/ $montoPago", bodyFont))
        }
        if (totalPagado > java.math.BigDecimal.ZERO) {
            document.add(Paragraph("Total pagado: S/ $totalPagado", bodyFont))
        }
        if (vuelto > java.math.BigDecimal.ZERO) {
            document.add(Paragraph("Vuelto: S/ $vuelto", bodyFont))
        }

        document.add(Paragraph("--------------------------------", smallFont))
        document.add(Paragraph("Gracias por su preferencia", smallFont).apply {
            alignment = Element.ALIGN_CENTER
            spacingBefore = 4f
        })

        document.close()
        return output.toByteArray()
    }

    @Transactional(readOnly = true)
    fun generarTicketOperacionPdf(operacionPagoId: UUID): ByteArray {
        val pagosOperacion = pagoRepository.findAllByOperacionPagoId(operacionPagoId)
            .filter { it.estado == com.example.quantifygourmet.entity.Pago.EstadoPago.COMPLETADO }
        if (pagosOperacion.isEmpty()) {
            throw ResourceNotFoundException("Operacion de pago", operacionPagoId.toString())
        }

        val pedido = pagosOperacion.first().pedido
        val itemsOperacion = pagoDetalleItemRepository.findAllByOperacionPagoId(operacionPagoId)

        webSocketService.notificarTicketOperacionImpresion(
            pedido = pedido,
            operacionPagoId = operacionPagoId,
            itemsOperacion = itemsOperacion,
            pagosOperacion = pagosOperacion
        )

        val output = ByteArrayOutputStream()
        val ticketSize = Rectangle(TICKET_WIDTH_80MM, TICKET_HEIGHT)
        val document = Document(ticketSize, 10f, 10f, 10f, 10f)
        PdfWriter.getInstance(document, output)
        document.open()

        val titleFont = Font(Font.HELVETICA, 11f, Font.BOLD)
        val subtitleFont = Font(Font.HELVETICA, 8.5f, Font.BOLD)
        val bodyFont = Font(Font.HELVETICA, 8f, Font.NORMAL)
        val smallFont = Font(Font.HELVETICA, 7f, Font.NORMAL)
        val totalFont = Font(Font.HELVETICA, 10f, Font.BOLD)

        val fechaOperacion = pagosOperacion.minByOrNull { it.fechaPago }?.fechaPago
            ?: throw ResourceNotFoundException("Operacion de pago", operacionPagoId.toString())
        val totalOperacion = pagosOperacion.sumOf { it.monto }.setScale(2, RoundingMode.HALF_UP)
        val propina = pagosOperacion.sumOf { it.propina }.setScale(2, RoundingMode.HALF_UP)
        val vuelto = pagosOperacion.sumOf { it.vuelto ?: java.math.BigDecimal.ZERO }.setScale(2, RoundingMode.HALF_UP)

        document.add(Paragraph("LA POSADA", titleFont).apply {
            alignment = Element.ALIGN_CENTER
            spacingAfter = 2f
        })
        document.add(Paragraph("COMPROBANTE DE PAGO", subtitleFont).apply {
            alignment = Element.ALIGN_CENTER
            spacingAfter = 6f
        })

        document.add(Paragraph("Pedido: ${pedido.codigo}", bodyFont))
        document.add(Paragraph("Operacion: ${operacionPagoId.toString().take(8)}", bodyFont))
        document.add(Paragraph("Fecha: ${fechaOperacion.format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"))}", bodyFont))
        document.add(Paragraph("Mesa: ${pedido.mesa?.numero ?: "-"}", bodyFont))
        document.add(Paragraph("Mozo: ${pedido.mozo.nombres} ${pedido.mozo.apellidos}", bodyFont))
        document.add(Paragraph("--------------------------------", smallFont))

        document.add(Paragraph("Metodos de pago:", subtitleFont))
        pagosOperacion.forEach { pago ->
            val metodo = formatMetodoPago(pago.metodoPago.name)
            val monto = pago.monto.setScale(2, RoundingMode.HALF_UP)
            val referencia = pago.referencia?.takeIf { it.isNotBlank() }?.let { " (Ref: $it)" } ?: ""
            document.add(Paragraph("- $metodo: S/ $monto$referencia", bodyFont))
        }

        document.add(Paragraph("--------------------------------", smallFont))
        document.add(Paragraph("Items cobrados:", subtitleFont))

        val itemsTable = PdfPTable(floatArrayOf(0.12f, 0.56f, 0.32f)).apply {
            widthPercentage = 100f
            setSpacingBefore(2f)
            setSpacingAfter(4f)
        }

        itemsOperacion.forEach { item ->
            val subtotal = item.monto.setScale(2, RoundingMode.HALF_UP)
            itemsTable.addCell(PdfPCell(Phrase("${item.cantidad}x", bodyFont)).apply {
                border = Rectangle.NO_BORDER
                horizontalAlignment = Element.ALIGN_LEFT
                paddingTop = 0f
                paddingBottom = 0f
                paddingLeft = 0f
                paddingRight = 0f
            })
            itemsTable.addCell(PdfPCell(Phrase(item.pedidoDetalle.productoNombre, bodyFont)).apply {
                border = Rectangle.NO_BORDER
                horizontalAlignment = Element.ALIGN_LEFT
                paddingTop = 0f
                paddingBottom = 0f
                paddingLeft = 0f
                paddingRight = 0f
            })
            itemsTable.addCell(PdfPCell(Phrase("S/ $subtotal", bodyFont)).apply {
                border = Rectangle.NO_BORDER
                horizontalAlignment = Element.ALIGN_RIGHT
                paddingTop = 0f
                paddingBottom = 0f
                paddingLeft = 0f
                paddingRight = 0f
            })
        }

        document.add(itemsTable)
        document.add(Paragraph("--------------------------------", smallFont))

        val totalConPropina = totalOperacion.add(propina).setScale(2, RoundingMode.HALF_UP)
        document.add(Paragraph("Total operacion: S/ $totalOperacion", bodyFont))
        if (propina > java.math.BigDecimal.ZERO) {
            document.add(Paragraph("Propina: S/ $propina", bodyFont))
        }
        document.add(Paragraph("TOTAL COBRADO: S/ $totalConPropina", totalFont))
        if (vuelto > java.math.BigDecimal.ZERO) {
            document.add(Paragraph("Vuelto: S/ $vuelto", bodyFont))
        }

        document.add(Paragraph("--------------------------------", smallFont))
        document.add(Paragraph("Gracias por su preferencia", smallFont).apply {
            alignment = Element.ALIGN_CENTER
            spacingBefore = 4f
        })

        document.close()
        return output.toByteArray()
    }

    private fun formatSedeTipo(rawTipo: String): String {
        return rawTipo
            .lowercase()
            .replace('_', ' ')
            .split(' ')
            .joinToString(" ") { palabra ->
                palabra.replaceFirstChar { if (it.isLowerCase()) it.titlecase() else it.toString() }
            }
    }

    private fun formatMetodoPago(rawMetodo: String): String {
        return rawMetodo
            .lowercase()
            .replace('_', ' ')
            .split(' ')
            .joinToString(" ") { palabra ->
                palabra.replaceFirstChar { if (it.isLowerCase()) it.titlecase() else it.toString() }
            }
    }
}
