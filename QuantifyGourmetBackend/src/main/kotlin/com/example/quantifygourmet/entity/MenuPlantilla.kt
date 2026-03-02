package com.example.quantifygourmet.entity

import jakarta.persistence.*

/**
 * Entidad MenuPlantilla - Plantillas reutilizables para menús
 */
@Entity
@Table(name = "menu_plantillas")
class MenuPlantilla : BaseEntity {

    @Column(name = "nombre", nullable = false, length = 100)
    lateinit var nombre: String

    @Column(name = "descripcion", columnDefinition = "TEXT")
    var descripcion: String? = null

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creado_por", nullable = false)
    lateinit var creadoPor: Usuario

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sede_id", nullable = false)
    lateinit var sede: Sede

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos para uso normal
    constructor(
        nombre: String,
        descripcion: String? = null,
        creadoPor: Usuario,
        sede: Sede
    ) : super() {
        this.nombre = nombre
        this.descripcion = descripcion
        this.creadoPor = creadoPor
        this.sede = sede
    }
}
