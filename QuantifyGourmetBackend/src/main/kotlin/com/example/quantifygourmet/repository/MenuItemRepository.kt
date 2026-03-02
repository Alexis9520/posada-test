package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.MenuItem
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface MenuItemRepository : JpaRepository<MenuItem, UUID> {
    fun findAllByMenuId(menuId: UUID): List<MenuItem>
    fun findAllByMenuIdOrderByOrdenVisualAsc(menuId: UUID): List<MenuItem>
    fun findByMenuIdAndProductoId(menuId: UUID, productoId: UUID): MenuItem?
    fun deleteByMenuId(menuId: UUID)
}
