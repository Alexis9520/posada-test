package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.Sede
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.*

@Repository
interface SedeRepository : JpaRepository<Sede, UUID> {
    fun findAllByActivoTrue(): List<Sede>
    fun findByActivoTrueAndId(id: UUID): Sede?
}
