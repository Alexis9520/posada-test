package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.response.PrinterAgentBootstrapResponse
import com.example.quantifygourmet.service.PrinterAgentBootstrapService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestHeader
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/v1/printer-agent")
@Tag(name = "Printer Agent", description = "Bootstrap para agentes de impresión")
class PrinterAgentController(
    private val printerAgentBootstrapService: PrinterAgentBootstrapService
) {

    @GetMapping("/sedes")
    @Operation(summary = "Obtener sedes permitidas para impresora")
    fun getSedesPermitidas(
        @RequestHeader("X-Printer-Api-Key", required = false) apiKey: String?
    ): ResponseEntity<PrinterAgentBootstrapResponse> {
        return ResponseEntity.ok(printerAgentBootstrapService.getSedesPermitidas(apiKey))
    }
}
