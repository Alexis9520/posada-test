package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.RefreshTokenSession
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import org.springframework.stereotype.Repository
import java.time.LocalDateTime
import java.util.UUID

@Repository
interface RefreshTokenSessionRepository : JpaRepository<RefreshTokenSession, UUID> {
    fun findByTokenJti(tokenJti: UUID): RefreshTokenSession?

    @Modifying
    @Query(
        """
        update RefreshTokenSession r
        set r.revokedAt = :revokedAt
        where r.usuario.id = :usuarioId and r.revokedAt is null
        """
    )
    fun revokeAllActiveByUsuarioId(
        @Param("usuarioId") usuarioId: UUID,
        @Param("revokedAt") revokedAt: LocalDateTime
    ): Int
}
