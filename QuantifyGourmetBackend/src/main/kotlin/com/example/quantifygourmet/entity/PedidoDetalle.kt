package com.example.quantifygourmet.entity

import jakarta.persistence.*
import java.math.BigDecimal
import java.time.LocalDateTime

/**
 * Entidad PedidoDetalle - Items de cada pedido
 */
@Entity
@Table(name = "pedido_detalles")
class PedidoDetalle : BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pedido_id", nullable = false)
    lateinit var pedido: Pedido

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "producto_id", nullable = true)
    var producto: Producto? = null

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "item_padre_id")
    var itemPadre: PedidoDetalle? = null

    @Column(name = "producto_nombre", nullable = false, length = 100)
    lateinit var productoNombre: String // SNAPSHOT - por si cambia el nombre después

    @Column(name = "producto_precio", nullable = false, precision = 10, scale = 2)
    lateinit var productoPrecio: BigDecimal // SNAPSHOT - precio histórico

    @Column(name = "cantidad", nullable = false)
    var cantidad: Int = 1

    @Column(name = "cantidad_pagada", nullable = false)
    var cantidadPagada: Int = 0

    @Column(name = "subtotal", nullable = false, precision = 10, scale = 2)
    lateinit var subtotal: BigDecimal

    @Column(name = "notas", columnDefinition = "TEXT")
    var notas: String? = null // "Sin mayonesa", "Bien cocido"

    // Indica si es un plato improvisado (fuera del menú)
    @Column(name = "es_improvisado", nullable = false)
    var esImprovisado: Boolean = false

    // Auditoría: quién creó el plato improvisado
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creado_por")
    var creadoPor: Usuario? = null

    @Enumerated(EnumType.STRING)
    @Column(name = "estado_cocina", nullable = false, length = 20)
    var estadoCocina: EstadoCocina = EstadoCocina.PENDIENTE

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", nullable = false, length = 20)
    var tipo: TipoConsumo = TipoConsumo.MESA

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sede_cocina_id")
    var sedeCocina: Sede? = null // ¿Dónde se cocina ESTE item?

    // Tiempos
    @Column(name = "hora_envio_cocina")
    var horaEnvioCocina: LocalDateTime? = null

    @Column(name = "hora_listo")
    var horaListo: LocalDateTime? = null

    @Column(name = "hora_entrega")
    var horaEntrega: LocalDateTime? = null

    // Impresión
    @Column(name = "impreso_cocina", nullable = false)
    var impresoCocina: Boolean = false

    @Column(name = "hora_impresion")
    var horaImpresion: LocalDateTime? = null

    // Anulación de item específico
    @Column(name = "anulado", nullable = false)
    var anulado: Boolean = false

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "anulado_por")
    var anuladoPor: Usuario? = null

    @Column(name = "anulado_en")
    var anuladoEn: LocalDateTime? = null

    @Column(name = "motivo_anulacion", columnDefinition = "TEXT")
    var motivoAnulacion: String? = null

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos para uso normal
    constructor(
        pedido: Pedido,
        producto: Producto? = null,
        itemPadre: PedidoDetalle? = null,
        productoNombre: String,
        productoPrecio: BigDecimal,
        cantidad: Int = 1,
        cantidadPagada: Int = 0,
        subtotal: BigDecimal,
        notas: String? = null,
        esImprovisado: Boolean = false,
        creadoPor: Usuario? = null,
        estadoCocina: EstadoCocina = EstadoCocina.PENDIENTE,
        tipo: TipoConsumo = TipoConsumo.MESA,
        sedeCocina: Sede? = null,
        horaEnvioCocina: LocalDateTime? = null,
        horaListo: LocalDateTime? = null,
        horaEntrega: LocalDateTime? = null,
        impresoCocina: Boolean = false,
        horaImpresion: LocalDateTime? = null,
        anulado: Boolean = false,
        anuladoPor: Usuario? = null,
        anuladoEn: LocalDateTime? = null,
        motivoAnulacion: String? = null
    ) : super() {
        this.pedido = pedido
        this.producto = producto
        this.itemPadre = itemPadre
        this.productoNombre = productoNombre
        this.productoPrecio = productoPrecio
        this.cantidad = cantidad
        this.cantidadPagada = cantidadPagada
        this.subtotal = subtotal
        this.notas = notas
        this.esImprovisado = esImprovisado
        this.creadoPor = creadoPor
        this.estadoCocina = estadoCocina
        this.tipo = tipo
        this.sedeCocina = sedeCocina
        this.horaEnvioCocina = horaEnvioCocina
        this.horaListo = horaListo
        this.horaEntrega = horaEntrega
        this.impresoCocina = impresoCocina
        this.horaImpresion = horaImpresion
        this.anulado = anulado
        this.anuladoPor = anuladoPor
        this.anuladoEn = anuladoEn
        this.motivoAnulacion = motivoAnulacion
    }

    enum class EstadoCocina {
        PENDIENTE,      // No enviado aún
        EN_PREPARACION, // En preparación en cocina
        LISTO,          // Listo para recoger
        ENTREGADO       // Entregado al mozo/cliente
    }

    enum class TipoConsumo {
        MESA,
        LLEVAR,
        DELIVERY
    }
}
