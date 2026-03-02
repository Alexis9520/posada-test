package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema
import java.time.LocalDateTime

/**
 * DTO base para respuestas de API
 */
@Schema(description = "Respuesta base de la API")
abstract class BaseResponseDto(
    @Schema(description = "ID único del recurso", example = "550e8400-e29b-41d4-a716-446655440000")
    open val id: String,
    
    @Schema(description = "Fecha de creación", example = "2026-01-29T10:30:00")
    open val createdAt: LocalDateTime,
    
    @Schema(description = "Fecha de última actualización", example = "2026-01-29T10:30:00")
    open val updatedAt: LocalDateTime
)

/**
 * DTO para respuestas paginadas
 */
@Schema(description = "Respuesta paginada")
data class PageResponseDto<T>(
    @Schema(description = "Contenido de la página")
    val content: List<T>,
    
    @Schema(description = "Número de página actual (0-based)", example = "0")
    val pageNumber: Int,
    
    @Schema(description = "Tamaño de la página", example = "20")
    val pageSize: Int,
    
    @Schema(description = "Total de elementos", example = "100")
    val totalElements: Long,
    
    @Schema(description = "Total de páginas", example = "5")
    val totalPages: Int,
    
    @Schema(description = "Indica si es la última página", example = "false")
    val last: Boolean
)

/**
 * DTO para respuestas de éxito
 */
@Schema(description = "Respuesta de éxito")
data class SuccessResponseDto(
    @Schema(description = "Indica si la operación fue exitosa", example = "true")
    val success: Boolean = true,
    
    @Schema(description = "Mensaje descriptivo", example = "Operación completada exitosamente")
    val message: String,
    
    @Schema(description = "Datos adicionales (opcional)")
    val data: Any? = null
)
