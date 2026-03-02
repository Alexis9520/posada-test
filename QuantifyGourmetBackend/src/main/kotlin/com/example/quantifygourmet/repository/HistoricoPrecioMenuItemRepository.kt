package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.HistoricoPrecioMenuItem
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface HistoricoPrecioMenuItemRepository : JpaRepository<HistoricoPrecioMenuItem, UUID> {
    fun findAllByMenuItemIdOrderByFechaCambioDesc(menuItemId: UUID): List<HistoricoPrecioMenuItem>
}
