package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.math.BigDecimal
import java.time.LocalDate
import java.time.LocalDateTime
import java.util.*

@Schema(description = "Response de producto")
data class ProductoResponse(
    @field:Schema(description = "ID del producto")
    val id: UUID,

    @field:Schema(description = "Nombre", example = "1/2 Pollo a la Brasa")
    val nombre: String,

    @field:Schema(description = "Descripción")
    val descripcion: String?,

    @field:Schema(description = "Código", example = "P001")
    val codigo: String?,

    @field:Schema(description = "ID sede cocina")
    val sedeCocinaId: UUID?,

    @field:Schema(description = "Nombre sede cocina")
    val sedeCocinaNombre: String?,

    @field:Schema(description = "Categoría", example = "COMBOS")
    val categoria: String,

    @field:Schema(description = "Tipo", example = "ELABORADO")
    val tipo: String,

    @field:Schema(description = "Precio actual", example = "45.00")
    val precioVenta: BigDecimal?,

    @field:Schema(description = "URL de imagen")
    val imagenUrl: String?,

    @field:Schema(description = "¿Está activo?")
    val activo: Boolean,

    @field:Schema(description = "¿Puede sugerirse como extra?")
    val esExtraSugerible: Boolean,

    @field:Schema(description = "Fecha de creación")
    val createdAt: LocalDateTime?
)

@Schema(description = "Response de histórico de precio")
data class HistoricoPrecioResponse(
    @field:Schema(description = "ID")
    val id: UUID,

    @field:Schema(description = "Precio", example = "45.00")
    val precio: BigDecimal,

    @field:Schema(description = "Fecha inicio vigencia")
    val fechaInicio: LocalDate,

    @field:Schema(description = "Fecha fin vigencia")
    val fechaFin: LocalDate?,

    @field:Schema(description = "Motivo del cambio")
    val motivoCambio: String?,

    @field:Schema(description = "Usuario que hizo el cambio")
    val usuarioNombre: String?
)
