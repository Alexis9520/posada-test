package com.example.quantifygourmet.entity

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.Table
import java.time.LocalDateTime
import java.util.UUID

@Entity
@Table(name = "print_jobs")
class PrintJob : BaseEntity {

    @Column(name = "pedido_id", nullable = false)
    lateinit var pedidoId: UUID

    @Column(name = "sede_id", nullable = false)
    lateinit var sedeId: UUID

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_documento", nullable = false, length = 30)
    lateinit var tipoDocumento: TipoDocumento

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false, length = 20)
    var estado: EstadoPrintJob = EstadoPrintJob.PENDIENTE

    @Column(name = "lineas_contenido", nullable = false, columnDefinition = "TEXT")
    lateinit var lineasContenido: String

    @Column(name = "item_ids_csv", columnDefinition = "TEXT")
    var itemIdsCsv: String? = null

    @Column(name = "error_mensaje", columnDefinition = "TEXT")
    var errorMensaje: String? = null

    @Column(name = "confirmado_en")
    var confirmadoEn: LocalDateTime? = null

    @Column(name = "intentos", nullable = false)
    var intentos: Int = 0

    constructor()

    constructor(
        pedidoId: UUID,
        sedeId: UUID,
        tipoDocumento: TipoDocumento,
        lineasContenido: String,
        itemIdsCsv: String? = null
    ) : super() {
        this.pedidoId = pedidoId
        this.sedeId = sedeId
        this.tipoDocumento = tipoDocumento
        this.lineasContenido = lineasContenido
        this.itemIdsCsv = itemIdsCsv
    }

    enum class TipoDocumento {
        COMANDA_COCINA,
        PRECUENTA,
        TICKET_VENTA
    }

    enum class EstadoPrintJob {
        PENDIENTE,
        IMPRESO,
        ERROR
    }
}
