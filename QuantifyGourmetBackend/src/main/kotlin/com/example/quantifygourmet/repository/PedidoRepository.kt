package com.example.quantifygourmet.repository

import com.example.quantifygourmet.dto.response.*
import com.example.quantifygourmet.entity.Pedido
import com.example.quantifygourmet.entity.Pedido.EstadoPedido
import com.example.quantifygourmet.entity.Pedido.TipoPedido
import org.springframework.data.domain.Pageable
import org.springframework.data.domain.Sort
import org.springframework.data.jpa.repository.EntityGraph
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.stereotype.Repository
import java.time.LocalDate
import java.time.LocalDateTime
import java.util.*

@Repository
interface PedidoRepository : JpaRepository<Pedido, UUID> {
    fun findByCodigo(codigo: String): Pedido?
    fun findAllBySedeOrigenId(sedeId: UUID): List<Pedido>
    fun findAllBySedeCocinaId(sedeId: UUID): List<Pedido>
    fun findAllByMesaId(mesaId: UUID): List<Pedido>
    fun findAllByMozoId(mozoId: UUID): List<Pedido>
    fun findAllByEstado(estado: EstadoPedido): List<Pedido>
    fun findAllBySedeOrigenIdAndEstado(sedeId: UUID, estado: EstadoPedido): List<Pedido>
    fun findAllBySedeOrigenIdAndEstadoOrderByHoraCreacionDesc(sedeId: UUID, estado: EstadoPedido): List<Pedido>
    fun findAllBySedeOrigenIdAndEstadoIn(sedeId: UUID, estados: Collection<EstadoPedido>): List<Pedido>
    @EntityGraph(attributePaths = ["mesa", "mozo"])
    fun findAllBySedeOrigenIdAndEstadoInAndTipoIn(
        sedeId: UUID,
        estados: Collection<EstadoPedido>,
        tipos: Collection<TipoPedido>,
        sort: Sort
    ): List<Pedido>
    fun findAllBySedeOrigenIdAndEstadoAndAnuladoEnBetweenOrderByAnuladoEnDesc(
        sedeId: UUID,
        estado: EstadoPedido,
        desde: LocalDateTime,
        hasta: LocalDateTime
    ): List<Pedido>
    fun findFirstByMesaIdAndEstadoInOrderByHoraCreacionDesc(mesaId: UUID, estados: Collection<EstadoPedido>): Pedido?
    fun findAllByEstadoInAndHoraCreacionBetween(estados: Collection<EstadoPedido>, inicio: LocalDateTime, fin: LocalDateTime): List<Pedido>
    fun findAllBySedeOrigenIdAndEstadoInAndHoraCreacionBetween(sedeId: UUID, estados: Collection<EstadoPedido>, inicio: LocalDateTime, fin: LocalDateTime): List<Pedido>

    @Query("""
        SELECT p FROM Pedido p 
        WHERE p.sedeOrigen.id = :sedeId 
        AND p.estado IN ('PENDIENTE', 'ENTREGADO')
        ORDER BY p.horaCreacion DESC
    """)
    fun findPedidosActivosBySede(sedeId: UUID): List<Pedido>

    @Query("""
        SELECT p FROM Pedido p 
        WHERE p.horaCreacion BETWEEN :inicio AND :fin
        AND (:sedeId IS NULL OR p.sedeOrigen.id = :sedeId)
        ORDER BY p.horaCreacion DESC
    """)
    fun findByFechaRange(inicio: LocalDateTime, fin: LocalDateTime, sedeId: UUID?): List<Pedido>

    // ═══════════════════════════════════════════════════════
    // DASHBOARD QUERIES
    // ═══════════════════════════════════════════════════════

    /**
     * Obtiene KPIs de pedidos: ventas totales, cantidad de órdenes y ticket promedio
     * Solo cuenta pedidos en estado PAGADO
     */
    @Query(value = """
        SELECT 
            COALESCE(SUM(p.total), 0) as ventas,
            COUNT(DISTINCT p.id) as ordenes,
            COALESCE(AVG(p.total), 0) as ticketPromedio
        FROM pedidos p
        WHERE p.hora_creacion BETWEEN :inicio AND :fin
        AND (:sedeId IS NULL OR p.sede_origen_id = :sedeId)
        AND p.estado = 'PAGADO'
    """, nativeQuery = true)
    fun getKpisPedidos(
        sedeId: UUID?,
        inicio: LocalDateTime,
        fin: LocalDateTime
    ): KpiPedidoProjection

    /**
     * Obtiene ventas por hora para un día específico
     */
    @Query(value = """
        SELECT 
            EXTRACT(HOUR FROM p.hora_creacion)::int as hora,
            COALESCE(SUM(p.total), 0) as ventas,
            COUNT(DISTINCT p.id) as pedidos
        FROM pedidos p
        WHERE DATE(p.hora_creacion) = :fecha
        AND (:sedeId IS NULL OR p.sede_origen_id = :sedeId)
        AND p.estado = 'PAGADO'
        GROUP BY EXTRACT(HOUR FROM p.hora_creacion)
        ORDER BY hora
    """, nativeQuery = true)
    fun getVentasPorHora(
        sedeId: UUID?,
        fecha: LocalDate
    ): List<VentaHoraProjection>

