package com.example.quantifygourmet.dto.request

import com.example.quantifygourmet.entity.Usuario
import com.example.quantifygourmet.validation.EnumValue
import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.NotBlank

@Schema(description = "Request para actualizar usuario")
data class UpdateUsuarioRequest(
    @field:NotBlank(message = "Los nombres son obligatorios")
    @field:Schema(description = "Nombres", example = "Juan")
    val nombres: String,

    @field:NotBlank(message = "Los apellidos son obligatorios")
    @field:Schema(description = "Apellidos", example = "Pérez")
    val apellidos: String,

    @field:Schema(
        description = "Nueva contraseña. Si no se envía o llega vacía, se mantiene la actual",
        example = "123456",
        nullable = true
    )
    val password: String? = null,

    @field:NotBlank(message = "El rol es obligatorio")
    @field:Schema(description = "Rol", example = "MOZO")
    @field:EnumValue(enumClass = Usuario.RolUsuario::class, message = "Rol inválido")
    val rol: String,

    @field:Schema(description = "ID de la sede asignada")
    val sedeId: java.util.UUID? = null
)
