package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.time.LocalDateTime
import java.util.*

@Schema(description = "Response de mesa")
data class MesaResponse(
    @field:Schema(description = "ID de la mesa")
    val id: UUID,

    @field:Schema(description = "ID de la sede")
    val sedeId: UUID,

    @field:Schema(description = "Nombre de la sede")
    val sedeNombre: String,

    @field:Schema(description = "Número de mesa", example = "M1")
    val numero: String,

    @field:Schema(description = "Capacidad", example = "4")
    val capacidad: Int,

    @field:Schema(description = "Ubicación", example = "Terraza")
    val ubicacion: String?,

    @field:Schema(description = "Estado actual", example = "LIBRE")
    val estado: String,

    @field:Schema(description = "ID del pedido actual (si está ocupada)")
    val pedidoActualId: UUID?,

    @field:Schema(description = "Código del pedido actual")
    val pedidoActualCodigo: String?,

    @field:Schema(description = "QR code para auto-atención")
    val qrCode: String?,

    // Campos de Layout Visual
    @field:Schema(description = "Coordenada X")
    val posX: Double,

    @field:Schema(description = "Coordenada Y")
    val posY: Double,

    @field:Schema(description = "Rotación en grados")
    val rotation: Double,

    @field:Schema(description = "Ancho")
    val width: Double,

    @field:Schema(description = "Alto")
    val height: Double,

    @field:Schema(description = "Forma visual", example = "CUADRADA")
    val forma: String,

    @field:Schema(description = "Fecha de creación")
    val createdAt: LocalDateTime?
)

@Schema(description = "Resumen de mesas por estado")
data class MesasPorEstadoResponse(
    @field:Schema(description = "Total de mesas")
    val total: Int,

    @field:Schema(description = "Mesas libres")
    val libres: Int,

    @field:Schema(description = "Mesas ocupadas")
    val ocupadas: Int,

    @field:Schema(description = "Mesas reservadas")
    val reservadas: Int,

    @field:Schema(description = "Mesas inactivas")
    val inactivas: Int
)