    @Query(value = """
        SELECT 
            EXTRACT(HOUR FROM p.hora_creacion)::int as hora,
            COALESCE(SUM(p.total), 0) as ventas,
            COUNT(DISTINCT p.id) as pedidos
        FROM pedidos p
        WHERE p.hora_creacion BETWEEN :inicio AND :fin
        AND (:sedeId IS NULL OR p.sede_origen_id = :sedeId)
        AND p.estado = 'PAGADO'
        GROUP BY EXTRACT(HOUR FROM p.hora_creacion)
        ORDER BY hora
    """, nativeQuery = true)
    fun getVentasPorHoraEnRango(
        sedeId: UUID?,
        inicio: LocalDateTime,
        fin: LocalDateTime
    ): List<VentaHoraProjection>

    /**
     * Obtiene el ranking de mozos por ventas
     */
    @Query(value = """
        SELECT 
            p.mozo_id as mozoId,
            CONCAT(u.nombres, ' ', u.apellidos) as nombre,
            SUBSTRING(u.nombres FROM 1 FOR 1) as inicialNombre,
            SUBSTRING(u.apellidos FROM 1 FOR 1) as inicialApellido,
            COALESCE(SUM(p.total), 0) as ventas,
            COUNT(DISTINCT p.id) as pedidos
        FROM pedidos p
        JOIN usuarios u ON p.mozo_id = u.id
        WHERE p.hora_creacion BETWEEN :inicio AND :fin
        AND (:sedeId IS NULL OR p.sede_origen_id = :sedeId)
        AND p.estado = 'PAGADO'
        GROUP BY p.mozo_id, u.nombres, u.apellidos
        ORDER BY ventas DESC
    """, nativeQuery = true)
    fun getTopMozos(
        sedeId: UUID?,
        inicio: LocalDateTime,
        fin: LocalDateTime,
        pageable: Pageable
    ): List<TopMozoProjection>

    /**
     * Obtiene la distribución de tipos de pedido
     */
    @Query(value = """
        SELECT 
            p.tipo as tipo,
            COUNT(*) as cantidad
        FROM pedidos p
        WHERE p.hora_creacion BETWEEN :inicio AND :fin
        AND (:sedeId IS NULL OR p.sede_origen_id = :sedeId)
        AND p.estado = 'PAGADO'
        GROUP BY p.tipo
    """, nativeQuery = true)
    fun getTiposPedido(
        sedeId: UUID?,
        inicio: LocalDateTime,
        fin: LocalDateTime
    ): List<TipoPedidoCountProjection>

    /**
     * Obtiene datos históricos de ventas por hora y día para el heatmap
     */
    @Query(value = """
        SELECT 
            EXTRACT(DOW FROM p.hora_creacion)::int as diaSemana,
            EXTRACT(HOUR FROM p.hora_creacion)::int as hora,
            COUNT(DISTINCT p.id) as cantidadPedidos
        FROM pedidos p
        WHERE p.hora_creacion BETWEEN :inicio AND :fin
        AND (:sedeId IS NULL OR p.sede_origen_id = :sedeId)
        AND p.estado = 'PAGADO'
        GROUP BY EXTRACT(DOW FROM p.hora_creacion), EXTRACT(HOUR FROM p.hora_creacion)
        ORDER BY diaSemana, hora
    """, nativeQuery = true)
    fun getVentasPorDiaYHora(
        sedeId: UUID?,
        inicio: LocalDateTime,
        fin: LocalDateTime
    ): List<Array<Any>>

    /**
     * Obtiene pedidos del historial diario filtrados por tipo y estado
     * Para el timeline de historial en el frontend
     *
     * Nota: Si tipos o estados son null o vacíos, no se aplica ese filtro
     */
    @EntityGraph(attributePaths = ["mesa", "mozo"])
    fun findAllBySedeOrigenIdAndHoraCreacionBetweenOrderByHoraCreacionDesc(
        sedeId: UUID,
        inicio: LocalDateTime,
        fin: LocalDateTime
    ): List<Pedido>

    @EntityGraph(attributePaths = ["mesa", "mozo"])
    fun findAllBySedeOrigenIdAndTipoInAndHoraCreacionBetweenOrderByHoraCreacionDesc(
        sedeId: UUID,
        tipos: Collection<Pedido.TipoPedido>,
        inicio: LocalDateTime,
        fin: LocalDateTime
    ): List<Pedido>

    @EntityGraph(attributePaths = ["mesa", "mozo"])
    fun findAllBySedeOrigenIdAndEstadoInAndHoraCreacionBetweenOrderByHoraCreacionDesc(
        sedeId: UUID,
        estados: Collection<Pedido.EstadoPedido>,
        inicio: LocalDateTime,
        fin: LocalDateTime
    ): List<Pedido>

    @EntityGraph(attributePaths = ["mesa", "mozo"])
    fun findAllBySedeOrigenIdAndTipoInAndEstadoInAndHoraCreacionBetweenOrderByHoraCreacionDesc(
        sedeId: UUID,
        tipos: Collection<Pedido.TipoPedido>,
        estados: Collection<Pedido.EstadoPedido>,
        inicio: LocalDateTime,
        fin: LocalDateTime
    ): List<Pedido>
}
