package com.example.quantifygourmet.entity

import jakarta.persistence.*

/**
 * Entidad Mesa - Mesas físicas de cada sede con soporte para Canvas/Layout visual
 */
@Entity
@Table(name = "mesas")
class Mesa : BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sede_id", nullable = false)
    lateinit var sede: Sede

    @Column(name = "numero", nullable = false, length = 10)
    lateinit var numero: String // "M1", "P-04", "VIP-1"

    @Column(name = "capacidad")
    var capacidad: Int = 4

    @Column(name = "ubicacion", length = 50)
    var ubicacion: String? = null // "Salón Principal", "Terraza", etc.

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false, length = 20)
    var estado: EstadoMesa = EstadoMesa.LIBRE

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pedido_actual_id")
    var pedidoActual: Pedido? = null // Pedido activo (null si LIBRE)

    @Column(name = "qr_code", length = 255)
    var qrCode: String? = null

    // ==========================================
    //  CAMPOS PARA EL LAYOUT VISUAL (CANVAS)
    // ==========================================

    @Column(name = "pos_x", nullable = false)
    var posX: Double = 0.0 // Coordenada X en el canvas

    @Column(name = "pos_y", nullable = false)
    var posY: Double = 0.0 // Coordenada Y en el canvas

    @Column(name = "rotation")
    var rotation: Double = 0.0 // Rotación en grados (0 a 360)

    @Column(name = "width")
    var width: Double = 100.0 // Ancho visual

    @Column(name = "height")
    var height: Double = 100.0 // Alto visual

    @Enumerated(EnumType.STRING)
    @Column(name = "forma", length = 20)
    var forma: FormaMesa = FormaMesa.CUADRADA // Para saber cómo dibujarla

    // ==========================================

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos
    constructor(
        sede: Sede,
        numero: String,
        capacidad: Int = 4,
        ubicacion: String? = null,
        estado: EstadoMesa = EstadoMesa.LIBRE,
        posX: Double = 0.0,
        posY: Double = 0.0,
        forma: FormaMesa = FormaMesa.CUADRADA,
        rotation: Double = 0.0,
        width: Double = 100.0,
        height: Double = 100.0
    ) : super() {
        this.sede = sede
        this.numero = numero
        this.capacidad = capacidad
        this.ubicacion = ubicacion
        this.estado = estado
        this.posX = posX
        this.posY = posY
        this.forma = forma
        this.rotation = rotation
        this.width = width
        this.height = height
    }

    enum class EstadoMesa {
        LIBRE,      // Disponible para usar
        OCUPADA,    // Tiene pedido activo
        RESERVADA,  // Reservada para más tarde
        INACTIVA    // Fuera de servicio
    }

    enum class FormaMesa {
        REDONDA, CUADRADA, RECTANGULAR
    }
}
