package com.example.quantifygourmet.service

import com.lowagie.text.Document
import com.lowagie.text.Element
import com.lowagie.text.Font
import com.lowagie.text.PageSize
import com.lowagie.text.Paragraph
import com.lowagie.text.Phrase
import com.lowagie.text.pdf.PdfPCell
import com.lowagie.text.pdf.PdfPTable
import com.lowagie.text.pdf.PdfWriter
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.io.ByteArrayOutputStream
import java.math.RoundingMode
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.UUID

@Service
class WaiterKardexPdfService(
    private val waiterKardexService: WaiterKardexService
) {

    private val colorBrand = java.awt.Color(255, 161, 66)
    private val colorBrandSoft = java.awt.Color(255, 245, 237)
    private val colorBorder = java.awt.Color(255, 224, 194)
    private val colorSuccess = java.awt.Color(16, 185, 129)
    private val colorWarning = java.awt.Color(245, 158, 11)
    private val colorDanger = java.awt.Color(239, 68, 68)

    @Transactional(readOnly = true)
    fun generarKardexMozoPdf(
        mozoId: UUID,
        fechaInicio: LocalDate,
        fechaFin: LocalDate,
        sedeId: UUID?
    ): ByteArray {
        val kardex = waiterKardexService.getKardexByWaiter(mozoId, fechaInicio, fechaFin, sedeId)

        val output = ByteArrayOutputStream()
        val document = Document(PageSize.A4, 28f, 28f, 24f, 24f)
        PdfWriter.getInstance(document, output)
        document.open()

        val titleFont = Font(Font.HELVETICA, 15f, Font.BOLD)
        val subtitleFont = Font(Font.HELVETICA, 10f, Font.NORMAL)
        val sectionFont = Font(Font.HELVETICA, 10f, Font.BOLD)
        val bodyFont = Font(Font.HELVETICA, 8.5f, Font.NORMAL)
        val smallFont = Font(Font.HELVETICA, 7.5f, Font.NORMAL)

        val headerBar = PdfPTable(floatArrayOf(1f)).apply {
            widthPercentage = 100f
            setSpacingAfter(8f)
        }
        headerBar.addCell(PdfPCell(Phrase("LA POSADA - KARDEX MOZOS", Font(Font.HELVETICA, 11f, Font.BOLD, java.awt.Color.WHITE))).apply {
            backgroundColor = colorBrand
            borderColor = colorBrand
            horizontalAlignment = Element.ALIGN_CENTER
            paddingTop = 7f
            paddingBottom = 7f
        })
        document.add(headerBar)

        document.add(Paragraph("LA POSADA", titleFont).apply {
            alignment = Element.ALIGN_CENTER
        })
        document.add(Paragraph("KARDEX DE AUDITORIA - MOZOS", subtitleFont).apply {
            alignment = Element.ALIGN_CENTER
            spacingAfter = 6f
        })

        val rangeLabel = "${fechaInicio.format(DateTimeFormatter.ofPattern("dd/MM/yyyy"))} - ${fechaFin.format(DateTimeFormatter.ofPattern("dd/MM/yyyy"))}"
        document.add(Paragraph("Sede: ${kardex.sedeNombre}", bodyFont))
        document.add(Paragraph("Mozo: ${kardex.mozoNombre} (${kardex.mozoRol})", bodyFont))
        document.add(Paragraph("Periodo: $rangeLabel", bodyFont))
        document.add(Paragraph("Generado: ${DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").format(java.time.LocalDateTime.now())}", smallFont).apply {
            spacingAfter = 8f
        })

        addSectionTitle(document, "Semaforo operativo", sectionFont)
        val semaforoTable = PdfPTable(floatArrayOf(0.33f, 0.33f, 0.34f)).apply {
            widthPercentage = 100f
            setSpacingBefore(3f)
            setSpacingAfter(8f)
        }
        addSemaforoCell(semaforoTable, "Ventas", kardex.alertas.semaforoVentas, "${kardex.alertas.caidaVentasVs7dPorcentaje.setScale(1, RoundingMode.HALF_UP)}% caida")
        addSemaforoCell(semaforoTable, "Ticket", kardex.alertas.semaforoTicket, "${kardex.alertas.caidaTicketVs7dPorcentaje.setScale(1, RoundingMode.HALF_UP)}% caida")
        addSemaforoCell(semaforoTable, "Ritmo", kardex.alertas.semaforoRitmo, "${kardex.alertas.inactividadMinutos} min")
        document.add(semaforoTable)

        if (kardex.alertas.mensajes.isNotEmpty()) {
            val alertTable = PdfPTable(floatArrayOf(1f)).apply {
                widthPercentage = 100f
                setSpacingAfter(8f)
            }
            val mensajes = kardex.alertas.mensajes.joinToString(separator = "\n") { "- $it" }
            alertTable.addCell(PdfPCell(Phrase("Alertas activas\n$mensajes", Font(Font.HELVETICA, 8f, Font.NORMAL))).apply {
                borderColor = colorWarning
                backgroundColor = java.awt.Color(255, 247, 214)
                paddingTop = 6f
                paddingBottom = 6f
                paddingLeft = 6f
            })
            document.add(alertTable)
        }

        addSectionTitle(document, "Resumen ejecutivo", sectionFont)
        val resumenTable = PdfPTable(floatArrayOf(0.25f, 0.25f, 0.25f, 0.25f)).apply {
            widthPercentage = 100f
            setSpacingAfter(8f)
        }
        addHeaderCell(resumenTable, "Ventas")
        addHeaderCell(resumenTable, "Pedidos")
        addHeaderCell(resumenTable, "Ticket Prom.")
        addHeaderCell(resumenTable, "Mesas")
        addBodyCell(resumenTable, "S/ ${kardex.totalVentas.setScale(2, RoundingMode.HALF_UP)}")
        addBodyCell(resumenTable, kardex.cantidadPedidos.toString())
        addBodyCell(resumenTable, "S/ ${kardex.ticketPromedio.setScale(2, RoundingMode.HALF_UP)}")
        addBodyCell(resumenTable, kardex.mesasAtendidas.toString())
        document.add(resumenTable)

        addSectionTitle(document, "Mix de pagos", sectionFont)
        val pagosTable = PdfPTable(floatArrayOf(0.35f, 0.2f, 0.2f, 0.25f)).apply {
            widthPercentage = 100f
            setSpacingBefore(3f)
            setSpacingAfter(8f)
        }
        addHeaderCell(pagosTable, "Metodo")
        addHeaderCell(pagosTable, "Pedidos")
        addHeaderCell(pagosTable, "%")
        addHeaderCell(pagosTable, "Monto")
        kardex.mixPagos.forEach { item ->
            addBodyCell(pagosTable, item.metodo)
            addBodyCell(pagosTable, item.cantidadPedidos.toString())
            addBodyCell(pagosTable, "${item.porcentaje.setScale(2, RoundingMode.HALF_UP)}%")
            addBodyCell(pagosTable, "S/ ${item.total.setScale(2, RoundingMode.HALF_UP)}")
        }
        document.add(pagosTable)

        addSectionTitle(document, "Top productos", sectionFont)
        val productosTable = PdfPTable(floatArrayOf(0.6f, 0.15f, 0.25f)).apply {
            widthPercentage = 100f
            setSpacingBefore(3f)
            setSpacingAfter(8f)
        }
        addHeaderCell(productosTable, "Producto")
        addHeaderCell(productosTable, "Cantidad")
        addHeaderCell(productosTable, "Total")
        kardex.topProductos.forEach { item ->
            addBodyCell(productosTable, item.productoNombre)
            addBodyCell(productosTable, item.cantidad.toString())
            addBodyCell(productosTable, "S/ ${item.total.setScale(2, RoundingMode.HALF_UP)}")
        }
        document.add(productosTable)

        addSectionTitle(document, "Detalle de pedidos", sectionFont)
        val pedidosTable = PdfPTable(floatArrayOf(0.15f, 0.2f, 0.2f, 0.2f, 0.25f)).apply {
            widthPercentage = 100f
            setSpacingBefore(3f)
        }
        addHeaderCell(pedidosTable, "Hora")
        addHeaderCell(pedidosTable, "Codigo")
        addHeaderCell(pedidosTable, "Tipo")
        addHeaderCell(pedidosTable, "Pago")
        addHeaderCell(pedidosTable, "Total")
        kardex.pedidos.forEach { pedido ->
            addBodyCell(pedidosTable, pedido.horaCreacion.format(DateTimeFormatter.ofPattern("HH:mm")))
            addBodyCell(pedidosTable, pedido.codigo)
            addBodyCell(pedidosTable, pedido.tipo)
            addBodyCell(pedidosTable, pedido.metodoPago)
            addBodyCell(pedidosTable, "S/ ${pedido.total.setScale(2, RoundingMode.HALF_UP)}")
        }
        document.add(pedidosTable)

        document.close()
        return output.toByteArray()
    }

    private fun addHeaderCell(table: PdfPTable, text: String) {
        table.addCell(PdfPCell(Phrase(text, Font(Font.HELVETICA, 8f, Font.BOLD))).apply {
            horizontalAlignment = Element.ALIGN_LEFT
            verticalAlignment = Element.ALIGN_MIDDLE
            backgroundColor = colorBrandSoft
            borderColor = colorBorder
            paddingTop = 4f
            paddingBottom = 4f
            paddingLeft = 4f
        })
    }

    private fun addBodyCell(table: PdfPTable, text: String) {
        table.addCell(PdfPCell(Phrase(text, Font(Font.HELVETICA, 8f, Font.NORMAL))).apply {
            horizontalAlignment = Element.ALIGN_LEFT
            verticalAlignment = Element.ALIGN_MIDDLE
            borderColor = colorBorder
            paddingTop = 3f
            paddingBottom = 3f
            paddingLeft = 4f
        })
    }

    private fun addSectionTitle(document: Document, title: String, font: Font) {
        document.add(Paragraph(title, font).apply {
            spacingBefore = 3f
            spacingAfter = 2f
        })
    }

    private fun addSemaforoCell(table: PdfPTable, title: String, estado: String, detalle: String) {
        val color = when (estado) {
            "ROJO" -> colorDanger
            "AMARILLO" -> colorWarning
            else -> colorSuccess
        }

        table.addCell(PdfPCell(Phrase("$title\n$estado\n$detalle", Font(Font.HELVETICA, 8f, Font.BOLD, java.awt.Color.WHITE))).apply {
            backgroundColor = color
            borderColor = color
            horizontalAlignment = Element.ALIGN_CENTER
            verticalAlignment = Element.ALIGN_MIDDLE
            paddingTop = 6f
            paddingBottom = 6f
        })
    }
}
