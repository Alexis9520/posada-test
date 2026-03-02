package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.time.LocalDateTime
import java.util.*

@Schema(description = "Response de sede")
data class SedeResponse(
    @field:Schema(description = "ID de la sede")
    val id: UUID,

    @field:Schema(description = "Nombre", example = "Pollería Principal")
    val nombre: String,

    @field:Schema(description = "Tipo", example = "POLLERIA")
    val tipo: String,

    @field:Schema(description = "Dirección")
    val direccion: String?,

    @field:Schema(description = "Teléfono")
    val telefono: String?,

    @field:Schema(description = "¿Está activa?")
    val activo: Boolean,

    @field:Schema(description = "Fecha de creación")
    val createdAt: LocalDateTime?
)
