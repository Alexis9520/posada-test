package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.util.*

@Schema(description = "Response de autenticación")
data class AuthResponse(
    @field:Schema(description = "Token JWT de acceso", example = "eyJhbGciOiJIUzI1NiIs...")
    val token: String,

    @field:Schema(description = "Refresh token para obtener nuevo access token", example = "eyJhbGciOiJIUzI1NiIs...")
    val refreshToken: String,

    @field:Schema(description = "Tipo de token", example = "Bearer")
    val type: String = "Bearer",

    @field:Schema(description = "ID del usuario")
    val userId: UUID,

    @field:Schema(description = "DNI del usuario", example = "12345678")
    val dni: String,

    @field:Schema(description = "Nombres", example = "Juan")
    val nombres: String,

    @field:Schema(description = "Apellidos", example = "Pérez")
    val apellidos: String,

    @field:Schema(description = "Rol del usuario", example = "MOZO")
    val rol: String,

    @field:Schema(description = "ID de la sede principal")
    val sedeId: UUID? = null,

    @field:Schema(description = "Nombre de la sede", example = "Pollería Principal")
    val sedeNombre: String? = null,

    @field:Schema(description = "Duración del token en segundos", example = "86400")
    val expiresIn: Long = 86400
)
