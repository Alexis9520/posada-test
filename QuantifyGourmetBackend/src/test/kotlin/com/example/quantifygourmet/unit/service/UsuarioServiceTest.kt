package com.example.quantifygourmet.unit.service

import com.example.quantifygourmet.dto.request.CreateUsuarioRequest
import com.example.quantifygourmet.dto.request.UpdateUsuarioRequest
import com.example.quantifygourmet.entity.Sede
import com.example.quantifygourmet.entity.Usuario
import com.example.quantifygourmet.exception.ResourceAlreadyExistsException
import com.example.quantifygourmet.exception.ResourceNotFoundException
import com.example.quantifygourmet.repository.SedeRepository
import com.example.quantifygourmet.repository.UsuarioRepository
import com.example.quantifygourmet.security.SecurityUtils
import com.example.quantifygourmet.service.UsuarioService
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.security.crypto.password.PasswordEncoder
import java.util.Optional
import java.util.UUID

class UsuarioServiceTest {

    private lateinit var usuarioRepository: UsuarioRepository
    private lateinit var sedeRepository: SedeRepository
    private lateinit var passwordEncoder: PasswordEncoder
    private lateinit var securityUtils: SecurityUtils
    private lateinit var usuarioService: UsuarioService

    @BeforeEach
    fun setUp() {
        usuarioRepository = mockk()
        sedeRepository = mockk()
        passwordEncoder = mockk()
        securityUtils = mockk()
        usuarioService = UsuarioService(usuarioRepository, sedeRepository, passwordEncoder, securityUtils)
    }

    @Test
    fun `findAll should return only active users`() {
        val usuarios = listOf(
            Usuario("12345678", "hash", "Juan", "Perez", Usuario.RolUsuario.MOZO),
            Usuario("87654321", "hash", "Maria", "Lopez", Usuario.RolUsuario.CAJA)
        )
        every { usuarioRepository.findAllByActivoTrue() } returns usuarios

        val result = usuarioService.findAll()

        assertEquals(2, result.size)
        assertEquals("Juan", result[0].nombres)
        assertEquals("Maria", result[1].nombres)
        verify { usuarioRepository.findAllByActivoTrue() }
    }

    @Test
    fun `create should save new user with encoded password`() {
        val request = CreateUsuarioRequest(
            dni = "12345678",
            password = "password123",
            nombres = "Nuevo",
            apellidos = "Usuario",
            rol = "MOZO",
            sedeId = null
        )

        every { usuarioRepository.existsByDni(request.dni) } returns false
        every { passwordEncoder.encode(request.password) } returns "encodedPassword"
        every { usuarioRepository.save(any()) } answers { firstArg() }

        val result = usuarioService.create(request)

        assertEquals(request.dni, result.dni)
        assertEquals(request.nombres, result.nombres)
        assertEquals(request.apellidos, result.apellidos)
        assertEquals(request.rol, result.rol)
        verify { passwordEncoder.encode(request.password) }
        verify { usuarioRepository.save(any()) }
    }

    @Test
    fun `create should throw ResourceAlreadyExistsException when dni exists`() {
        val request = CreateUsuarioRequest(
            dni = "12345678",
            password = "password123",
            nombres = "Usuario",
            apellidos = "Existente",
            rol = "MOZO"
        )
        every { usuarioRepository.existsByDni(request.dni) } returns true

        assertThrows<ResourceAlreadyExistsException> {
            usuarioService.create(request)
        }
    }

    @Test
    fun `create should assign sede when sedeId is provided`() {
        val sedeId = UUID.randomUUID()
        val sede = Sede("Polleria Principal", Sede.TipoSede.POLLERIA).apply { id = sedeId }
        val request = CreateUsuarioRequest(
            dni = "12345678",
            password = "password123",
            nombres = "Usuario",
            apellidos = "Con Sede",
            rol = "MOZO",
            sedeId = sedeId
        )

        every { usuarioRepository.existsByDni(request.dni) } returns false
        every { sedeRepository.findByActivoTrueAndId(sedeId) } returns sede
        every { passwordEncoder.encode(any()) } returns "encoded"
        every { usuarioRepository.save(any()) } answers { firstArg() }

        val result = usuarioService.create(request)

        assertEquals(sedeId, result.sedeId)
        assertEquals("Polleria Principal", result.sedeNombre)
    }

    @Test
    fun `create should throw ResourceNotFoundException when sede not found`() {
        val sedeId = UUID.randomUUID()
        val request = CreateUsuarioRequest(
            dni = "12345678",
            password = "password123",
            nombres = "Usuario",
            apellidos = "Sin Sede",
            rol = "MOZO",
            sedeId = sedeId
        )

        every { usuarioRepository.existsByDni(request.dni) } returns false
        every { sedeRepository.findByActivoTrueAndId(sedeId) } returns null

        assertThrows<ResourceNotFoundException> {
            usuarioService.create(request)
        }
    }

    @Test
    fun `update should modify user data without changing password when blank`() {
        val id = UUID.randomUUID()
        val existingUser = Usuario("12345678", "hash", "Viejo", "Nombre", Usuario.RolUsuario.MOZO).apply {
            this.id = id
            activo = true
        }
        val request = UpdateUsuarioRequest(
            nombres = "Nuevo",
            apellidos = "Nombre",
            password = "",
            rol = "CAJA",
            sedeId = null
        )

        every { usuarioRepository.findById(id) } returns Optional.of(existingUser)
        every { usuarioRepository.save(any()) } answers { firstArg() }

        val result = usuarioService.update(id, request)

        assertEquals("Nuevo", result.nombres)
        assertEquals("Nombre", result.apellidos)
        assertEquals("CAJA", result.rol)
        verify(exactly = 0) { passwordEncoder.encode(any()) }
    }

    @Test
    fun `delete should move account to INACTIVO`() {
        val id = UUID.randomUUID()
        val usuario = Usuario("12345678", "hash", "Nombre", "Apellido", Usuario.RolUsuario.MOZO).apply {
            this.id = id
            activo = true
            estadoCuenta = Usuario.EstadoCuenta.ACTIVO
        }

        every { usuarioRepository.findById(id) } returns Optional.of(usuario)
        every { securityUtils.getCurrentUserId() } returns null
        every { usuarioRepository.save(any()) } answers { firstArg() }

        usuarioService.delete(id)

        verify {
            usuarioRepository.save(match {
                it.estadoCuenta == Usuario.EstadoCuenta.INACTIVO && !it.activo
            })
        }
    }
}
