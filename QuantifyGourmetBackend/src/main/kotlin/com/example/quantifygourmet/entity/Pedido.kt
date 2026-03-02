package com.example.quantifygourmet.entity

import jakarta.persistence.*
import java.math.BigDecimal
import java.time.LocalDateTime

/**
 * Entidad Pedido - Cabecera de la orden
 */
@Entity
@Table(name = "pedidos")
class Pedido : BaseEntity {

    @Column(name = "codigo", nullable = false, unique = true, length = 20)
    lateinit var codigo: String // "P-001", "D-A3F2"

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", nullable = false, length = 20)
    lateinit var tipo: TipoPedido

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sede_origen_id", nullable = false)
    lateinit var sedeOrigen: Sede // ¿Dónde se tomó el pedido?

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sede_cocina_id")
    var sedeCocina: Sede? = null // ¿Dónde se cocina? (puede ser diferente)

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false, length = 20)
    var estado: EstadoPedido = EstadoPedido.PENDIENTE

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "mesa_id")
    var mesa: Mesa? = null // NULL para delivery/llevar

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "mozo_id", nullable = false)
    lateinit var mozo: Usuario // Quién atiende (puede ser de otra sede)

    @Column(name = "cliente_nombre", length = 100)
    var clienteNombre: String? = null

    @Column(name = "cliente_telefono", length = 20)
    var clienteTelefono: String? = null

    @Column(name = "cliente_direccion")
    var clienteDireccion: String? = null

    @Column(name = "subtotal", nullable = false, precision = 10, scale = 2)
    var subtotal: BigDecimal = BigDecimal.ZERO

    @Column(name = "descuento", nullable = false, precision = 10, scale = 2)
    var descuento: BigDecimal = BigDecimal.ZERO

    @Column(name = "impuestos", nullable = false, precision = 10, scale = 2)
    var impuestos: BigDecimal = BigDecimal.ZERO

    @Column(name = "total", nullable = false, precision = 10, scale = 2)
    var total: BigDecimal = BigDecimal.ZERO

    @Column(name = "notas", columnDefinition = "TEXT")
    var notas: String? = null

    @Column(name = "hora_creacion", nullable = false)
    var horaCreacion: LocalDateTime = LocalDateTime.now()

    @Column(name = "hora_envio_cocina")
    var horaEnvioCocina: LocalDateTime? = null

    @Column(name = "hora_listo")
    var horaListo: LocalDateTime? = null

    @Column(name = "hora_entrega")
    var horaEntrega: LocalDateTime? = null

    @Column(name = "hora_cierre")
    var horaCierre: LocalDateTime? = null

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "anulado_por")
    var anuladoPor: Usuario? = null

    @Column(name = "anulado_en")
    var anuladoEn: LocalDateTime? = null

    @Column(name = "motivo_anulacion", columnDefinition = "TEXT")
    var motivoAnulacion: String? = null

    // Campos de auditoría
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creado_por")
    var creadoPor: Usuario? = null

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "modificado_por")
    var modificadoPor: Usuario? = null

    @Column(name = "modificado_en")
    var modificadoEn: LocalDateTime? = null

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos
    constructor(
        codigo: String,
        tipo: TipoPedido,
        sedeOrigen: Sede,
        sedeCocina: Sede? = null,
        estado: EstadoPedido = EstadoPedido.PENDIENTE,
        mesa: Mesa? = null,
        mozo: Usuario,
        clienteNombre: String? = null,
        clienteTelefono: String? = null,
        clienteDireccion: String? = null,
        subtotal: BigDecimal = BigDecimal.ZERO,
        descuento: BigDecimal = BigDecimal.ZERO,
        impuestos: BigDecimal = BigDecimal.ZERO,
        total: BigDecimal = BigDecimal.ZERO,
        notas: String? = null
    ) : super() {
        this.codigo = codigo
        this.tipo = tipo
        this.sedeOrigen = sedeOrigen
        this.sedeCocina = sedeCocina
        this.estado = estado
        this.mesa = mesa
        this.mozo = mozo
        this.clienteNombre = clienteNombre
        this.clienteTelefono = clienteTelefono
        this.clienteDireccion = clienteDireccion
        this.subtotal = subtotal
        this.descuento = descuento
        this.impuestos = impuestos
        this.total = total
        this.notas = notas
        this.horaCreacion = LocalDateTime.now()
    }

    enum class TipoPedido {
        MESA,    // Pedido en mesa
        LLEVAR,  // Para llevar
        DELIVERY // Delivery propio
    }

    enum class EstadoPedido {
        PENDIENTE,        // Recién creado, no enviado a cocina
        ENTREGADO,        // Entregado al cliente
        PAGO_ADELANTADO,  // Pagado por adelantado, mesa sigue ocupada
        PAGADO,           // Pagado y cerrado (cuenta final)
        ANULADO           // Cancelado
    }
}
