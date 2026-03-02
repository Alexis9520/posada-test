package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.time.LocalDateTime
import java.util.*

@Schema(description = "Response de usuario")
data class UsuarioResponse(
    @field:Schema(description = "ID del usuario")
    val id: UUID,

    @field:Schema(description = "DNI", example = "12345678")
    val dni: String,

    @field:Schema(description = "Nombres", example = "Juan")
    val nombres: String,

    @field:Schema(description = "Apellidos", example = "Pérez")
    val apellidos: String,

    @field:Schema(description = "Rol", example = "MOZO")
    val rol: String,

    @field:Schema(description = "ID de la sede")
    val sedeId: UUID?,

    @field:Schema(description = "Nombre de la sede")
    val sedeNombre: String?,

    @field:Schema(description = "¿Está activo?")
    val activo: Boolean,

    @field:Schema(description = "Estado de cuenta", example = "ACTIVO")
    val estadoCuenta: String,

    @field:Schema(description = "Motivo del último cambio de estado")
    val estadoMotivo: String?,

    @field:Schema(description = "Fecha del último cambio de estado")
    val estadoActualizadoAt: LocalDateTime?,

    @field:Schema(description = "Último acceso")
    val ultimoAcceso: LocalDateTime?,

    @field:Schema(description = "Fecha de creación")
    val createdAt: LocalDateTime?
)
