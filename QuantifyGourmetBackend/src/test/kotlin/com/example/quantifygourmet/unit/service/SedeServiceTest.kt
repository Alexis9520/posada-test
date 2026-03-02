package com.example.quantifygourmet.unit.service

import com.example.quantifygourmet.dto.request.CreateSedeRequest
import com.example.quantifygourmet.entity.Sede
import com.example.quantifygourmet.exception.ResourceAlreadyExistsException
import com.example.quantifygourmet.exception.ResourceNotFoundException
import com.example.quantifygourmet.repository.SedeRepository
import com.example.quantifygourmet.service.SedeService
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import java.util.*

class SedeServiceTest {

    private lateinit var sedeRepository: SedeRepository
    private lateinit var sedeService: SedeService

    @BeforeEach
    fun setUp() {
        sedeRepository = mockk()
        sedeService = SedeService(sedeRepository)
    }

    @Test
    fun `findAll should return only active sedes`() {
        // Given
        val sedes = listOf(
            Sede("Pollería Principal", Sede.TipoSede.POLLERIA).apply { id = UUID.randomUUID() },
            Sede("Restaurante Sala", Sede.TipoSede.RESTAURANTE).apply { id = UUID.randomUUID() }
        )
        every { sedeRepository.findAllByActivoTrue() } returns sedes

        // When
        val result = sedeService.findAll()

        // Then
        assertEquals(2, result.size)
        assertEquals("Pollería Principal", result[0].nombre)
        assertEquals("Restaurante Sala", result[1].nombre)
        verify { sedeRepository.findAllByActivoTrue() }
    }

    @Test
    fun `findById should return sede when exists and active`() {
        // Given
        val id = UUID.randomUUID()
        val sede = Sede("Pollería Principal", Sede.TipoSede.POLLERIA).apply { 
            this.id = id 
        }
        every { sedeRepository.findByActivoTrueAndId(id) } returns sede

        // When
        val result = sedeService.findById(id)

        // Then
        assertEquals(id, result.id)
        assertEquals("Pollería Principal", result.nombre)
        verify { sedeRepository.findByActivoTrueAndId(id) }
    }

    @Test
    fun `findById should throw ResourceNotFoundException when sede not found`() {
        // Given
        val id = UUID.randomUUID()
        every { sedeRepository.findByActivoTrueAndId(id) } returns null

        // When / Then
        assertThrows<ResourceNotFoundException> {
            sedeService.findById(id)
        }
        verify { sedeRepository.findByActivoTrueAndId(id) }
    }

    @Test
    fun `create should save new sede when nombre is unique`() {
        // Given
        val request = CreateSedeRequest(
            nombre = "Nueva Sede",
            tipo = "POLLERIA",
            direccion = "Av. Principal 123",
            telefono = "01-2345678"
        )
        val savedSede = Sede(request.nombre, Sede.TipoSede.POLLERIA).apply {
            id = UUID.randomUUID()
            direccion = request.direccion
            telefono = request.telefono
        }
        every { sedeRepository.findAll() } returns emptyList()
        every { sedeRepository.save(any()) } returns savedSede

        // When
        val result = sedeService.create(request)

        // Then
        assertEquals(request.nombre, result.nombre)
        assertEquals(request.tipo, result.tipo)
        verify { sedeRepository.save(any()) }
    }

    @Test
    fun `create should throw ResourceAlreadyExistsException when nombre exists`() {
        // Given
        val request = CreateSedeRequest(
            nombre = "Pollería Principal",
            tipo = "POLLERIA"
        )
        val existingSede = Sede("Pollería Principal", Sede.TipoSede.POLLERIA).apply {
            id = UUID.randomUUID()
            activo = true
        }
        every { sedeRepository.findAll() } returns listOf(existingSede)

        // When / Then
        assertThrows<ResourceAlreadyExistsException> {
            sedeService.create(request)
        }
    }

    @Test
    fun `update should modify existing sede`() {
        // Given
        val id = UUID.randomUUID()
        val existingSede = Sede("Sede Vieja", Sede.TipoSede.POLLERIA).apply { 
            this.id = id 
            activo = true
        }
        val request = CreateSedeRequest(
            nombre = "Sede Actualizada",
            tipo = "RESTAURANTE",
            direccion = "Nueva dirección"
        )
        val updatedSede = Sede(request.nombre, Sede.TipoSede.RESTAURANTE).apply {
            this.id = id
            direccion = request.direccion
        }
        every { sedeRepository.findByActivoTrueAndId(id) } returns existingSede
        every { sedeRepository.findAll() } returns listOf(existingSede)
        every { sedeRepository.save(any()) } returns updatedSede

        // When
        val result = sedeService.update(id, request)

        // Then
        assertEquals(request.nombre, result.nombre)
        assertEquals(request.tipo, result.tipo)
        verify { sedeRepository.save(any()) }
    }

    @Test
    fun `delete should set activo to false`() {
        // Given
        val id = UUID.randomUUID()
        val sede = Sede("Sede a Eliminar", Sede.TipoSede.POLLERIA).apply { 
            this.id = id 
            activo = true
        }
        every { sedeRepository.findByActivoTrueAndId(id) } returns sede
        every { sedeRepository.save(any()) } returns sede.apply { activo = false }

        // When
        sedeService.delete(id)

        // Then
        verify { sedeRepository.save(match { !it.activo }) }
    }
}
