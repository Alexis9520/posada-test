package com.example.quantifygourmet.entity

import jakarta.persistence.*
import java.math.BigDecimal

/**
 * Entidad Producto - Lo que se vende al cliente (plato, bebida, combo)
 */
@Entity
@Table(name = "productos")
class Producto : BaseEntity {

    @Column(name = "nombre", nullable = false, length = 100)
    lateinit var nombre: String

    @Column(name = "descripcion", columnDefinition = "TEXT")
    var descripcion: String? = null

    @Column(name = "codigo", unique = true, length = 20)
    var codigo: String? = null // Código corto para botones (ej: "P001")

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sede_cocina_id")
    var sedeCocina: Sede? = null // ¿Dónde se cocina? (null = en la sede donde se pide)

    @Enumerated(EnumType.STRING)
    @Column(name = "categoria", nullable = false, length = 30)
    lateinit var categoria: CategoriaProducto

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", nullable = false, length = 20)
    var tipo: TipoProducto = TipoProducto.ELABORADO

    @Column(name = "precio_venta", precision = 10, scale = 2)
    var precioVenta: BigDecimal? = null

    @Column(name = "imagen_url", length = 500)
    var imagenUrl: String? = null

    @Column(name = "activo", nullable = false)
    var activo: Boolean = true

    @Column(name = "es_extra_sugerible", nullable = false)
    var esExtraSugerible: Boolean = false

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos
    constructor(
        nombre: String,
        descripcion: String? = null,
        codigo: String? = null,
        sedeCocina: Sede? = null,
        categoria: CategoriaProducto,
        tipo: TipoProducto = TipoProducto.ELABORADO,
        precioVenta: BigDecimal? = null,
        imagenUrl: String? = null,
        activo: Boolean = true,
        esExtraSugerible: Boolean = false
    ) : super() {
        this.nombre = nombre
        this.descripcion = descripcion
        this.codigo = codigo
        this.sedeCocina = sedeCocina
        this.categoria = categoria
        this.tipo = tipo
        this.precioVenta = precioVenta
        this.imagenUrl = imagenUrl
        this.activo = activo
        this.esExtraSugerible = esExtraSugerible
    }

    enum class CategoriaProducto {
        SEGUNDOS,
        SOPAS,
        LICORES,
        REFRESCOS,
        COMBOS,
        POLLOS,
        PARRILLAS,  
        CHAUFAS,
        GASEOSAS,
        MATES,
        EXTRAS
    }

    enum class TipoProducto {
        ELABORADO,  // Platos de cocina
        BEBIDA,     // Bebidas
        COMBO       // Promociones (ej: "1 pollo + gaseosa")
    }
}
