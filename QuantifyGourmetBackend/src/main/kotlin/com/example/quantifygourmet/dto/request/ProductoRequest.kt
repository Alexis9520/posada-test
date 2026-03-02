package com.example.quantifygourmet.dto.request

import com.example.quantifygourmet.entity.Producto
import com.example.quantifygourmet.validation.EnumValue
import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import java.math.BigDecimal
import java.util.*

@Schema(description = "Request para crear producto")
data class CreateProductoRequest(
    @field:NotBlank(message = "El nombre es obligatorio")
    @field:Schema(description = "Nombre del producto", example = "1/2 Pollo a la Brasa")
    val nombre: String,

    @field:Schema(description = "Descripción del producto")
    val descripcion: String? = null,

    @field:Schema(description = "Código corto", example = "P001")
    val codigo: String? = null,

    @field:Schema(description = "ID de la sede donde se cocina (null = misma sede)")
    val sedeCocinaId: UUID? = null,

    @field:NotBlank(message = "La categoría es obligatoria")
    @field:Schema(description = "Categoría", example = "POLLOS")
    @field:EnumValue(enumClass = Producto.CategoriaProducto::class, message = "Categoría inválida")
    val categoria: String,

    @field:NotBlank(message = "El tipo es obligatorio")
    @field:Schema(description = "Tipo", example = "ELABORADO")
    @field:EnumValue(enumClass = Producto.TipoProducto::class, message = "Tipo inválido")
    val tipo: String,

    @field:Min(value = 0, message = "El precio no puede ser negativo")
    @field:Schema(description = "Precio de venta (opcional)", example = "45.00")
    val precioVenta: BigDecimal? = null,

    @field:Schema(description = "Indica si el producto puede sugerirse como extra", example = "false")
    val esExtraSugerible: Boolean = false,

    @field:Schema(description = "URL de la imagen del producto", example = "https://tusitio.com/imagenes/producto.jpg")
    val imagenUrl: String? = null
)

@Schema(description = "Request para actualizar precio")
data class UpdatePrecioRequest(
    @field:NotNull(message = "El nuevo precio es obligatorio")
    @field:Min(value = 0, message = "El precio no puede ser negativo")
    @field:Schema(description = "Nuevo precio", example = "48.00")
    val nuevoPrecio: BigDecimal,

    @field:Schema(description = "Motivo del cambio", example = "Aumento de costos")
    val motivo: String? = null
)

@Schema(description = "Request para actualizar producto (sin precio)")
data class UpdateProductoRequest(
    @field:NotBlank(message = "El nombre es obligatorio")
    @field:Schema(description = "Nombre del producto", example = "1/2 Pollo a la Brasa")
    val nombre: String,

    @field:Schema(description = "Descripción del producto")
    val descripcion: String? = null,

    @field:Schema(description = "Código corto", example = "P001")
    val codigo: String? = null,

    @field:Schema(description = "ID de la sede donde se cocina (null = misma sede)")
    val sedeCocinaId: UUID? = null,

    @field:NotBlank(message = "La categoría es obligatoria")
    @field:Schema(description = "Categoría", example = "POLLOS")
    @field:EnumValue(enumClass = Producto.CategoriaProducto::class, message = "Categoría inválida")
    val categoria: String,

    @field:NotBlank(message = "El tipo es obligatorio")
    @field:Schema(description = "Tipo", example = "ELABORADO")
    @field:EnumValue(enumClass = Producto.TipoProducto::class, message = "Tipo inválido")
    val tipo: String,

    @field:Schema(description = "Estado activo del producto", example = "true")
    val activo: Boolean? = null,

    @field:Schema(description = "Indica si el producto puede sugerirse como extra", example = "false")
    val esExtraSugerible: Boolean? = null,

    @field:Schema(description = "URL de la imagen del producto", example = "https://tusitio.com/imagenes/producto.jpg")
    val imagenUrl: String? = null
)
