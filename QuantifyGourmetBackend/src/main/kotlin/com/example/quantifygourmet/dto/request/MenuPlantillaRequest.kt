package com.example.quantifygourmet.dto.request

import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import java.util.UUID

@Schema(description = "Request para crear plantilla de menú")
data class CreateMenuPlantillaRequest(
    @field:NotBlank(message = "El nombre es obligatorio")
    @field:Schema(description = "Nombre de la plantilla", example = "Menú Feriado")
    val nombre: String,

    @field:Schema(description = "Descripción de la plantilla", example = "Menú especial para feriados")
    val descripcion: String? = null,

    @field:NotNull(message = "La sede es obligatoria")
    @field:Schema(description = "ID de la sede de la plantilla")
    val sedeId: UUID
)

@Schema(description = "Request para actualizar plantilla de menú")
data class UpdateMenuPlantillaRequest(
    @field:NotBlank(message = "El nombre es obligatorio")
    @field:Schema(description = "Nombre de la plantilla", example = "Menú Feriado Actualizado")
    val nombre: String,

    @field:Schema(description = "Descripción de la plantilla", example = "Menú especial para feriados")
    val descripcion: String? = null
)

@Schema(description = "Request para agregar item a plantilla")
data class AddMenuPlantillaItemRequest(
    @field:Schema(description = "ID del producto")
    val productoId: java.util.UUID,

    @field:Schema(description = "Sección", example = "Entradas")
    val seccion: String? = null,

    @field:Schema(description = "Orden visual", example = "0")
    val ordenVisual: Int = 0
)

@Schema(description = "Request para actualizar item de plantilla")
data class UpdateMenuPlantillaItemRequest(
    @field:Schema(description = "Sección", example = "Entradas")
    val seccion: String? = null,

    @field:Schema(description = "Orden visual", example = "0")
    val ordenVisual: Int? = null
)

@Schema(description = "Request para crear menú desde plantilla")
data class CreateMenuFromPlantillaRequest(
    @field:Schema(description = "ID de la sede")
    val sedeId: java.util.UUID,

    @field:Schema(description = "ID de la plantilla a usar")
    val plantillaId: java.util.UUID,

    @field:Schema(description = "Fecha de inicio (por defecto hoy)")
    val fechaInicio: java.time.LocalDate? = null,

    @field:Schema(description = "Fecha de fin (por defecto mismo día)")
    val fechaFin: java.time.LocalDate? = null,

    @field:Schema(description = "Hora de inicio", example = "11:00")
    val horaInicio: java.time.LocalTime = java.time.LocalTime.of(11, 0),

    @field:Schema(description = "Hora de fin", example = "23:00")
    val horaFin: java.time.LocalTime = java.time.LocalTime.of(23, 0),

    @field:Schema(description = "Publicar inmediatamente", example = "true")
    val publicarInmediatamente: Boolean = true
)
