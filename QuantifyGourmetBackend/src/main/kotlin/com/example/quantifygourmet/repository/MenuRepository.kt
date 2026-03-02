package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.Menu
import com.example.quantifygourmet.entity.Menu.EstadoMenu
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.stereotype.Repository
import java.time.LocalDate
import java.time.LocalTime
import java.util.*

@Repository
interface MenuRepository : JpaRepository<Menu, UUID> {
    fun findAllBySedeId(sedeId: UUID): List<Menu>
    fun existsBySedeId(sedeId: UUID): Boolean
    fun findAllBySedeIdAndEstado(sedeId: UUID, estado: EstadoMenu): List<Menu>
    fun findAllByEstado(estado: EstadoMenu): List<Menu>

    @Query("""
        SELECT m FROM Menu m 
        WHERE m.sede.id = :sedeId 
        AND m.estado = 'ACTIVO'
        AND :fecha BETWEEN m.fechaInicio AND COALESCE(m.fechaFin, :fecha)
        AND :hora BETWEEN m.horaInicio AND m.horaFin
    """)
    fun findMenuActivo(sedeId: UUID, fecha: LocalDate, hora: LocalTime): Menu?

    @Query("""
        SELECT m FROM Menu m 
        WHERE m.sede.id = :sedeId 
        AND :fecha BETWEEN m.fechaInicio AND COALESCE(m.fechaFin, :fecha)
        ORDER BY m.fechaInicio DESC, m.horaInicio DESC
    """)
    fun findBySedeAndFecha(sedeId: UUID, fecha: LocalDate): List<Menu>

    @Query("""
        SELECT m FROM Menu m 
        WHERE m.sede.id = :sedeId 
        AND m.fechaInicio <= :hasta
        AND COALESCE(m.fechaFin, m.fechaInicio) >= :desde
        ORDER BY m.fechaInicio DESC, m.horaInicio DESC
    """)
    fun findHistorial(sedeId: UUID, desde: LocalDate, hasta: LocalDate): List<Menu>

    @Query("""
        SELECT m FROM Menu m 
        WHERE m.sede.id = :sedeId 
        AND m.estado = 'ACTIVO'
        AND :fecha BETWEEN m.fechaInicio AND COALESCE(m.fechaFin, :fecha)
    """)
    fun findMenusActivosEnFecha(sedeId: UUID, fecha: LocalDate): List<Menu>
}
