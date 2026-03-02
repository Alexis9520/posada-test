package com.example.quantifygourmet.service

import com.example.quantifygourmet.entity.PedidoDetalle
import com.example.quantifygourmet.entity.PrintJob
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.exception.ResourceNotFoundException
import com.example.quantifygourmet.repository.PedidoDetalleRepository
import com.example.quantifygourmet.repository.PrintJobRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Clock
import java.time.LocalDateTime
import java.util.UUID

@Service
class PrintJobService(
    private val printJobRepository: PrintJobRepository,
    private val pedidoDetalleRepository: PedidoDetalleRepository,
    private val clock: Clock
) {

    @Transactional
    fun crearJobComanda(
        pedidoId: UUID,
        sedeId: UUID,
        lineas: List<String>,
        itemIds: List<UUID>
    ): PrintJob {
        val job = PrintJob(
            pedidoId = pedidoId,
            sedeId = sedeId,
            tipoDocumento = PrintJob.TipoDocumento.COMANDA_COCINA,
            lineasContenido = lineas.joinToString("\n"),
            itemIdsCsv = itemIds.joinToString(",")
        )
        return printJobRepository.save(job)
    }

    @Transactional
    fun crearJobCaja(
        tipoDocumento: PrintJob.TipoDocumento,
        pedidoId: UUID,
        sedeId: UUID,
        lineas: List<String>
    ): PrintJob {
        val job = PrintJob(
            pedidoId = pedidoId,
            sedeId = sedeId,
            tipoDocumento = tipoDocumento,
            lineasContenido = lineas.joinToString("\n")
        )
        return printJobRepository.save(job)
    }

    @Transactional
    fun confirmarImpresion(
        jobId: UUID,
        imprimioOk: Boolean,
        errorMensaje: String?,
        sedesPermitidas: Set<String>
    ) {
        val job = printJobRepository.findById(jobId)
            .orElseThrow { ResourceNotFoundException("PrintJob", jobId.toString()) }

        if (!sedesPermitidas.contains(job.sedeId.toString())) {
            throw BusinessException("La impresora no tiene permiso para confirmar este trabajo")
        }

        job.intentos += 1
        job.confirmadoEn = LocalDateTime.now(clock)

        if (imprimioOk) {
            job.estado = PrintJob.EstadoPrintJob.IMPRESO
            job.errorMensaje = null
            if (job.tipoDocumento == PrintJob.TipoDocumento.COMANDA_COCINA) {
                marcarItemsComandaComoImpresos(job)
            }
        } else {
            job.estado = PrintJob.EstadoPrintJob.ERROR
            job.errorMensaje = errorMensaje?.trim()?.takeIf { it.isNotBlank() } ?: "Error no especificado por agente impresora"
        }

        printJobRepository.save(job)
    }

    private fun marcarItemsComandaComoImpresos(job: PrintJob) {
        val itemIds = job.itemIdsCsv
            ?.split(",")
            ?.mapNotNull { raw ->
                val value = raw.trim()
                if (value.isBlank()) null else runCatching { UUID.fromString(value) }.getOrNull()
            }
            ?.toSet()
            .orEmpty()

        if (itemIds.isEmpty()) {
            return
        }

        val items = pedidoDetalleRepository.findAllById(itemIds)
        val ahora = LocalDateTime.now(clock)
        items.forEach { item: PedidoDetalle ->
            item.impresoCocina = true
            item.horaImpresion = ahora
        }
        pedidoDetalleRepository.saveAll(items)
    }
}
