package com.example.quantifygourmet.entity

import jakarta.persistence.*
import java.math.BigDecimal

/**
 * Entidad MovimientoCaja - Entradas/salidas de caja (retiros, gastos, etc.)
 */
@Entity
@Table(name = "movimientos_caja")
class MovimientoCaja : BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "caja_sesion_id", nullable = false)
    lateinit var cajaSesion: CajaSesion

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", nullable = false, length = 10)
    lateinit var tipo: TipoMovimiento

    @Column(name = "concepto", nullable = false, length = 100)
    lateinit var concepto: String // "Retiro proveedor", "Cambio monedas"

    @Column(name = "monto", nullable = false, precision = 10, scale = 2)
    lateinit var monto: BigDecimal

    @Enumerated(EnumType.STRING)
    @Column(name = "categoria", nullable = false, length = 30)
    lateinit var categoria: CategoriaMovimiento

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "realizado_por", nullable = false)
    lateinit var realizadoPor: Usuario

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "autorizado_por")
    var autorizadoPor: Usuario? = null

    @Column(name = "notas", columnDefinition = "TEXT")
    var notas: String? = null

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos para uso normal
    constructor(
        cajaSesion: CajaSesion,
        tipo: TipoMovimiento,
        concepto: String,
        monto: BigDecimal,
        categoria: CategoriaMovimiento,
        realizadoPor: Usuario,
        autorizadoPor: Usuario? = null,
        notas: String? = null
    ) : super() {
        this.cajaSesion = cajaSesion
        this.tipo = tipo
        this.concepto = concepto
        this.monto = monto
        this.categoria = categoria
        this.realizadoPor = realizadoPor
        this.autorizadoPor = autorizadoPor
        this.notas = notas
    }

    enum class TipoMovimiento {
        ENTRADA,
        SALIDA
    }

    enum class CategoriaMovimiento {
        RETIRO_PROVEEDOR,
        GASTO_OPERATIVO,
        COMPRA_URGENTE,
        DEPOSITO_BANCO,
        AJUSTE,
        OTRO
    }
}
