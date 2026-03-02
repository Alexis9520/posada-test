package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.Producto
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.stereotype.Repository
import java.util.*

@Repository
interface ProductoRepository : JpaRepository<Producto, UUID> {
    fun findAllByActivoTrue(): List<Producto>
    fun findAllByActivoTrueAndSedeCocinaId(sedeCocinaId: UUID): List<Producto>
    fun findByCodigo(codigo: String): Producto?
    fun existsByCodigo(codigo: String): Boolean
    fun existsByNombre(nombre: String): Boolean
    fun findAllByCodigoIn(codigos: Collection<String>): List<Producto>
    fun findAllByNombreIn(nombres: Collection<String>): List<Producto>
    fun findAllByActivoFalse(): List<Producto>

    @Query(
        value = """
            SELECT * FROM productos p 
            WHERE (:activo IS NULL OR p.activo = :activo)
            AND (:nombre IS NULL OR p.nombre ILIKE CONCAT('%', CAST(:nombre AS text), '%')) 
            AND (:categoria IS NULL OR p.categoria = :categoria) 
            AND (:tipo IS NULL OR p.tipo = :tipo)
            AND (:sedeCocinaId IS NULL OR p.sede_cocina_id = CAST(:sedeCocinaId AS uuid))
            ORDER BY p.nombre
        """,
        countQuery = """
            SELECT COUNT(*) FROM productos p 
            WHERE (:activo IS NULL OR p.activo = :activo)
            AND (:nombre IS NULL OR p.nombre ILIKE CONCAT('%', CAST(:nombre AS text), '%')) 
            AND (:categoria IS NULL OR p.categoria = :categoria) 
            AND (:tipo IS NULL OR p.tipo = :tipo)
            AND (:sedeCocinaId IS NULL OR p.sede_cocina_id = CAST(:sedeCocinaId AS uuid))
        """,
        nativeQuery = true
    )
    fun search(
        nombre: String?,
        categoria: String?,
        tipo: String?,
        sedeCocinaId: UUID?,
        activo: Boolean?,
        pageable: Pageable
    ): Page<Producto>

    @Query(
        value = """
            SELECT p.categoria AS categoria, p.activo AS activo, COUNT(*) AS cantidad
            FROM productos p
            WHERE (:nombre IS NULL OR p.nombre ILIKE CONCAT('%', CAST(:nombre AS text), '%'))
            AND (:tipo IS NULL OR p.tipo = :tipo)
            AND (:sedeCocinaId IS NULL OR p.sede_cocina_id = CAST(:sedeCocinaId AS uuid))
            AND (:activo IS NULL OR p.activo = :activo)
            GROUP BY p.categoria, p.activo
        """,
        nativeQuery = true
    )
    fun countResumenPorCategoria(
        nombre: String?,
        tipo: String?,
        sedeCocinaId: UUID?,
        activo: Boolean?
    ): List<Array<Any>>
}
