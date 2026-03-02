package com.example.quantifygourmet.entity

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.Table
import java.math.BigDecimal
import java.time.LocalDateTime

@Entity
@Table(name = "historico_precios_menu_items")
class HistoricoPrecioMenuItem : BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "menu_item_id", nullable = false)
    lateinit var menuItem: MenuItem

    @Column(name = "precio_especial_anterior", precision = 10, scale = 2)
    var precioEspecialAnterior: BigDecimal? = null

    @Column(name = "precio_especial_nuevo", precision = 10, scale = 2)
    var precioEspecialNuevo: BigDecimal? = null

    @Column(name = "motivo_cambio", length = 255)
    var motivoCambio: String? = null

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    var usuario: Usuario? = null

    @Column(name = "fecha_cambio", nullable = false)
    var fechaCambio: LocalDateTime = LocalDateTime.now()

    constructor()

    constructor(
        menuItem: MenuItem,
        precioEspecialAnterior: BigDecimal?,
        precioEspecialNuevo: BigDecimal?,
        motivoCambio: String? = null,
        usuario: Usuario? = null,
        fechaCambio: LocalDateTime = LocalDateTime.now()
    ) : super() {
        this.menuItem = menuItem
        this.precioEspecialAnterior = precioEspecialAnterior
        this.precioEspecialNuevo = precioEspecialNuevo
        this.motivoCambio = motivoCambio
        this.usuario = usuario
        this.fechaCambio = fechaCambio
    }
}
