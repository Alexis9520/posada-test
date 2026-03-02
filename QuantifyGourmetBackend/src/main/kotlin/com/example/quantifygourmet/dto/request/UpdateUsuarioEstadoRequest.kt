package com.example.quantifygourmet.dto.request

import com.example.quantifygourmet.entity.Usuario
import com.example.quantifygourmet.validation.EnumValue
import io.swagger.v3.oas.annotations.media.Schema

@Schema(description = "Request para actualizar estado de cuenta del usuario")
data class UpdateUsuarioEstadoRequest(
    @field:Schema(description = "Nuevo estado de la cuenta", example = "SUSPENDIDO")
    @field:EnumValue(enumClass = Usuario.EstadoCuenta::class, message = "Estado de cuenta inválido")
    val estado: String,

    @field:Schema(
        description = "Motivo del cambio de estado. Requerido para SUSPENDIDO e INACTIVO",
        example = "Desvinculación del personal"
    )
    val motivo: String? = null
)
