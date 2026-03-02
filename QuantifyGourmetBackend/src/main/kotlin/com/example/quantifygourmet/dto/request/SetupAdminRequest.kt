package com.example.quantifygourmet.dto.request

import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

@Schema(description = "Request para crear el primer usuario admin del sistema")
data class SetupAdminRequest(
    @field:NotBlank(message = "El DNI es obligatorio")
    @field:Size(min = 8, max = 8, message = "El DNI debe tener 8 caracteres")
    @field:Schema(description = "DNI", example = "12345678")
    val dni: String,

    @field:NotBlank(message = "La contraseña es obligatoria")
    @field:Size(min = 6, message = "La contraseña debe tener al menos 6 caracteres")
    @field:Schema(description = "Contraseña segura", example = "Admin123!")
    val password: String,

    @field:NotBlank(message = "Los nombres son obligatorios")
    @field:Schema(description = "Nombres", example = "Administrador")
    val nombres: String,

    @field:NotBlank(message = "Los apellidos son obligatorios")
    @field:Schema(description = "Apellidos", example = "Principal")
    val apellidos: String
)
