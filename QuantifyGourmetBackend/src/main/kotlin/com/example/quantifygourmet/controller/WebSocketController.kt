package com.example.quantifygourmet.controller

import com.example.quantifygourmet.config.PrinterApiKeyHandshakeInterceptor
import com.example.quantifygourmet.dto.websocket.*
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.service.PrintJobService
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.messaging.handler.annotation.MessageMapping
import org.springframework.messaging.handler.annotation.SendTo
import org.springframework.messaging.simp.annotation.SendToUser
import org.springframework.messaging.simp.SimpMessageHeaderAccessor
import org.springframework.stereotype.Controller
import java.security.Principal

/**
 * Controller WebSocket para manejar mensajes en tiempo real
 * 
 * Los clientes se conectan a /ws y suscriben a:
 * - /topic/pedidos/nuevos - Nuevos pedidos creados
 * - /topic/cocina/{sedeId}/pedidos - Pedidos para una cocina específica
 * - /topic/impresion/cocina/{sedeId}/comandas - Cola dedicada para PC impresora
 * - /topic/impresion/caja/{sedeId}/precuentas - Precuentas listas para imprimir
 * - /topic/impresion/caja/{sedeId}/tickets-venta - Tickets de venta listos para imprimir
 * - /topic/cocina/pedidos - Todos los pedidos a cocina
 * - /topic/sede/{sedeId}/pedidos - Pedidos de una sede
 * - /topic/sede/{sedeId}/items-listos - Items listos para recoger
 * - /topic/sede/{sedeId}/pedidos-listos - Pedidos completos listos
 *
 * Para impresoras se usa endpoint dedicado /ws-printer con query params:
 * - sedeId o sedeIds: UUID de sede cocina (sedeIds acepta CSV)
 * - apiKey: clave única del agente impresora
 * - /user/queue/notificaciones - Notificaciones personales
 * - /user/queue/pedidos-listos - Pedidos listos del mozo
 */
@Controller
@Tag(name = "WebSocket", description = "Endpoints WebSocket para comunicación en tiempo real")
class WebSocketController(
    private val printJobService: PrintJobService
) {

    /**
     * Endpoint para que cocina confirme recepción de pedido
     */
    @MessageMapping("/cocina/recibir")
    @SendTo("/topic/cocina/pedidos")
    fun recibirEnCocina(mensaje: String): String {
        // La lógica real está en PedidoService
        // Este endpoint es para confirmar conexión
        return "Cocina conectada: $mensaje"
    }

    /**
     * Endpoint para que mozo confirme recepción de notificación
     */
    @MessageMapping("/mozo/recibir")
    @SendToUser("/queue/confirmacion")
    fun recibirMozo(mensaje: String, principal: Principal): String {
        return "Mozo ${principal.name} conectado: $mensaje"
    }

    /**
     * Ping para mantener conexión viva
     */
    @MessageMapping("/ping")
    @SendToUser("/queue/pong")
    fun ping(): String {
        return "pong"
    }

    @MessageMapping("/printer/ack")
    @SendToUser("/queue/printer-ack")
    fun confirmarImpresion(
        request: PrinterAckRequest,
        headerAccessor: SimpMessageHeaderAccessor
    ): PrinterAckResponse {
        val sessionAttributes = headerAccessor.sessionAttributes ?: throw BusinessException("Sesión de impresora inválida")
        @Suppress("UNCHECKED_CAST")
        val sedesPermitidas = sessionAttributes[PrinterApiKeyHandshakeInterceptor.PRINTER_SEDE_IDS_ATTR] as? Set<String>
            ?: throw BusinessException("Sesión sin autorización de sedes")

        printJobService.confirmarImpresion(
            jobId = request.jobId,
            imprimioOk = request.success,
            errorMensaje = request.errorMessage,
            sedesPermitidas = sedesPermitidas
        )

        return PrinterAckResponse(
            jobId = request.jobId,
            success = request.success,
            message = if (request.success) "ACK registrado" else "ACK de error registrado"
        )
    }
}
