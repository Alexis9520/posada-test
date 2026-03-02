package com.example.quantifygourmet.dto.request

import com.example.quantifygourmet.entity.Mesa
import com.example.quantifygourmet.validation.EnumValue
import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotEmpty

@Schema(description = "Request para crear mesa")
data class CreateMesaRequest(
    @field:NotBlank(message = "El número de mesa es obligatorio")
    @field:Schema(description = "Número de mesa", example = "M1")
    val numero: String,

    @field:Min(value = 1, message = "La capacidad debe ser al menos 1")
    @field:Schema(description = "Capacidad de personas", example = "4")
    val capacidad: Int = 4,

    @field:Schema(description = "Ubicación", example = "Terraza")
    val ubicacion: String? = null,

    // Campos de Layout Visual
    @field:Schema(description = "Coordenada X", example = "150.0")
    val posX: Double = 0.0,

    @field:Schema(description = "Coordenada Y", example = "200.0")
    val posY: Double = 0.0,

    @field:Schema(description = "Rotación en grados", example = "45.0")
    val rotation: Double = 0.0,

    @field:Schema(description = "Ancho", example = "100.0")
    val width: Double = 100.0,

    @field:Schema(description = "Alto", example = "100.0")
    val height: Double = 100.0,

    @field:EnumValue(enumClass = Mesa.FormaMesa::class, message = "Forma de mesa inválida")
    @field:Schema(description = "Forma de la mesa", example = "CUADRADA")
    val forma: String = "CUADRADA"
)

@Schema(description = "Request para actualizar estado de mesa")
data class UpdateMesaEstadoRequest(
    @field:NotBlank(message = "El estado es obligatorio")
    @field:Schema(description = "Estado de la mesa", example = "LIBRE")
    @field:EnumValue(enumClass = Mesa.EstadoMesa::class, message = "Estado inválido")
    val estado: String
)

@Schema(description = "Request para unir mesas")
data class UnirMesasRequest(
    @field:Schema(description = "IDs de las mesas a unir")
    @field:NotEmpty(message = "Debe enviar al menos una mesa")
    val mesaIds: List<java.util.UUID>
)
