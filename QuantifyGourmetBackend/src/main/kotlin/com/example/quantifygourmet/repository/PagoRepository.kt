package com.example.quantifygourmet.repository

import com.example.quantifygourmet.dto.response.MetodoPagoProjection
import com.example.quantifygourmet.entity.Pago
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.stereotype.Repository
import java.time.LocalDateTime
import java.util.*

@Repository
interface PagoRepository : JpaRepository<Pago, UUID> {
    fun findAllByCajaSesionId(cajaSesionId: UUID): List<Pago>
    fun findAllByPedidoId(pedidoId: UUID): List<Pago>
    fun findAllByPedidoIdIn(pedidoIds: Collection<UUID>): List<Pago>
    fun findAllByOperacionPagoId(operacionPagoId: UUID): List<Pago>

    /**
     * Obtiene la distribución de métodos de pago
     */
    @Query(value = """
        SELECT 
            pa.metodo_pago as metodo,
            COALESCE(SUM(pa.monto), 0) as monto,
            COUNT(*) as cantidad
        FROM pagos pa
        JOIN caja_sesiones cs ON pa.caja_sesion_id = cs.id
        WHERE pa.fecha_pago BETWEEN :inicio AND :fin
        AND (:sedeId IS NULL OR cs.sede_id = :sedeId)
        AND pa.estado = 'COMPLETADO'
        GROUP BY pa.metodo_pago
    """, nativeQuery = true)
    fun getMetodosPago(
        sedeId: UUID?,
        inicio: LocalDateTime,
        fin: LocalDateTime
    ): List<MetodoPagoProjection>
}
