package com.example.quantifygourmet.dto.response

import io.swagger.v3.oas.annotations.media.Schema

@Schema(description = "Resumen global de productos")
data class ProductoResumenResponse(
    @field:Schema(description = "Total de productos")
    val total: Long,

    @field:Schema(description = "Total de productos activos")
    val activos: Long,

    @field:Schema(description = "Total de productos inactivos")
    val inactivos: Long,

    @field:Schema(description = "Conteo por categoria")
    val categorias: List<ProductoCategoriaResumenResponse>
)

@Schema(description = "Resumen por categoria de productos")
data class ProductoCategoriaResumenResponse(
    @field:Schema(description = "Categoria de producto", example = "POLLOS")
    val categoria: String,

    @field:Schema(description = "Total en la categoria")
    val total: Long,

    @field:Schema(description = "Total activos en la categoria")
    val activos: Long,

    @field:Schema(description = "Total inactivos en la categoria")
    val inactivos: Long
)
