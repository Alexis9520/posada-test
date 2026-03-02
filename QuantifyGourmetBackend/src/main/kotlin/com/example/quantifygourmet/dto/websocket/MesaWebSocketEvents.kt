package com.example.quantifygourmet.dto.websocket

import com.example.quantifygourmet.dto.response.MesaResponse
import java.time.LocalDateTime
import java.util.*

/**
 * Eventos WebSocket para cambios en Mesas
 */

/**
 * Evento cuando cambia el estado de una mesa
 */
data class MesaEstadoCambiadoEvent(
    val mesaId: UUID,
    val sedeId: UUID,
    val sedeNombre: String,
    val numero: String,
    val estadoAnterior: String,
    val estadoNuevo: String,
    val pedidoActualId: UUID?,
    val pedidoActualCodigo: String?,
    val timestamp: LocalDateTime = LocalDateTime.now()
)

/**
 * Evento cuando se actualiza la posición o propiedades de una mesa
 */
data class MesaActualizadaEvent(
    val mesaId: UUID,
    val sedeId: UUID,
    val sedeNombre: String,
    val numero: String,
    val capacidad: Int,
    val posX: Double,
    val posY: Double,
    val width: Double,
    val height: Double,
    val rotation: Double,
    val forma: String,
    val ubicacion: String?,
    val timestamp: LocalDateTime = LocalDateTime.now()
)

/**
 * Evento cuando se crea una nueva mesa
 */
data class MesaCreadaEvent(
    val mesa: MesaResponse,
    val timestamp: LocalDateTime = LocalDateTime.now()
)

/**
 * Evento cuando se elimina una mesa (se marca como INACTIVA)
 */
data class MesaEliminadaEvent(
    val mesaId: UUID,
    val sedeId: UUID,
    val sedeNombre: String,
    val numero: String,
    val timestamp: LocalDateTime = LocalDateTime.now()
)

/**
 * Evento cuando se reactiva una mesa inactiva
 */
data class MesaReactivadaEvent(
    val mesaId: UUID,
    val sedeId: UUID,
    val sedeNombre: String,
    val numero: String,
    val timestamp: LocalDateTime = LocalDateTime.now()
)
