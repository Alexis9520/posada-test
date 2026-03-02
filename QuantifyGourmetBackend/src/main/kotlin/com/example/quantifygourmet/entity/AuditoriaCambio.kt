package com.example.quantifygourmet.entity

import jakarta.persistence.*
import org.hibernate.annotations.JdbcTypeCode
import org.hibernate.type.SqlTypes
import java.net.InetAddress

/**
 * Entidad AuditoriaCambio - Log de cambios importantes
 */
@Entity
@Table(name = "auditoria_cambios")
class AuditoriaCambio : BaseEntity {

    @Column(name = "tabla", nullable = false, length = 50)
    lateinit var tabla: String // "pedidos", "productos"

    @Column(name = "registro_id", nullable = false)
    lateinit var registroId: java.util.UUID // ID del registro afectado

    @Enumerated(EnumType.STRING)
    @Column(name = "accion", nullable = false, length = 10)
    lateinit var accion: AccionAuditoria

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "datos_anteriores")
    var datosAnteriores: Map<String, Any>? = null

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "datos_nuevos")
    var datosNuevos: Map<String, Any>? = null

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    var usuario: Usuario? = null

    @Column(name = "ip_address")
    var ipAddress: InetAddress? = null

    @Column(name = "user_agent", columnDefinition = "TEXT")
    var userAgent: String? = null

    // Constructor sin argumentos para JPA
    constructor()

    // Constructor con argumentos para uso normal
    constructor(
        tabla: String,
        registroId: java.util.UUID,
        accion: AccionAuditoria,
        datosAnteriores: Map<String, Any>? = null,
        datosNuevos: Map<String, Any>? = null,
        usuario: Usuario? = null,
        ipAddress: InetAddress? = null,
        userAgent: String? = null
    ) : super() {
        this.tabla = tabla
        this.registroId = registroId
        this.accion = accion
        this.datosAnteriores = datosAnteriores
        this.datosNuevos = datosNuevos
        this.usuario = usuario
        this.ipAddress = ipAddress
        this.userAgent = userAgent
    }

    enum class AccionAuditoria {
        INSERT,
        UPDATE,
        DELETE
    }
}
