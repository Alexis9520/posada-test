package com.example.quantifygourmet.service

import com.example.quantifygourmet.dto.response.PrinterAgentBootstrapResponse
import com.example.quantifygourmet.dto.response.PrinterAgentSedeResponse
import com.example.quantifygourmet.exception.AuthenticationException
import com.example.quantifygourmet.repository.SedeRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
class PrinterAgentBootstrapService(
    private val printerApiKeyService: PrinterApiKeyService,
    private val sedeRepository: SedeRepository
) {

    @Transactional(readOnly = true)
    fun getSedesPermitidas(apiKey: String?): PrinterAgentBootstrapResponse {
        if (!printerApiKeyService.validateApiKey(apiKey)) {
            throw AuthenticationException("API key de impresora inválida")
        }

        val configuredIds = printerApiKeyService.configuredSedeIds()
            .mapNotNull { raw -> runCatching { UUID.fromString(raw) }.getOrNull() }

        val sedesMap = sedeRepository.findAllById(configuredIds).associateBy { it.id }
        val ordered = configuredIds.mapNotNull { id ->
            val sede = sedesMap[id] ?: return@mapNotNull null
            PrinterAgentSedeResponse(
                id = sede.id,
                nombre = sede.nombre,
                tipo = sede.tipo.name,
                activo = sede.activo
            )
        }

        return PrinterAgentBootstrapResponse(sedes = ordered)
    }
}
