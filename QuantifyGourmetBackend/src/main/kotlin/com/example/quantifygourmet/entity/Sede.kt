package com.example.quantifygourmet.entity

import jakarta.persistence.*
import org.hibernate.annotations.JdbcTypeCode
import org.hibernate.type.SqlTypes

/**
 * Entidad Sede - Unidades físicas del negocio (Pollería, Restaurante)
 */
@Entity
@Table(name = "sedes")
class Sede : BaseEntity {

    @Column(name = "nombre", nullable = false, length = 50)
    lateinit var nombre: String

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", nullable = false, length = 20)
    lateinit var tipo: TipoSede

    @Column(name = "direccion", length = 255)
    var direccion: String? = null

    @Column(name = "telefono", length = 20)
    var telefono: String? = null

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "config_impresoras")
    var configImpresoras: Map<String, Any> = mapOf(
        "cocina" to mapOf("ip" to null, "puerto" to 9100, "activa" to false),
        "bar" to mapOf("ip" to null, "puerto" to 9100, "activa" to false),
        "caja" to mapOf("ip" to null, "puerto" to 9100, "activa" to false)
    )

    @Column(name = "activo", nullable = false)
    var activo: Boolean = true

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos
    constructor(
        nombre: String,
        tipo: TipoSede,
        direccion: String? = null,
        telefono: String? = null
    ) : super() {
        this.nombre = nombre
        this.tipo = tipo
        this.direccion = direccion
        this.telefono = telefono
    }

    enum class TipoSede {
        POLLERIA,
        RESTAURANTE,
        BAR,
        DELIVERY_HUB
    }
}
