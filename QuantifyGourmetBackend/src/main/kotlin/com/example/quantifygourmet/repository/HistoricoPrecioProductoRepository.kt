package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.HistoricoPrecioProducto
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.*

@Repository
interface HistoricoPrecioProductoRepository : JpaRepository<HistoricoPrecioProducto, UUID> {
    fun findAllByProductoId(productoId: UUID): List<HistoricoPrecioProducto>
    fun findByProductoIdAndFechaFinIsNull(productoId: UUID): HistoricoPrecioProducto?
}
