package com.example.quantifygourmet.config

import com.example.quantifygourmet.service.PrinterApiKeyService
import org.springframework.http.HttpStatus
import org.springframework.http.server.ServerHttpRequest
import org.springframework.http.server.ServerHttpResponse
import org.springframework.http.server.ServletServerHttpRequest
import org.springframework.stereotype.Component
import org.springframework.web.socket.WebSocketHandler
import org.springframework.web.socket.server.HandshakeInterceptor

@Component
class PrinterApiKeyHandshakeInterceptor(
    private val printerApiKeyService: PrinterApiKeyService
) : HandshakeInterceptor {

    companion object {
        const val PRINTER_SEDE_IDS_ATTR = "printerSedeIds"
    }

    override fun beforeHandshake(
        request: ServerHttpRequest,
        response: ServerHttpResponse,
        wsHandler: WebSocketHandler,
        attributes: MutableMap<String, Any>
    ): Boolean {
        val servletRequest = (request as? ServletServerHttpRequest)?.servletRequest
        val apiKey = servletRequest?.getParameter("apiKey")
        val requestedSedeIds = extractRequestedSedeIds(servletRequest)

        val isValid = printerApiKeyService.validateKitchenPrinter(apiKey, requestedSedeIds)
        if (!isValid) {
            response.setStatusCode(HttpStatus.UNAUTHORIZED)
            return false
        }

        attributes[PRINTER_SEDE_IDS_ATTR] = requestedSedeIds
        return true
    }

    private fun extractRequestedSedeIds(servletRequest: jakarta.servlet.http.HttpServletRequest?): Set<String> {
        val sedeId = servletRequest?.getParameter("sedeId")
        if (!sedeId.isNullOrBlank()) {
            return setOf(sedeId.trim())
        }

        val sedeIds = servletRequest?.getParameter("sedeIds").orEmpty()
        return sedeIds
            .split(",")
            .map { it.trim() }
            .filter { it.isNotBlank() }
            .toSet()
    }

    override fun afterHandshake(
        request: ServerHttpRequest,
        response: ServerHttpResponse,
        wsHandler: WebSocketHandler,
        exception: Exception?
    ) {
    }
}
