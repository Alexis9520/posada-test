package com.example.quantifygourmet.dto.request

import com.example.quantifygourmet.entity.Pedido
import com.example.quantifygourmet.entity.PedidoDetalle
import com.example.quantifygourmet.validation.EnumValue
import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotEmpty
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Positive
import jakarta.validation.constraints.Size
import java.math.BigDecimal
import java.util.*

@Schema(description = "Request para crear un pedido")
data class CreatePedidoRequest(
    @field:NotBlank(message = "El tipo de pedido es obligatorio")
    @field:Schema(description = "Tipo de pedido", example = "MESA")
    @field:EnumValue(enumClass = Pedido.TipoPedido::class, message = "Tipo de pedido inválido")
    val tipo: String,

    @field:NotNull(message = "La sede de origen es obligatoria")
    @field:Schema(description = "ID de la sede donde se toma el pedido")
    val sedeOrigenId: UUID,

    @field:Schema(description = "ID de la mesa (null para llevar/delivery)")
    val mesaId: UUID? = null,

    @field:Schema(description = "ID del mozo que atiende (opcional, se toma del usuario autenticado)")
    val mozoId: UUID? = null,

    @field:Schema(description = "Nombre del cliente (para llevar/delivery)")
    val clienteNombre: String? = null,

    @field:Schema(description = "Teléfono del cliente")
    val clienteTelefono: String? = null,

    @field:Schema(description = "Dirección del cliente (para delivery)")
    val clienteDireccion: String? = null,

    @field:Schema(description = "Items del menú (productos existentes)")
    @field:Valid
    val items: List<CreatePedidoItemRequest> = emptyList(),

    @field:Schema(description = "Items improvisados (fuera de menú)")
    @field:Valid
    val itemsImprovisados: List<CreatePedidoItemImprovisadoRequest> = emptyList(),

    @field:Schema(description = "Notas generales del pedido")
    val notas: String? = null
) {
    // Validación: al menos un tipo de item debe estar presente
    fun tieneItems(): Boolean = items.isNotEmpty() || itemsImprovisados.isNotEmpty()
}

@Schema(description = "Item de un pedido (producto del menú)")
data class CreatePedidoItemRequest(
    @field:NotNull(message = "El producto es obligatorio")
    @field:Schema(description = "ID del producto")
    val productoId: UUID,

    @field:NotBlank(message = "El tipo de consumo es obligatorio")
    @field:Schema(description = "Tipo de consumo del item", example = "MESA")
    @field:EnumValue(enumClass = PedidoDetalle.TipoConsumo::class, message = "Tipo de consumo inválido")
    val tipo: String = "MESA",

    @field:Positive(message = "La cantidad debe ser mayor a 0")
    @field:Schema(description = "Cantidad", example = "2")
    val cantidad: Int = 1,

    @field:Schema(description = "Notas especiales (sin mayonesa, etc.)")
    val notas: String? = null,

    @field:Schema(description = "Extras sugeridos asociados al item")
    @field:Valid
    val extras: List<PedidoItemExtraRequest> = emptyList()
)

@Schema(description = "Extra sugerido para un item de pedido")
data class PedidoItemExtraRequest(
    @field:NotNull(message = "El producto del extra es obligatorio")
    @field:Schema(description = "ID del producto extra")
    val productoId: UUID,

    @field:Positive(message = "La cantidad del extra debe ser mayor a 0")
    @field:Schema(description = "Cantidad del extra", example = "1")
    val cantidad: Int = 1
)

@Schema(description = "Item improvisado de un pedido (fuera de menú)")
data class CreatePedidoItemImprovisadoRequest(
    @field:NotBlank(message = "La descripción es obligatoria")
    @field:Size(max = 200, message = "La descripción no puede exceder 200 caracteres")
    @field:Schema(description = "Descripción del plato improvisado", example = "Arroz con pollo especial del chef")
    val descripcion: String,

    @field:NotNull(message = "El precio es obligatorio")
    @field:Positive(message = "El precio debe ser mayor a 0")
    @field:Schema(description = "Precio del plato improvisado", example = "25.00")
    val precio: BigDecimal,

    @field:NotBlank(message = "El tipo de consumo es obligatorio")
    @field:Schema(description = "Tipo de consumo del item", example = "MESA")
    @field:EnumValue(enumClass = PedidoDetalle.TipoConsumo::class, message = "Tipo de consumo inválido")
    val tipo: String = "MESA",

    @field:Positive(message = "La cantidad debe ser mayor a 0")
    @field:Schema(description = "Cantidad", example = "1")
    val cantidad: Int = 1,

    @field:NotNull(message = "La sede de cocina es obligatoria para el item improvisado")
    @field:Schema(description = "ID de la sede de cocina a la que se enviará este item improvisado")
    val sedeCocinaId: UUID,

    @field:Schema(description = "Notas especiales para cocina")
    val notas: String? = null
)
