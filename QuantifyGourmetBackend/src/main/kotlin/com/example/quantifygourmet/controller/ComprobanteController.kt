package com.example.quantifygourmet.controller

import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.service.PrecuentaPdfService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/api/v1/comprobantes")
@Tag(name = "Comprobantes", description = "Generación de comprobantes PDF")
@SecurityRequirement(name = "bearerAuth")
class ComprobanteController(
    private val precuentaPdfService: PrecuentaPdfService
) {

    @GetMapping("/{tipo}/{id}/pdf")
    @PreAuthorize("hasRole('CAJA') or hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Generar comprobante PDF por tipo")
    fun generarComprobantePdf(
        @PathVariable tipo: String,
        @PathVariable id: UUID
    ): ResponseEntity<ByteArray> {
        val normalizedTipo = tipo.lowercase()
        val pdfBytes = when (normalizedTipo) {
            "pedido" -> precuentaPdfService.generarTicketVentaPdf(id)
            "operacion" -> precuentaPdfService.generarTicketOperacionPdf(id)
            else -> throw BusinessException("Tipo de comprobante invalido. Valores permitidos: pedido, operacion")
        }

        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .header("Content-Disposition", "inline; filename=comprobante-$normalizedTipo-$id.pdf")
            .body(pdfBytes)
    }
}
