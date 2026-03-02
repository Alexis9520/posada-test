package com.example.quantifygourmet.entity

import jakarta.persistence.*
import java.math.BigDecimal
import java.time.LocalDateTime
import java.util.UUID

/**
 * Entidad Pago - Transacciones de pago
 */
@Entity
@Table(name = "pagos")
class Pago : BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pedido_id", nullable = false)
    lateinit var pedido: Pedido

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "caja_sesion_id", nullable = false)
    lateinit var cajaSesion: CajaSesion

    @Column(name = "monto", nullable = false, precision = 10, scale = 2)
    lateinit var monto: BigDecimal

    @Column(name = "propina", nullable = false, precision = 10, scale = 2)
    var propina: BigDecimal = BigDecimal.ZERO

    @Enumerated(EnumType.STRING)
    @Column(name = "metodo_pago", nullable = false, length = 30)
    lateinit var metodoPago: MetodoPago

    @Column(name = "referencia", length = 50)
    var referencia: String? = null // Últimos 4 dígitos, código YAPE, etc.

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false, length = 20)
    var estado: EstadoPago = EstadoPago.COMPLETADO

    // Vuelto (si aplica)
    @Column(name = "monto_recibido", precision = 10, scale = 2)
    var montoRecibido: BigDecimal? = null // Cuánto dio el cliente

    @Column(name = "vuelto", precision = 10, scale = 2)
    var vuelto: BigDecimal? = null // Cuánto se devolvió

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "registrado_por", nullable = false)
    lateinit var registradoPor: Usuario

    @Column(name = "operacion_pago_id", nullable = false)
    var operacionPagoId: UUID = UUID.randomUUID()

    @Column(name = "fecha_pago", nullable = false)
    var fechaPago: LocalDateTime = LocalDateTime.now()

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos para uso normal
    constructor(
        pedido: Pedido,
        cajaSesion: CajaSesion,
        monto: BigDecimal,
        propina: BigDecimal = BigDecimal.ZERO,
        metodoPago: MetodoPago,
        referencia: String? = null,
        estado: EstadoPago = EstadoPago.COMPLETADO,
        montoRecibido: BigDecimal? = null,
        vuelto: BigDecimal? = null,
        registradoPor: Usuario,
        operacionPagoId: UUID,
        fechaPago: LocalDateTime = LocalDateTime.now()
    ) : super() {
        this.pedido = pedido
        this.cajaSesion = cajaSesion
        this.monto = monto
        this.propina = propina
        this.metodoPago = metodoPago
        this.referencia = referencia
        this.estado = estado
        this.montoRecibido = montoRecibido
        this.vuelto = vuelto
        this.registradoPor = registradoPor
        this.operacionPagoId = operacionPagoId
        this.fechaPago = fechaPago
    }

    enum class MetodoPago {
        EFECTIVO,
        YAPE,
        PLIN,
        PAGO_CONTRA_ENTREGA
    }

    enum class EstadoPago {
        PENDIENTE,
        COMPLETADO,
        RECHAZADO,
        DEVUELTO
    }
}
