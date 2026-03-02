package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.CajaSesion
import com.example.quantifygourmet.entity.CajaSesion.EstadoCaja
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import org.springframework.stereotype.Repository
import java.time.LocalDateTime
import java.util.*

@Repository
interface CajaSesionRepository : JpaRepository<CajaSesion, UUID> {
    fun findBySedeIdAndEstado(sedeId: UUID, estado: EstadoCaja): CajaSesion?
    fun findAllBySedeId(sedeId: UUID): List<CajaSesion>
    fun findAllByUsuarioId(usuarioId: UUID): List<CajaSesion>
    fun existsBySedeIdAndEstado(sedeId: UUID, estado: EstadoCaja): Boolean

    /**
     * Busca si existe una caja para la sede en la fecha especificada (cualquier estado).
     * Esto permite validar que solo haya una caja por día y sede.
     */
    @Query("""
        SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END 
        FROM CajaSesion c 
        WHERE c.sede.id = :sedeId 
        AND c.fechaApertura >= :inicioDia 
        AND c.fechaApertura < :finDia
    """)
    fun existsBySedeIdAndFechaAperturaBetween(
        @Param("sedeId") sedeId: UUID,
        @Param("inicioDia") inicioDia: LocalDateTime,
        @Param("finDia") finDia: LocalDateTime
    ): Boolean

    /**
     * Obtiene la caja del día para una sede específica.
     */
    @Query("""
        SELECT c FROM CajaSesion c 
        WHERE c.sede.id = :sedeId 
        AND c.fechaApertura >= :inicioDia 
        AND c.fechaApertura < :finDia
    """)
    fun findBySedeIdAndFechaAperturaBetween(
        @Param("sedeId") sedeId: UUID,
        @Param("inicioDia") inicioDia: LocalDateTime,
        @Param("finDia") finDia: LocalDateTime
    ): CajaSesion?
}
