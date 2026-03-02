package com.example.quantifygourmet.dto.request

import com.example.quantifygourmet.entity.MovimientoCaja
import com.example.quantifygourmet.entity.Pago
import com.example.quantifygourmet.validation.EnumValue
import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.DecimalMin
import jakarta.validation.Valid
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotEmpty
import jakarta.validation.constraints.NotNull
import java.math.BigDecimal
import java.util.UUID

@Schema(description = "Request para abrir caja")
data class AbrirCajaRequest(
    @field:NotNull(message = "El monto de apertura es obligatorio")
    @field:Min(value = 0, message = "El monto no puede ser negativo")
    @field:Schema(description = "Monto inicial en caja", example = "200.00")
    val montoApertura: BigDecimal,

    @field:Schema(description = "Modo de caja (LIBRE: cualquiera puede cobrar, RESERVADO: solo el dueño + admins)", 
        example = "LIBRE", defaultValue = "LIBRE")
    val modo: String? = "LIBRE"
)

@Schema(description = "Request para cerrar caja")
data class CerrarCajaRequest(
    @field:NotNull(message = "El monto de cierre es obligatorio")
    @field:Min(value = 0, message = "El monto no puede ser negativo")
    @field:Schema(description = "Monto final contado", example = "1500.00")
    val montoCierre: BigDecimal,

    @field:Schema(description = "Detalle del arqueo")
    val arqueoEfectivo: Map<String, Any>? = null, // {"billetes_200": 5, "billetes_100": 10, ...}

    @field:Schema(description = "Notas del arqueo")
    val arqueoNotas: String? = null
)

@Schema(description = "Detalle de un método de pago individual (para pagos mixtos)")
data class MetodoPagoDetalleRequest(
    @field:NotBlank(message = "El método de pago es obligatorio")
    @field:Schema(description = "Método de pago", example = "EFECTIVO", 
        allowableValues = ["EFECTIVO", "YAPE", "PLIN", "PAGO_CONTRA_ENTREGA"])
    @field:EnumValue(enumClass = Pago.MetodoPago::class, message = "Método de pago inválido")
    val metodoPago: String,

    @field:NotNull(message = "El monto es obligatorio")
    @field:Min(value = 0, message = "El monto no puede ser negativo")
    @field:Schema(description = "Monto pagado con este método", example = "50.00")
    val monto: BigDecimal,

    @field:Schema(description = "Referencia del pago (últimos 4 dígitos tarjeta, código YAPE, etc.)")
    val referencia: String? = null,

    @field:Schema(description = "Monto recibido (solo para EFECTIVO, para calcular vuelto)", example = "50.00")
    val montoRecibido: BigDecimal? = null
)

@Schema(description = "Request para registrar un pago (soporta pagos mixtos)")
data class RegistrarPagoRequest(
    @field:NotNull(message = "El ID del pedido es obligatorio")
    @field:Schema(description = "ID del pedido a pagar")
    val pedidoId: java.util.UUID,

    @field:Schema(description = "Propina total", example = "5.00")
    val propina: BigDecimal = BigDecimal.ZERO,

    @field:Schema(description = "Método de pago único (para pagos simples). " +
        "Si se usa 'metodosPago', este campo se ignora.", 
        example = "EFECTIVO")
    val metodoPago: String? = null,

    @field:Schema(description = "Monto recibido (solo para pagos simples en efectivo)", example = "50.00")
    val montoRecibido: BigDecimal? = null,

    @field:Schema(description = "Referencia (solo para pagos simples)")
    val referencia: String? = null,

    @field:Schema(description = "Lista de métodos de pago (para pagos mixtos). " +
        "Ejemplo: [{\"metodoPago\": \"EFECTIVO\", \"monto\": 50}, {\"metodoPago\": \"YAPE\", \"monto\": 50}]")
    @field:Valid
    val metodosPago: List<MetodoPagoDetalleRequest>? = null
)

@Schema(description = "Request para registrar pago de pedido desde PedidoController")
data class RegistrarPagoPedidoRequest(
    @field:Schema(description = "Propina total", example = "5.00")
    val propina: BigDecimal = BigDecimal.ZERO,

    @field:Schema(description = "Método de pago único (para pagos simples). " +
        "Si se usa 'metodosPago', este campo se ignora.",
        example = "EFECTIVO")
    val metodoPago: String? = null,

    @field:Schema(description = "Monto recibido (solo para pagos simples en efectivo)", example = "50.00")
    val montoRecibido: BigDecimal? = null,

    @field:Schema(description = "Referencia (solo para pagos simples)")
    val referencia: String? = null,

    @field:Schema(description = "Lista de métodos de pago (para pagos mixtos). " +
        "Ejemplo: [{\"metodoPago\": \"EFECTIVO\", \"monto\": 50}, {\"metodoPago\": \"YAPE\", \"monto\": 50}]")
    @field:Valid
    val metodosPago: List<MetodoPagoDetalleRequest>? = null
)

@Schema(description = "Item del pedido a cobrar parcialmente")
data class CobroParcialItemRequest(
    @field:NotNull(message = "El ID del item es obligatorio")
    @field:Schema(description = "ID del detalle de pedido")
    val pedidoDetalleId: UUID,

    @field:Min(value = 1, message = "La cantidad a cobrar debe ser mayor a 0")
    @field:Schema(description = "Cantidad a cobrar de este item", example = "1")
    val cantidad: Int
)

@Schema(description = "Request para registrar pago parcial por items/cantidades")
data class RegistrarPagoParcialPedidoRequest(
    @field:Schema(description = "Propina total", example = "0.00")
    val propina: BigDecimal = BigDecimal.ZERO,

    @field:Schema(description = "Metodo de pago unico (para pagos simples)", example = "EFECTIVO")
    val metodoPago: String? = null,

    @field:Schema(description = "Monto recibido (solo para EFECTIVO en pago simple)", example = "20.00")
    val montoRecibido: BigDecimal? = null,

    @field:Schema(description = "Referencia (solo para pagos simples)")
    val referencia: String? = null,

    @field:Schema(description = "Lista de metodos para pago mixto")
    @field:Valid
    val metodosPago: List<MetodoPagoDetalleRequest>? = null,

    @field:NotEmpty(message = "Debe indicar al menos un item a cobrar")
    @field:Valid
    @field:Schema(description = "Items/cantidades a cobrar en esta operacion")
    val items: List<CobroParcialItemRequest>
)

@Schema(description = "Request para movimiento de caja (entrada/salida)")
data class MovimientoCajaRequest(
    @field:NotBlank(message = "El tipo de movimiento es obligatorio")
    @field:Schema(description = "Tipo de movimiento", example = "SALIDA")
    @field:EnumValue(enumClass = MovimientoCaja.TipoMovimiento::class, message = "Tipo de movimiento inválido")
    val tipo: String,

    @field:NotBlank(message = "El concepto es obligatorio")
    @field:Schema(description = "Concepto", example = "Retiro proveedor")
    val concepto: String,

    @field:NotNull(message = "El monto es obligatorio")
    @field:DecimalMin(value = "0.01", message = "El monto debe ser mayor a 0")
    @field:Schema(description = "Monto", example = "100.00")
    val monto: BigDecimal,

    @field:NotBlank(message = "La categoría es obligatoria")
    @field:Schema(description = "Categoría", example = "RETIRO_PROVEEDOR")
    @field:EnumValue(enumClass = MovimientoCaja.CategoriaMovimiento::class, message = "Categoría inválida")
    val categoria: String,

    @field:Schema(description = "Notas adicionales")
    val notas: String? = null
)
