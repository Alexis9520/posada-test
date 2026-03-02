package com.example.quantifygourmet.entity

import jakarta.persistence.*
/**
 * Entidad Usuario - Personal del sistema
 */
@Entity
@Table(name = "usuarios")
class Usuario : BaseEntity {

    @Column(name = "dni", length = 8, unique = true, nullable = false)
    lateinit var dni: String

    @Column(name = "password_hash", nullable = false, length = 255)
    lateinit var passwordHash: String

    @Column(name = "nombres", nullable = false, length = 100)
    lateinit var nombres: String

    @Column(name = "apellidos", nullable = false, length = 100)
    lateinit var apellidos: String

    @Enumerated(EnumType.STRING)
    @Column(name = "rol", nullable = false, length = 20)
    lateinit var rol: RolUsuario

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sede_id")
    var sede: Sede? = null // Sede principal (null si es admin sistema)

    @Column(name = "ultimo_acceso")
    var ultimoAcceso: java.time.LocalDateTime? = null

    @Column(name = "activo", nullable = false)
    var activo: Boolean = true

    @Enumerated(EnumType.STRING)
    @Column(name = "estado_cuenta", nullable = false, length = 20)
    var estadoCuenta: EstadoCuenta = EstadoCuenta.ACTIVO

    @Column(name = "estado_motivo", length = 255)
    var estadoMotivo: String? = null

    @Column(name = "estado_actualizado_at")
    var estadoActualizadoAt: java.time.LocalDateTime? = null

    @Column(name = "estado_actualizado_por")
    var estadoActualizadoPor: java.util.UUID? = null

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos para uso normal
    @JvmOverloads
    constructor(
        dni: String,
        passwordHash: String,
        nombres: String,
        apellidos: String,
        rol: RolUsuario,
        sede: Sede? = null,
        ultimoAcceso: java.time.LocalDateTime? = null,
        activo: Boolean = true,
        estadoCuenta: EstadoCuenta = EstadoCuenta.ACTIVO
    ) : super() {
        this.dni = dni
        this.passwordHash = passwordHash
        this.nombres = nombres
        this.apellidos = apellidos
        this.rol = rol
        this.sede = sede
        this.ultimoAcceso = ultimoAcceso
        this.activo = activo
        this.estadoCuenta = estadoCuenta
    }

    enum class RolUsuario {
        ADMIN_SISTEMA,   // Acceso total, configura sedes
        ADMIN_SEDE,      // Admin de su sede asignada
        CAJA,            // Maneja pagos
        MOZO,            // Toma pedidos (puede trabajar en ambas sedes, también pagos ciertos días)
        COCINERO,        // Prepara pedidos
        DELIVERY_COORD   // Coordina delivery
    }

    enum class EstadoCuenta {
        ACTIVO,
        SUSPENDIDO,
        INACTIVO
    }
}
