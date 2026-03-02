package com.example.quantifygourmet.dto.request

import com.example.quantifygourmet.entity.Usuario
import com.example.quantifygourmet.validation.EnumValue
import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

@Schema(description = "Request para crear usuario")
data class CreateUsuarioRequest(
    @field:NotBlank(message = "El DNI es obligatorio")
    @field:Size(min = 8, max = 8, message = "El DNI debe tener 8 caracteres")
    @field:Schema(description = "DNI", example = "12345678")
    val dni: String,

    @field:NotBlank(message = "La contraseña es obligatoria")
    @field:Size(min = 4, message = "La contraseña debe tener al menos 4 caracteres")
    @field:Schema(description = "Contraseña", example = "123456")
    val password: String,

    @field:NotBlank(message = "Los nombres son obligatorios")
    @field:Schema(description = "Nombres", example = "Juan")
    val nombres: String,

    @field:NotBlank(message = "Los apellidos son obligatorios")
    @field:Schema(description = "Apellidos", example = "Pérez")
    val apellidos: String,

    @field:NotBlank(message = "El rol es obligatorio")
    @field:Schema(description = "Rol", example = "MOZO")
    @field:EnumValue(enumClass = Usuario.RolUsuario::class, message = "Rol inválido")
    val rol: String,

    @field:Schema(description = "ID de la sede asignada")
    val sedeId: java.util.UUID? = null
)
