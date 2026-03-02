package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.MenuPlantillaItem
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface MenuPlantillaItemRepository : JpaRepository<MenuPlantillaItem, UUID> {
    fun findAllByPlantillaIdOrderByOrdenVisualAsc(plantillaId: UUID): List<MenuPlantillaItem>
    fun deleteByPlantillaId(plantillaId: UUID)
}
