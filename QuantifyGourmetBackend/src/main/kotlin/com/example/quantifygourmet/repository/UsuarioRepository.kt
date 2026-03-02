package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.Usuario
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.*

@Repository
interface UsuarioRepository : JpaRepository<Usuario, UUID> {
    fun findByDni(dni: String): Usuario?
    fun findByDniAndActivoTrue(dni: String): Usuario?
    fun findAllByActivoTrue(): List<Usuario>
    fun findAllByEstadoCuenta(estadoCuenta: Usuario.EstadoCuenta): List<Usuario>
    fun findAllBySedeId(sedeId: UUID): List<Usuario>
    fun existsByDni(dni: String): Boolean
}
