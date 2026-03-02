package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.MenuPlantilla
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface MenuPlantillaRepository : JpaRepository<MenuPlantilla, UUID> {
    fun findAllByOrderByNombreAsc(): List<MenuPlantilla>
    fun findAllBySedeIdOrderByNombreAsc(sedeId: UUID): List<MenuPlantilla>
}
