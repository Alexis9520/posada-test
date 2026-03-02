package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.Mesa
import com.example.quantifygourmet.entity.Mesa.EstadoMesa
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.stereotype.Repository
import java.util.*

@Repository
interface MesaRepository : JpaRepository<Mesa, UUID> {
    fun findAllBySedeId(sedeId: UUID): List<Mesa>
    fun findAllBySedeIdAndEstado(sedeId: UUID, estado: EstadoMesa): List<Mesa>
    fun findAllByEstado(estado: EstadoMesa): List<Mesa>
    fun findBySedeIdAndNumero(sedeId: UUID, numero: String): Mesa?
    fun existsBySedeIdAndNumero(sedeId: UUID, numero: String): Boolean

    /**
     * Cuenta mesas por estado para el dashboard
     */
    @Query(value = """
        SELECT 
            estado,
            COUNT(*) as cantidad
        FROM mesas
        WHERE (:sedeId IS NULL OR sede_id = :sedeId)
        AND estado != 'INACTIVA'
        GROUP BY estado
    """, nativeQuery = true)
    fun countByEstado(sedeId: UUID?): List<Array<Any>>

    /**
     * Cuenta el total de mesas activas
     */
    @Query(value = """
        SELECT COUNT(*) 
        FROM mesas 
        WHERE (:sedeId IS NULL OR sede_id = :sedeId)
        AND estado != 'INACTIVA'
    """, nativeQuery = true)
    fun countActivas(sedeId: UUID?): Long
}
