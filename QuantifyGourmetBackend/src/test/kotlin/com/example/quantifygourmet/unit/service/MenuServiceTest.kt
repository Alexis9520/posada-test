package com.example.quantifygourmet.unit.service

import com.example.quantifygourmet.dto.request.CreateMenuRequest
import com.example.quantifygourmet.entity.Menu
import com.example.quantifygourmet.entity.Sede
import com.example.quantifygourmet.entity.Usuario
import com.example.quantifygourmet.repository.*
import com.example.quantifygourmet.security.SecurityUtils
import com.example.quantifygourmet.service.MenuService
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Test
import java.time.Clock
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneOffset
import java.util.*

class MenuServiceTest {

    private val menuRepository = mockk<MenuRepository>()
    private val menuItemRepository = mockk<MenuItemRepository>()
    private val menuPlantillaRepository = mockk<MenuPlantillaRepository>()
    private val menuPlantillaItemRepository = mockk<MenuPlantillaItemRepository>()
    private val sedeRepository = mockk<SedeRepository>()
    private val productoRepository = mockk<ProductoRepository>()
    private val usuarioRepository = mockk<UsuarioRepository>()
    private val historicoPrecioMenuItemRepository = mockk<HistoricoPrecioMenuItemRepository>()
    private val securityUtils = mockk<SecurityUtils>()
    private val clock = Clock.fixed(Instant.parse("2026-01-10T12:00:00Z"), ZoneOffset.UTC)

    private val menuService = MenuService(
        menuRepository,
        menuItemRepository,
        menuPlantillaRepository,
        menuPlantillaItemRepository,
        sedeRepository,
        productoRepository,
        usuarioRepository,
        historicoPrecioMenuItemRepository,
        securityUtils,
        clock
    )

    @Test
    fun `create should save menu when request is valid`() {
        // Arrange
        val sedeId = UUID.randomUUID()
        val userId = UUID.randomUUID()
        val sede = Sede().apply { id = sedeId; nombre = "Sede Test"; tipo = Sede.TipoSede.RESTAURANTE }
        val usuario = Usuario().apply {
            id = userId
            dni = "12345678"
            passwordHash = "hash"
            nombres = "Admin"
            apellidos = "Sistema"
            rol = Usuario.RolUsuario.ADMIN_SISTEMA
        }
        
        val request = CreateMenuRequest(
            sedeId = sedeId,
            nombre = "Menu Diario",
            fechaInicio = LocalDate.now(),
            horaInicio = LocalTime.of(12, 0),
            horaFin = LocalTime.of(15, 0)
        )

        every { sedeRepository.findById(sedeId) } returns Optional.of(sede)
        every { securityUtils.getCurrentUserId() } returns userId
        every { usuarioRepository.findById(userId) } returns Optional.of(usuario)
        every { menuRepository.findBySedeAndFecha(sedeId, any()) } returns emptyList()
        every { menuRepository.save(any()) } answers { firstArg() }
        every { menuItemRepository.findAllByMenuIdOrderByOrdenVisualAsc(any()) } returns emptyList()

        // Act
        val result = menuService.create(request)

        // Assert
        assertNotNull(result)
        assertEquals("Menu Diario", result.nombre)
        assertEquals("BORRADOR", result.estado)
        verify(exactly = 1) { menuRepository.save(any()) }
    }

    @Test
    fun `findMenuActivo should return active menu for current time`() {
        // Arrange
        val sedeId = UUID.randomUUID()
        val menu = Menu().apply { 
            id = UUID.randomUUID()
            nombre = "Menu Activo"
            sede = Sede().apply { id = sedeId }
            fechaInicio = LocalDate.now()
            horaInicio = LocalTime.MIN
            horaFin = LocalTime.MAX
            tipo = Menu.TipoMenu.DIARIO
            estado = Menu.EstadoMenu.ACTIVO
            esDefault = false
            creadoPor = Usuario().apply { id = UUID.randomUUID() } 
        }

        every { menuRepository.findMenuActivo(sedeId, any(), any()) } returns menu
        every { menuRepository.findAllByEstado(Menu.EstadoMenu.ACTIVO) } returns emptyList()
        every { menuItemRepository.findAllByMenuIdOrderByOrdenVisualAsc(menu.id) } returns emptyList()

        // Act
        val result = menuService.findMenuActivo(sedeId)

        // Assert
        assertNotNull(result)
        assertEquals("Menu Activo", result?.nombre)
    }
}
