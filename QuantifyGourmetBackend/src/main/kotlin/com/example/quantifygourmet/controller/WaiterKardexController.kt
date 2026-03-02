package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.response.WaiterKardexResponse
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.service.WaiterKardexService
import com.example.quantifygourmet.service.WaiterKardexPdfService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.format.annotation.DateTimeFormat
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.time.LocalDate
import java.util.UUID

@RestController
@RequestMapping("/api/v1/reportes/mozos/kardex")
@Tag(name = "Reportes - Kardex Mozos", description = "Reportes de rendimiento diario por mozo")
@PreAuthorize("hasRole('ADMIN_SISTEMA') or hasRole('ADMIN_SEDE')")
class WaiterKardexController(
    private val waiterKardexService: WaiterKardexService,
    private val waiterKardexPdfService: WaiterKardexPdfService
) {

    @GetMapping
    @Operation(summary = "Obtener kardex por fecha o rango para todos los mozos")
    fun getByDate(
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fecha: LocalDate?,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaInicio: LocalDate?,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaFin: LocalDate?,
        @RequestParam(required = false) sedeId: UUID?
    ): ResponseEntity<List<WaiterKardexResponse>> {
        val (start, end) = resolveDateRange(fecha, fechaInicio, fechaFin)
        return ResponseEntity.ok(waiterKardexService.getKardexByRange(start, end, sedeId))
    }

    @GetMapping("/{mozoId}")
    @Operation(summary = "Obtener kardex por fecha o rango de un mozo")
    fun getByWaiter(
        @PathVariable mozoId: UUID,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fecha: LocalDate?,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaInicio: LocalDate?,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaFin: LocalDate?,
        @RequestParam(required = false) sedeId: UUID?
    ): ResponseEntity<WaiterKardexResponse> {
        val (start, end) = resolveDateRange(fecha, fechaInicio, fechaFin)
        return ResponseEntity.ok(waiterKardexService.getKardexByWaiter(mozoId, start, end, sedeId))
    }

    @GetMapping("/pdf")
    @Operation(summary = "Exportar kardex por mozo y rango en PDF")
    fun exportPdf(
        @RequestParam mozoId: UUID,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaInicio: LocalDate,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaFin: LocalDate,
        @RequestParam(required = false) sedeId: UUID?
    ): ResponseEntity<ByteArray> {
        val pdfBytes = waiterKardexPdfService.generarKardexMozoPdf(mozoId, fechaInicio, fechaFin, sedeId)
        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .header(
                "Content-Disposition",
                "attachment; filename=kardex-${mozoId}-${fechaInicio}-${fechaFin}.pdf"
            )
            .body(pdfBytes)
    }

    private fun resolveDateRange(
        fecha: LocalDate?,
        fechaInicio: LocalDate?,
        fechaFin: LocalDate?
    ): Pair<LocalDate, LocalDate> {
        if (fecha != null) {
            return Pair(fecha, fecha)
        }

        if (fechaInicio == null || fechaFin == null) {
            throw BusinessException("Debes enviar 'fecha' o 'fechaInicio' y 'fechaFin'")
        }

        return Pair(fechaInicio, fechaFin)
    }
}
