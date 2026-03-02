package com.example.quantifygourmet.entity

import jakarta.persistence.*
import java.math.BigDecimal
import java.time.LocalDate

/**
 * Entidad HistoricoPrecioProducto - Histórico de precios para mantener integridad en pedidos antiguos
 */
@Entity
@Table(name = "historico_precios_productos")
class HistoricoPrecioProducto : BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "producto_id", nullable = false)
    lateinit var producto: Producto

    @Column(name = "precio", nullable = false, precision = 10, scale = 2)
    lateinit var precio: BigDecimal

    @Column(name = "fecha_inicio", nullable = false)
    lateinit var fechaInicio: LocalDate

    @Column(name = "fecha_fin")
    var fechaFin: LocalDate? = null // NULL = precio vigente

    @Column(name = "motivo_cambio", length = 255)
    var motivoCambio: String? = null

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    var usuario: Usuario? = null // Quién hizo el cambio

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos para uso normal
    constructor(
        producto: Producto,
        precio: BigDecimal,
        fechaInicio: LocalDate,
        fechaFin: LocalDate? = null,
        motivoCambio: String? = null,
        usuario: Usuario? = null
    ) : super() {
        this.producto = producto
        this.precio = precio
        this.fechaInicio = fechaInicio
        this.fechaFin = fechaFin
        this.motivoCambio = motivoCambio
        this.usuario = usuario
    }
}
