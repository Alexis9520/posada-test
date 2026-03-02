package com.example.quantifygourmet.entity

import jakarta.persistence.*
import java.math.BigDecimal
import java.util.UUID

@Entity
@Table(name = "pago_detalle_items")
class PagoDetalleItem : BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pago_id")
    var pago: Pago? = null

    @Column(name = "operacion_pago_id", nullable = false)
    lateinit var operacionPagoId: UUID

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pedido_detalle_id", nullable = false)
    lateinit var pedidoDetalle: PedidoDetalle

    @Column(name = "cantidad", nullable = false)
    var cantidad: Int = 0

    @Column(name = "monto", nullable = false, precision = 10, scale = 2)
    var monto: BigDecimal = BigDecimal.ZERO

    constructor()

    constructor(
        pedidoDetalle: PedidoDetalle,
        cantidad: Int,
        monto: BigDecimal,
        operacionPagoId: UUID,
        pago: Pago? = null
    ) : super() {
        this.pedidoDetalle = pedidoDetalle
        this.cantidad = cantidad
        this.monto = monto
        this.operacionPagoId = operacionPagoId
        this.pago = pago
    }
}
