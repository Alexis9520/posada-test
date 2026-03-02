package com.example.quantifygourmet.dto.request

import com.example.quantifygourmet.entity.Sede
import com.example.quantifygourmet.validation.EnumValue
import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.NotBlank

@Schema(description = "Request para crear sede")
data class CreateSedeRequest(
    @field:NotBlank(message = "El nombre es obligatorio")
    @field:Schema(description = "Nombre de la sede", example = "Pollería Principal")
    val nombre: String,

    @field:NotBlank(message = "El tipo de sede es obligatorio")
    @field:Schema(description = "Tipo de sede", example = "POLLERIA")
    @field:EnumValue(enumClass = Sede.TipoSede::class, message = "Tipo de sede inválido")
    val tipo: String,

    @field:Schema(description = "Dirección", example = "Av. Principal 123")
    val direccion: String? = null,

    @field:Schema(description = "Teléfono", example = "01-2345678")
    val telefono: String? = null
)
