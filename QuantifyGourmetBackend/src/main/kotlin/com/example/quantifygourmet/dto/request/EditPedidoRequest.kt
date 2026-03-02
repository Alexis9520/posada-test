package com.example.quantifygourmet.dto.request

import io.swagger.v3.oas.annotations.media.Schema

@Schema(description = "Request para editar datos de un pedido")
data class EditPedidoRequest(
    @field:Schema(description = "Nombre del cliente")
    val clienteNombre: String? = null,

    @field:Schema(description = "Telefono del cliente")
    val clienteTelefono: String? = null,

    @field:Schema(description = "Direccion del cliente")
    val clienteDireccion: String? = null,

    @field:Schema(description = "Notas del pedido")
    val notas: String? = null
)
