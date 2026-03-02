package com.example.quantifygourmet.config

import org.springframework.context.annotation.Configuration
import org.springframework.messaging.simp.config.MessageBrokerRegistry
import org.springframework.messaging.simp.config.ChannelRegistration
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker
import org.springframework.web.socket.config.annotation.StompEndpointRegistry
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer

/**
 * Configuración de WebSocket con STOMP para comunicación en tiempo real
 */
@Configuration
@EnableWebSocketMessageBroker
class WebSocketConfig(
    private val printerApiKeyHandshakeInterceptor: PrinterApiKeyHandshakeInterceptor,
    private val printerSubscriptionInterceptor: PrinterSubscriptionInterceptor
) : WebSocketMessageBrokerConfigurer {

    override fun configureMessageBroker(config: MessageBrokerRegistry) {
        // Habilitar un broker simple en memoria para mensajes
        config.enableSimpleBroker("/topic", "/queue")
        
        // Prefijo para mensajes destinados a métodos @MessageMapping
        config.setApplicationDestinationPrefixes("/app")
        
        // Prefijo para mensajes destinados a usuarios específicos
        config.setUserDestinationPrefix("/user")
    }

    override fun registerStompEndpoints(registry: StompEndpointRegistry) {
        registry.addEndpoint("/ws")
            .setAllowedOriginPatterns("*") // En producción, restringir orígenes
            .withSockJS() // Fallback para navegadores que no soportan WebSocket nativo

        registry.addEndpoint("/ws-printer")
            .addInterceptors(printerApiKeyHandshakeInterceptor)
            .setAllowedOriginPatterns("*")
            .withSockJS()
    }

    override fun configureClientInboundChannel(registration: ChannelRegistration) {
        registration.interceptors(printerSubscriptionInterceptor)
    }
}
