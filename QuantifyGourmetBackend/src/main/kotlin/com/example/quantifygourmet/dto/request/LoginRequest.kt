package com.example.quantifygourmet.dto.request

import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

@Schema(description = "Request de login con DNI")
data class LoginRequest(
    @field:NotBlank(message = "El DNI es obligatorio")
    @field:Size(min = 8, max = 8, message = "El DNI debe tener 8 caracteres")
    @field:Schema(description = "DNI del usuario", example = "12345678")
    val dni: String,

    @field:NotBlank(message = "La contraseña es obligatoria")
    @field:Size(min = 4, message = "La contraseña debe tener al menos 4 caracteres")
    @field:Schema(description = "Contraseña", example = "123456")
    val password: String
)
