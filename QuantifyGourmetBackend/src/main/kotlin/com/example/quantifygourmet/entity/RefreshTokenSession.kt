package com.example.quantifygourmet.entity

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.Table
import java.time.LocalDateTime
import java.util.UUID

@Entity
@Table(name = "refresh_token_sessions")
class RefreshTokenSession : BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", nullable = false)
    lateinit var usuario: Usuario

    @Column(name = "token_jti", nullable = false, unique = true)
    lateinit var tokenJti: UUID

    @Column(name = "token_hash", nullable = false, length = 64)
    lateinit var tokenHash: String

    @Column(name = "expires_at", nullable = false)
    lateinit var expiresAt: LocalDateTime

    @Column(name = "revoked_at")
    var revokedAt: LocalDateTime? = null

    @Column(name = "replaced_by_token_jti")
    var replacedByTokenJti: UUID? = null

    @Column(name = "last_used_at")
    var lastUsedAt: LocalDateTime? = null

    @Column(name = "created_by_ip", length = 64)
    var createdByIp: String? = null

    @Column(name = "user_agent", length = 512)
    var userAgent: String? = null

    constructor()

    constructor(
        usuario: Usuario,
        tokenJti: UUID,
        tokenHash: String,
        expiresAt: LocalDateTime,
        createdByIp: String? = null,
        userAgent: String? = null
    ) : super() {
        this.usuario = usuario
        this.tokenJti = tokenJti
        this.tokenHash = tokenHash
        this.expiresAt = expiresAt
        this.createdByIp = createdByIp
        this.userAgent = userAgent
    }
}
