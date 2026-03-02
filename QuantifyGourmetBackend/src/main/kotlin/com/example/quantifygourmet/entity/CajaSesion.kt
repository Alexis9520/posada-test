package com.example.quantifygourmet.entity

import jakarta.persistence.*
import org.hibernate.annotations.JdbcTypeCode
import org.hibernate.type.SqlTypes
import java.math.BigDecimal
import java.time.LocalDateTime

/**
 * Entidad CajaSesion - Turnos de caja
 */
@Entity
@Table(name = "caja_sesiones")
class CajaSesion : BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sede_id", nullable = false)
    lateinit var sede: Sede

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", nullable = false)
    lateinit var usuario: Usuario // Cajero

    @Column(name = "monto_apertura", nullable = false, precision = 10, scale = 2)
    lateinit var montoApertura: BigDecimal

    @Column(name = "monto_cierre", precision = 10, scale = 2)
    var montoCierre: BigDecimal? = null

    @Column(name = "monto_sistema", precision = 10, scale = 2)
    var montoSistema: BigDecimal? = null // Lo que debería haber según sistema

    @Column(name = "diferencia", precision = 10, scale = 2)
    var diferencia: BigDecimal? = null // montoCierre - montoSistema

    @Column(name = "fecha_apertura", nullable = false)
    var fechaApertura: LocalDateTime = LocalDateTime.now()

    @Column(name = "fecha_cierre")
    var fechaCierre: LocalDateTime? = null

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false, length = 20)
    var estado: EstadoCaja = EstadoCaja.ABIERTA

    @Enumerated(EnumType.STRING)
    @Column(name = "modo", nullable = false, length = 20)
    var modo: ModoCaja = ModoCaja.LIBRE

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "arqueo_efectivo")
    var arqueoEfectivo: Map<String, Any>? = null // Detalle de billetes/monedas

    @Column(name = "arqueo_notas", columnDefinition = "TEXT")
    var arqueoNotas: String? = null

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos para uso normal
    constructor(
        sede: Sede,
        usuario: Usuario,
        montoApertura: BigDecimal,
        montoCierre: BigDecimal? = null,
        montoSistema: BigDecimal? = null,
        diferencia: BigDecimal? = null,
        fechaApertura: LocalDateTime = LocalDateTime.now(),
        fechaCierre: LocalDateTime? = null,
        estado: EstadoCaja = EstadoCaja.ABIERTA,
        modo: ModoCaja = ModoCaja.LIBRE,
        arqueoEfectivo: Map<String, Any>? = null,
        arqueoNotas: String? = null
    ) : super() {
        this.sede = sede
        this.usuario = usuario
        this.montoApertura = montoApertura
        this.montoCierre = montoCierre
        this.montoSistema = montoSistema
        this.diferencia = diferencia
        this.fechaApertura = fechaApertura
        this.fechaCierre = fechaCierre
        this.estado = estado
        this.modo = modo
        this.arqueoEfectivo = arqueoEfectivo
        this.arqueoNotas = arqueoNotas
    }

    enum class EstadoCaja {
        ABIERTA,
        CERRADA,
        ARQUEADA
    }

    enum class ModoCaja {
        LIBRE,      // Cualquiera puede registrar pagos
        RESERVADO   // Solo el dueño de la caja + admins pueden registrar pagos
    }
}
