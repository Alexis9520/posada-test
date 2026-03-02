package com.example.quantifygourmet.dto.response

import java.time.LocalDate
import java.time.LocalTime
import java.util.UUID

data class MenuResponse(
    val id: UUID,
    val sedeId: UUID,
    val nombre: String?,
    val fechaInicio: LocalDate,
    val fechaFin: LocalDate?,
    val horaInicio: LocalTime,
    val horaFin: LocalTime,
    val tipo: String,
    val estado: String,
    val esDefault: Boolean,
    val items: List<MenuItemResponse> = emptyList()
)

data class MenuItemResponse(
    val id: UUID,
    val productoId: UUID,
    val productoNombre: String,
    val precioBase: java.math.BigDecimal?,
    val precioEspecial: java.math.BigDecimal?,
    val precioFinal: java.math.BigDecimal?, // El que aplica realmente
    val disponible: Boolean,
    val seccion: String?,
    val ordenVisual: Int,
    val imagenUrl: String?
)
