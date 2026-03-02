package com.example.quantifygourmet.entity

import jakarta.persistence.*

/**
 * Entidad MenuPlantillaItem - Productos dentro de una plantilla
 */
@Entity
@Table(name = "menu_plantilla_items")
class MenuPlantillaItem : BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plantilla_id", nullable = false)
    lateinit var plantilla: MenuPlantilla

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "producto_id", nullable = false)
    lateinit var producto: Producto

    @Column(name = "seccion", length = 50)
    var seccion: String? = null // "Entradas", "Fondos", "Bebidas"

    @Column(name = "orden_visual", nullable = false)
    var ordenVisual: Int = 0 // Para ordenar con drag & drop

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos para uso normal
    constructor(
        plantilla: MenuPlantilla,
        producto: Producto,
        seccion: String? = null,
        ordenVisual: Int = 0
    ) : super() {
        this.plantilla = plantilla
        this.producto = producto
        this.seccion = seccion
        this.ordenVisual = ordenVisual
    }
}
