package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.time.LocalDateTime
import java.util.UUID

@Schema(description = "Response de plantilla de menú")
data class MenuPlantillaResponse(
    @field:Schema(description = "ID de la plantilla")
    val id: UUID,

    @field:Schema(description = "Nombre de la plantilla")
    val nombre: String,

    @field:Schema(description = "Descripción")
    val descripcion: String?,

    @field:Schema(description = "ID de la sede")
    val sedeId: UUID,

    @field:Schema(description = "Nombre de la sede")
    val sedeNombre: String,

    @field:Schema(description = "Items de la plantilla")
    val items: List<MenuPlantillaItemResponse> = emptyList(),

    @field:Schema(description = "Fecha de creación")
    val createdAt: LocalDateTime?,

    @field:Schema(description = "Creado por")
    val creadoPorNombre: String?
)

@Schema(description = "Response de item de plantilla")
data class MenuPlantillaItemResponse(
    @field:Schema(description = "ID del item")
    val id: UUID,

    @field:Schema(description = "ID del producto")
    val productoId: UUID,

    @field:Schema(description = "Nombre del producto")
    val productoNombre: String,

    @field:Schema(description = "Categoría del producto")
    val productoCategoria: String?,

    @field:Schema(description = "Precio base del producto")
    val precioBase: java.math.BigDecimal?,

    @field:Schema(description = "Sección")
    val seccion: String?,

    @field:Schema(description = "Orden visual")
    val ordenVisual: Int,

    @field:Schema(description = "URL de imagen")
    val imagenUrl: String?
)

@Schema(description = "Resumen de plantilla (sin items)")
data class MenuPlantillaSummaryResponse(
    @field:Schema(description = "ID de la plantilla")
    val id: UUID,

    @field:Schema(description = "Nombre de la plantilla")
    val nombre: String,

    @field:Schema(description = "Descripción")
    val descripcion: String?,

    @field:Schema(description = "ID de la sede")
    val sedeId: UUID,

    @field:Schema(description = "Nombre de la sede")
    val sedeNombre: String,

    @field:Schema(description = "Cantidad de items")
    val cantidadItems: Int,

    @field:Schema(description = "Fecha de creación")
    val createdAt: LocalDateTime?
)
