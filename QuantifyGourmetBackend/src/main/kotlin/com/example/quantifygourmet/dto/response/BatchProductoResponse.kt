package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema

@Schema(description = "Respuesta batch de creación de productos")
data class BatchProductoResponse(
    @field:Schema(description = "Productos creados exitosamente")
    val creados: List<ProductoResponse>,

    @field:Schema(description = "Errores por producto")
    val errores: List<ProductoError>,

    @field:Schema(description = "Resumen del procesamiento")
    val resumen: ResumenBatch
)

@Schema(description = "Detalle de error por producto")
data class ProductoError(
    @field:Schema(description = "Índice del producto en la lista enviada")
    val index: Int,

    @field:Schema(description = "Nombre del producto")
    val nombreProducto: String,

    @field:Schema(description = "Mensaje de error")
    val error: String
)

@Schema(description = "Resumen de creación batch")
data class ResumenBatch(
    @field:Schema(description = "Total de productos recibidos")
    val totalRecibidos: Int,

    @field:Schema(description = "Total de productos creados")
    val totalCreados: Int,

    @field:Schema(description = "Total de errores")
    val totalErrores: Int,

    @field:Schema(description = "Indica si todos se crearon con éxito")
    val exitoso: Boolean
)
