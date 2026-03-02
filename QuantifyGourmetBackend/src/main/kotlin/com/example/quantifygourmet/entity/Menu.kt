package com.example.quantifygourmet.entity

import jakarta.persistence.*
import java.time.LocalDate
import java.time.LocalTime

/**
 * Entidad Menu - Menú activo para un período específico
 */
@Entity
@Table(name = "menus")
class Menu : BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sede_id", nullable = false)
    lateinit var sede: Sede

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plantilla_id")
    var plantilla: MenuPlantilla? = null // Si viene de una plantilla

    @Column(name = "nombre", length = 100)
    var nombre: String? = null

    @Column(name = "fecha_inicio", nullable = false)
    lateinit var fechaInicio: LocalDate

    @Column(name = "fecha_fin")
    var fechaFin: LocalDate? = null

    @Column(name = "hora_inicio", nullable = false)
    var horaInicio: LocalTime = LocalTime.MIN

    @Column(name = "hora_fin", nullable = false)
    var horaFin: LocalTime = LocalTime.MAX

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", nullable = false, length = 20)
    var tipo: TipoMenu = TipoMenu.DIARIO

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false, length = 20)
    var estado: EstadoMenu = EstadoMenu.BORRADOR

    @Column(name = "es_default", nullable = false)
    var esDefault: Boolean = false // ¿Es el menú por defecto de esta sede?

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creado_por", nullable = false)
    lateinit var creadoPor: Usuario

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos para uso normal
    constructor(
        sede: Sede,
        plantilla: MenuPlantilla? = null,
        nombre: String? = null,
        fechaInicio: LocalDate,
        fechaFin: LocalDate? = null,
        horaInicio: LocalTime = LocalTime.MIN,
        horaFin: LocalTime = LocalTime.MAX,
        tipo: TipoMenu = TipoMenu.DIARIO,
        estado: EstadoMenu = EstadoMenu.BORRADOR,
        esDefault: Boolean = false,
        creadoPor: Usuario
    ) : super() {
        this.sede = sede
        this.plantilla = plantilla
        this.nombre = nombre
        this.fechaInicio = fechaInicio
        this.fechaFin = fechaFin
        this.horaInicio = horaInicio
        this.horaFin = horaFin
        this.tipo = tipo
        this.estado = estado
        this.esDefault = esDefault
        this.creadoPor = creadoPor
    }

    enum class TipoMenu {
        DIARIO,
        SEMANAL,
        ESPECIAL,
        PERMANENTE
    }

    enum class EstadoMenu {
        BORRADOR,
        ACTIVO,
        FINALIZADO
    }
}
