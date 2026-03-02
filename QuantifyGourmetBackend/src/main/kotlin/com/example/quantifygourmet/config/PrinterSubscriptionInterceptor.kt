package com.example.quantifygourmet.config

import org.springframework.messaging.Message
import org.springframework.messaging.MessageChannel
import org.springframework.messaging.simp.stomp.StompCommand
import org.springframework.messaging.simp.stomp.StompHeaderAccessor
import org.springframework.messaging.support.ChannelInterceptor
import org.springframework.stereotype.Component

@Component
class PrinterSubscriptionInterceptor : ChannelInterceptor {

    override fun preSend(message: Message<*>, channel: MessageChannel): Message<*>? {
        val accessor = StompHeaderAccessor.wrap(message)
        val sessionAttributes = accessor.sessionAttributes ?: return message
        @Suppress("UNCHECKED_CAST")
        val printerSedeIds = sessionAttributes[PrinterApiKeyHandshakeInterceptor.PRINTER_SEDE_IDS_ATTR] as? Set<String>
            ?: return message

        when (accessor.command) {
            StompCommand.SUBSCRIBE -> {
                val destination = accessor.destination.orEmpty()
                val allowedDestinations = printerSedeIds.flatMap {
                    listOf(
                        "/topic/impresion/cocina/$it/comandas",
                        "/topic/impresion/caja/$it/precuentas",
                        "/topic/impresion/caja/$it/tickets-venta"
                    )
                }
                if (destination !in allowedDestinations) {
                    throw IllegalArgumentException("Destino no permitido para impresora")
                }
            }

            StompCommand.SEND -> {
                val destination = accessor.destination.orEmpty()
                if (destination != "/app/printer/ack") {
                    throw IllegalArgumentException("Las impresoras solo pueden enviar ACK de impresión")
                }
            }

            else -> {
            }
        }

        return message
    }
}
