package com.example.quantifygourmet.entity

import jakarta.persistence.*
import java.math.BigDecimal

/**
 * Entidad MenuItem - Productos disponibles en un menú específico
 */
@Entity
@Table(name = "menu_items")
class MenuItem : BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "menu_id", nullable = false)
    lateinit var menu: Menu

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "producto_id", nullable = false)
    lateinit var producto: Producto

    @Column(name = "precio_especial", precision = 10, scale = 2)
    var precioEspecial: BigDecimal? = null // Precio promocional (null = usar precio base)

    @Column(name = "disponible", nullable = false)
    var disponible: Boolean = true // ¿Está disponible hoy? (para agotados)

    @Column(name = "orden_visual", nullable = false)
    var ordenVisual: Int = 0

    @Column(name = "seccion", length = 50)
    var seccion: String? = null

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos para uso normal
    constructor(
        menu: Menu,
        producto: Producto,
        precioEspecial: BigDecimal? = null,
        disponible: Boolean = true,
        ordenVisual: Int = 0,
        seccion: String? = null
    ) : super() {
        this.menu = menu
        this.producto = producto
        this.precioEspecial = precioEspecial
        this.disponible = disponible
        this.ordenVisual = ordenVisual
        this.seccion = seccion
    }
}
