package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.PagoDetalleItem
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface PagoDetalleItemRepository : JpaRepository<PagoDetalleItem, UUID> {
    fun findAllByPedidoDetallePedidoId(pedidoId: UUID): List<PagoDetalleItem>
    fun findAllByOperacionPagoId(operacionPagoId: UUID): List<PagoDetalleItem>
}
