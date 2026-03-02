package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.MovimientoCaja
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.*

@Repository
interface MovimientoCajaRepository : JpaRepository<MovimientoCaja, UUID> {
    fun findAllByCajaSesionId(cajaSesionId: UUID): List<MovimientoCaja>
}
