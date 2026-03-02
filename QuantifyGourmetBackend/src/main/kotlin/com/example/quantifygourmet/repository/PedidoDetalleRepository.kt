package com.example.quantifygourmet.repository

import com.example.quantifygourmet.dto.response.TopProductoResponse
import com.example.quantifygourmet.entity.PedidoDetalle
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.stereotype.Repository
import java.time.LocalDateTime
import java.util.UUID

@Repository
interface PedidoDetalleRepository : JpaRepository<PedidoDetalle, UUID> {
    
    fun findAllByPedidoId(pedidoId: UUID): List<PedidoDetalle>
    fun findAllByPedidoIdIn(pedidoIds: Collection<UUID>): List<PedidoDetalle>
    fun findAllBySedeCocinaId(sedeCocinaId: UUID): List<PedidoDetalle>
    fun findAllByAnuladoTrueAndPedidoSedeOrigenIdAndAnuladoEnBetweenOrderByAnuladoEnDesc(
        sedeId: UUID,
        desde: LocalDateTime,
        hasta: LocalDateTime
    ): List<PedidoDetalle>

    @Query("""
        SELECT new com.example.quantifygourmet.dto.response.TopProductoResponse(
            pd.producto.id,
            pd.producto.nombre,
            SUM(pd.cantidad),
            SUM(pd.productoPrecio * pd.cantidad)
        )
        FROM PedidoDetalle pd
        JOIN pd.pedido p
        WHERE p.horaCreacion BETWEEN :inicio AND :fin
        AND (:sedeId IS NULL OR p.sedeOrigen.id = :sedeId)
        AND p.estado <> 'ANULADO'
        GROUP BY pd.producto.id, pd.producto.nombre
        ORDER BY SUM(pd.cantidad) DESC
    """)
    fun findTopProductos(
        sedeId: UUID?, 
        inicio: LocalDateTime, 
        fin: LocalDateTime, 
        pageable: Pageable
    ): List<TopProductoResponse>
}
