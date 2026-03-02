package com.example.quantifygourmet.unit.service

import com.example.quantifygourmet.dto.request.AddPedidoItemsRequest
import com.example.quantifygourmet.dto.request.AnularPedidoItemRequest
import com.example.quantifygourmet.dto.request.CreatePedidoItemRequest
import com.example.quantifygourmet.dto.request.CreatePedidoItemImprovisadoRequest
import com.example.quantifygourmet.dto.request.CreatePedidoRequest
import com.example.quantifygourmet.dto.request.PedidoItemExtraRequest
import com.example.quantifygourmet.dto.request.AnularPedidoRequest
import com.example.quantifygourmet.dto.request.EditPedidoRequest
import com.example.quantifygourmet.dto.websocket.TipoEventoPedidoOperativo
import com.example.quantifygourmet.entity.Menu
import com.example.quantifygourmet.entity.MenuItem
import com.example.quantifygourmet.entity.Pedido
import com.example.quantifygourmet.entity.PedidoDetalle
import com.example.quantifygourmet.entity.Producto
import com.example.quantifygourmet.entity.Sede
import com.example.quantifygourmet.entity.Usuario
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.repository.MenuItemRepository
import com.example.quantifygourmet.repository.MenuRepository
import com.example.quantifygourmet.repository.MesaRepository
import com.example.quantifygourmet.repository.PagoDetalleItemRepository
import com.example.quantifygourmet.repository.PagoRepository
import com.example.quantifygourmet.repository.PedidoDetalleRepository
import com.example.quantifygourmet.repository.PedidoRepository
import com.example.quantifygourmet.repository.ProductoRepository
import com.example.quantifygourmet.repository.SedeRepository
import com.example.quantifygourmet.repository.UsuarioRepository
import com.example.quantifygourmet.security.SecurityUtils
import com.example.quantifygourmet.service.PedidoService
import com.example.quantifygourmet.service.WebSocketService
import io.mockk.every
import io.mockk.mockk
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import java.math.BigDecimal
import java.time.Clock
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneOffset
import java.util.Optional
import java.util.UUID

class PedidoServiceTest {

    private lateinit var pedidoRepository: PedidoRepository
    private lateinit var pedidoDetalleRepository: PedidoDetalleRepository
    private lateinit var pagoRepository: PagoRepository
    private lateinit var pagoDetalleItemRepository: PagoDetalleItemRepository
    private lateinit var sedeRepository: SedeRepository
    private lateinit var mesaRepository: MesaRepository
    private lateinit var usuarioRepository: UsuarioRepository
    private lateinit var productoRepository: ProductoRepository
    private lateinit var menuRepository: MenuRepository
    private lateinit var menuItemRepository: MenuItemRepository
    private lateinit var webSocketService: WebSocketService
    private lateinit var securityUtils: SecurityUtils
    private lateinit var pedidoService: PedidoService

    private val clock: Clock = Clock.fixed(Instant.parse("2026-02-28T12:00:00Z"), ZoneOffset.UTC)
    private lateinit var sedeOrigen: Sede
    private lateinit var mozo: Usuario

    private var savedItems: List<PedidoDetalle> = emptyList()

    @BeforeEach
    fun setUp() {
        pedidoRepository = mockk()
        pedidoDetalleRepository = mockk()
        pagoRepository = mockk()
        pagoDetalleItemRepository = mockk()
        sedeRepository = mockk()
        mesaRepository = mockk()
        usuarioRepository = mockk()
        productoRepository = mockk()
        menuRepository = mockk()
        menuItemRepository = mockk()
        webSocketService = mockk(relaxed = true)
        securityUtils = mockk()

        pedidoService = PedidoService(
            pedidoRepository = pedidoRepository,
            pedidoDetalleRepository = pedidoDetalleRepository,
            pagoRepository = pagoRepository,
            pagoDetalleItemRepository = pagoDetalleItemRepository,
            sedeRepository = sedeRepository,
            mesaRepository = mesaRepository,
            usuarioRepository = usuarioRepository,
            productoRepository = productoRepository,
            menuRepository = menuRepository,
            menuItemRepository = menuItemRepository,
            webSocketService = webSocketService,
            securityUtils = securityUtils,
            clock = clock
        )

        sedeOrigen = Sede(nombre = "Sede Centro", tipo = Sede.TipoSede.RESTAURANTE).apply {
            id = UUID.fromString("00000000-0000-0000-0000-000000000010")
            activo = true
        }
        mozo = Usuario(
            dni = "12345678",
            passwordHash = "hash",
            nombres = "Mozo",
            apellidos = "Prueba",
            rol = Usuario.RolUsuario.MOZO,
            sede = sedeOrigen
        ).apply {
            id = UUID.fromString("00000000-0000-0000-0000-000000000011")
            activo = true
        }

        savedItems = emptyList()

        every { sedeRepository.findByActivoTrueAndId(sedeOrigen.id) } returns sedeOrigen
        every { securityUtils.getCurrentUserId() } returns mozo.id
        every { usuarioRepository.findById(mozo.id) } returns Optional.of(mozo)
        every { pedidoRepository.save(any()) } answers { firstArg() }
        every { pedidoDetalleRepository.saveAll(any<Iterable<PedidoDetalle>>()) } answers {
            val nuevos = firstArg<Iterable<PedidoDetalle>>().toList()
            savedItems = savedItems + nuevos
            nuevos.toMutableList()
        }
        every { pedidoDetalleRepository.findAllByPedidoId(any()) } answers { savedItems }
        every { menuRepository.findMenuActivo(any(), any(), any()) } returns null
    }

    @Test
    fun `create should persist extras linked to parent item`() {
        val plato = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000101"),
            nombre = "Mostrito",
            precio = BigDecimal("10.00")
        )
        val extra = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000102"),
            nombre = "Tupper",
            precio = BigDecimal("2.00"),
            esExtraSugerible = true,
            categoria = Producto.CategoriaProducto.EXTRAS
        )
        mockProductos(plato, extra)

        val request = CreatePedidoRequest(
            tipo = Pedido.TipoPedido.LLEVAR.name,
            sedeOrigenId = sedeOrigen.id,
            items = listOf(
                CreatePedidoItemRequest(
                    productoId = plato.id,
                    tipo = PedidoDetalle.TipoConsumo.LLEVAR.name,
                    cantidad = 2,
                    extras = listOf(PedidoItemExtraRequest(productoId = extra.id, cantidad = 1))
                )
            )
        )

        val response = pedidoService.create(request)

        assertEquals(0, response.total.compareTo(BigDecimal("22.00")))
        assertEquals(2, response.items.size)

        val extraResponse = response.items.first { it.productoId == extra.id }
        assertNotNull(extraResponse.itemPadreId)
        assertEquals(PedidoDetalle.TipoConsumo.LLEVAR.name, extraResponse.tipo)
        verify { webSocketService.notificarPedidoOperativoActualizado(any(), TipoEventoPedidoOperativo.CREADO) }
    }

    @Test
    fun `addItems adenda should support extras only for new items`() {
        val pedido = crearPedido(tipo = Pedido.TipoPedido.MESA).apply {
            subtotal = BigDecimal("30.00")
            total = BigDecimal("30.00")
            estado = Pedido.EstadoPedido.PENDIENTE
        }
        val itemExistente = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Item previo",
            productoPrecio = BigDecimal("30.00"),
            cantidad = 1,
            subtotal = BigDecimal("30.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            esImprovisado = true,
            sedeCocina = sedeOrigen
        )
        savedItems = listOf(itemExistente)

        every { pedidoRepository.findById(pedido.id) } returns Optional.of(pedido)

        val plato = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000201"),
            nombre = "Pollo a la brasa",
            precio = BigDecimal("10.00")
        )
        val extra = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000202"),
            nombre = "Bolsa",
            precio = BigDecimal("2.00"),
            esExtraSugerible = true,
            categoria = Producto.CategoriaProducto.EXTRAS
        )
        mockProductos(plato, extra)

        val request = AddPedidoItemsRequest(
            items = listOf(
                CreatePedidoItemRequest(
                    productoId = plato.id,
                    tipo = PedidoDetalle.TipoConsumo.LLEVAR.name,
                    cantidad = 1,
                    extras = listOf(PedidoItemExtraRequest(productoId = extra.id, cantidad = 1))
                )
            ),
            notasAdenda = "Agregar empaque"
        )

        val response = pedidoService.addItems(pedido.id, request)

        assertEquals(0, response.total.compareTo(BigDecimal("42.00")))
        val extraResponse = response.items.first { it.productoId == extra.id }
        assertNotNull(extraResponse.itemPadreId)
        verify { webSocketService.notificarPedidoOperativoActualizado(any(), TipoEventoPedidoOperativo.ADENDA) }
    }

    @Test
    fun `anularItemPedido should cancel pending quantity and linked extras proportionally`() {
        val pedido = crearPedido(tipo = Pedido.TipoPedido.LLEVAR).apply {
            subtotal = BigDecimal("35.00")
            total = BigDecimal("35.00")
            estado = Pedido.EstadoPedido.PENDIENTE
        }
        every { pedidoRepository.findById(pedido.id) } returns Optional.of(pedido)

        val itemPadre = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Mostrito",
            productoPrecio = BigDecimal("10.00"),
            cantidad = 3,
            cantidadPagada = 1,
            subtotal = BigDecimal("30.00"),
            tipo = PedidoDetalle.TipoConsumo.LLEVAR,
            estadoCocina = PedidoDetalle.EstadoCocina.PENDIENTE,
            sedeCocina = sedeOrigen
        )
        val extraA = PedidoDetalle(
            pedido = pedido,
            producto = null,
            itemPadre = itemPadre,
            productoNombre = "Crema extra",
            productoPrecio = BigDecimal("2.00"),
            cantidad = 2,
            cantidadPagada = 0,
            subtotal = BigDecimal("4.00"),
            tipo = PedidoDetalle.TipoConsumo.LLEVAR,
            estadoCocina = PedidoDetalle.EstadoCocina.PENDIENTE,
            sedeCocina = sedeOrigen
        )
        val extraB = PedidoDetalle(
            pedido = pedido,
            producto = null,
            itemPadre = itemPadre,
            productoNombre = "Aji adicional",
            productoPrecio = BigDecimal("1.00"),
            cantidad = 1,
            cantidadPagada = 0,
            subtotal = BigDecimal("1.00"),
            tipo = PedidoDetalle.TipoConsumo.LLEVAR,
            estadoCocina = PedidoDetalle.EstadoCocina.PENDIENTE,
            sedeCocina = sedeOrigen
        )

        savedItems = listOf(itemPadre, extraA, extraB)

        val response = pedidoService.anularItemPedido(
            pedido.id,
            AnularPedidoItemRequest(
                itemId = itemPadre.id,
                cantidad = 1,
                motivo = "Error de digitacion"
            ),
            mozo.id
        )

        assertEquals(0, response.total.compareTo(BigDecimal("22.00")))
        val mostritoActivo = response.items.first { it.productoNombre == "Mostrito" && !it.anulado }
        val cremaActiva = response.items.first { it.productoNombre == "Crema extra" && !it.anulado }
        val ajiAnulado = response.items.first { it.productoNombre == "Aji adicional" && it.anulado }
        assertEquals(2, mostritoActivo.cantidad)
        assertEquals(1, cremaActiva.cantidad)
        assertEquals(1, ajiAnulado.cantidad)
        assertEquals(3, response.items.count { it.anulado })
    }

    @Test
    fun `anularItemPedido should reject delivered items`() {
        val pedido = crearPedido(tipo = Pedido.TipoPedido.MESA).apply {
            estado = Pedido.EstadoPedido.PENDIENTE
        }
        every { pedidoRepository.findById(pedido.id) } returns Optional.of(pedido)

        val itemEntregado = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Pollo a la brasa",
            productoPrecio = BigDecimal("24.00"),
            cantidad = 1,
            subtotal = BigDecimal("24.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            estadoCocina = PedidoDetalle.EstadoCocina.ENTREGADO,
            sedeCocina = sedeOrigen
        )
        savedItems = listOf(itemEntregado)

        val ex = assertThrows<BusinessException> {
            pedidoService.anularItemPedido(
                pedido.id,
                AnularPedidoItemRequest(
                    itemId = itemEntregado.id,
                    cantidad = 1,
                    motivo = "Cliente no lo desea"
                ),
                mozo.id
            )
        }

        assertTrue(ex.message?.contains("entregados") == true)
    }

    @Test
    fun `anularItemPedido should auto cancel order when no active items remain`() {
        val pedido = crearPedido(tipo = Pedido.TipoPedido.MESA).apply {
            estado = Pedido.EstadoPedido.PENDIENTE
            subtotal = BigDecimal("18.00")
            total = BigDecimal("18.00")
        }
        every { pedidoRepository.findById(pedido.id) } returns Optional.of(pedido)

        val item = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Caldo de gallina",
            productoPrecio = BigDecimal("18.00"),
            cantidad = 1,
            subtotal = BigDecimal("18.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            estadoCocina = PedidoDetalle.EstadoCocina.PENDIENTE,
            sedeCocina = sedeOrigen
        )
        savedItems = listOf(item)

        val response = pedidoService.anularItemPedido(
            pedido.id,
            AnularPedidoItemRequest(
                itemId = item.id,
                cantidad = 1,
                motivo = "Cliente cancela pedido"
            ),
            mozo.id
        )

        assertEquals(Pedido.EstadoPedido.ANULADO.name, response.estado)
        verify { webSocketService.notificarPedidoAnulado(any()) }
        verify { webSocketService.notificarPedidoOperativoActualizado(any(), TipoEventoPedidoOperativo.ANULADO) }
    }

    @Test
    fun `anularItemPedido should respect paid pending mix with heterogeneous extras`() {
        val pedido = crearPedido(tipo = Pedido.TipoPedido.LLEVAR).apply {
            subtotal = BigDecimal("41.00")
            total = BigDecimal("41.00")
            estado = Pedido.EstadoPedido.PENDIENTE
        }
        every { pedidoRepository.findById(pedido.id) } returns Optional.of(pedido)

        val itemPadre = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Combo Mostrito",
            productoPrecio = BigDecimal("10.00"),
            cantidad = 3,
            cantidadPagada = 1,
            subtotal = BigDecimal("30.00"),
            tipo = PedidoDetalle.TipoConsumo.LLEVAR,
            estadoCocina = PedidoDetalle.EstadoCocina.PENDIENTE,
            sedeCocina = sedeOrigen
        )
        val extraConPendienteLimitado = PedidoDetalle(
            pedido = pedido,
            producto = null,
            itemPadre = itemPadre,
            productoNombre = "Crema x2 pagada",
            productoPrecio = BigDecimal("2.00"),
            cantidad = 3,
            cantidadPagada = 2,
            subtotal = BigDecimal("6.00"),
            tipo = PedidoDetalle.TipoConsumo.LLEVAR,
            estadoCocina = PedidoDetalle.EstadoCocina.PENDIENTE,
            sedeCocina = sedeOrigen
        )
        val extraConPendienteAmplio = PedidoDetalle(
            pedido = pedido,
            producto = null,
            itemPadre = itemPadre,
            productoNombre = "Aji adicional",
            productoPrecio = BigDecimal("1.00"),
            cantidad = 5,
            cantidadPagada = 0,
            subtotal = BigDecimal("5.00"),
            tipo = PedidoDetalle.TipoConsumo.LLEVAR,
            estadoCocina = PedidoDetalle.EstadoCocina.PENDIENTE,
            sedeCocina = sedeOrigen
        )

        savedItems = listOf(itemPadre, extraConPendienteLimitado, extraConPendienteAmplio)

        val response = pedidoService.anularItemPedido(
            pedido.id,
            AnularPedidoItemRequest(
                itemId = itemPadre.id,
                cantidad = 2,
                motivo = "Cliente reduce cantidad"
            ),
            mozo.id
        )

        assertEquals(0, response.total.compareTo(BigDecimal("17.00")))
        assertEquals(1, response.items.first { it.productoNombre == "Combo Mostrito" && !it.anulado }.cantidad)
        assertEquals(2, response.items.first { it.productoNombre == "Crema x2 pagada" && !it.anulado }.cantidad)
        assertEquals(3, response.items.first { it.productoNombre == "Aji adicional" && !it.anulado }.cantidad)

        val cancelados = response.items.filter { it.anulado }
        assertEquals(3, cancelados.size)
        assertTrue(cancelados.any { it.productoNombre == "Combo Mostrito" && it.cantidad == 2 })
        assertTrue(cancelados.any { it.productoNombre == "Crema x2 pagada" && it.cantidad == 1 })
        assertTrue(cancelados.any { it.productoNombre == "Aji adicional" && it.cantidad == 2 })
    }

    @Test
    fun `anularItemPedido should cancel adenda item without affecting initial delivered item`() {
        val pedido = crearPedido(tipo = Pedido.TipoPedido.MESA).apply {
            subtotal = BigDecimal("34.00")
            total = BigDecimal("34.00")
            estado = Pedido.EstadoPedido.PENDIENTE
        }
        every { pedidoRepository.findById(pedido.id) } returns Optional.of(pedido)

        val itemInicialEntregado = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Mostrito inicial",
            productoPrecio = BigDecimal("20.00"),
            cantidad = 1,
            cantidadPagada = 0,
            subtotal = BigDecimal("20.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            estadoCocina = PedidoDetalle.EstadoCocina.ENTREGADO,
            sedeCocina = sedeOrigen
        ).apply {
            createdAt = LocalDateTime.of(2026, 2, 28, 12, 0, 0)
        }

        val itemAdenda = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Refresco adenda",
            productoPrecio = BigDecimal("7.00"),
            cantidad = 2,
            cantidadPagada = 0,
            subtotal = BigDecimal("14.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            estadoCocina = PedidoDetalle.EstadoCocina.PENDIENTE,
            sedeCocina = sedeOrigen
        ).apply {
            createdAt = LocalDateTime.of(2026, 2, 28, 12, 10, 0)
        }

        savedItems = listOf(itemInicialEntregado, itemAdenda)

        val response = pedidoService.anularItemPedido(
            pedido.id,
            AnularPedidoItemRequest(
                itemId = itemAdenda.id,
                cantidad = 2,
                motivo = "Cliente no desea bebida"
            ),
            mozo.id
        )

        assertEquals(Pedido.EstadoPedido.ENTREGADO.name, response.estado)
        assertEquals(0, response.total.compareTo(BigDecimal("20.00")))
        assertTrue(response.items.any { it.productoNombre == "Mostrito inicial" && !it.anulado && it.cantidad == 1 })
        assertTrue(response.items.any { it.productoNombre == "Refresco adenda" && it.anulado && it.cantidad == 2 })
        verify { webSocketService.notificarPedidoEntregado(any()) }
        verify { webSocketService.notificarPedidoOperativoActualizado(any(), TipoEventoPedidoOperativo.ACTUALIZADO) }
    }

    @Test
    fun `create should reject extra when product is not suggestible`() {
        val plato = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000301"),
            nombre = "Salchipapa",
            precio = BigDecimal("12.00")
        )
        val extraNoSugerible = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000302"),
            nombre = "Envase premium",
            precio = BigDecimal("3.00"),
            esExtraSugerible = false,
            categoria = Producto.CategoriaProducto.EXTRAS
        )
        mockProductos(plato, extraNoSugerible)

        val request = CreatePedidoRequest(
            tipo = Pedido.TipoPedido.DELIVERY.name,
            sedeOrigenId = sedeOrigen.id,
            items = listOf(
                CreatePedidoItemRequest(
                    productoId = plato.id,
                    tipo = PedidoDetalle.TipoConsumo.DELIVERY.name,
                    cantidad = 1,
                    extras = listOf(PedidoItemExtraRequest(productoId = extraNoSugerible.id, cantidad = 1))
                )
            )
        )

        val ex = assertThrows<BusinessException> {
            pedidoService.create(request)
        }

        assertTrue(ex.message?.contains("extra sugerible") == true)
    }

    @Test
    fun `create should use menu special price when available and fallback to base price`() {
        val pedido = crearPedido(tipo = Pedido.TipoPedido.LLEVAR)
        val menuActivo = Menu(
            sede = sedeOrigen,
            nombre = "Menu del dia",
            fechaInicio = java.time.LocalDate.of(2026, 2, 28),
            horaInicio = java.time.LocalTime.MIN,
            horaFin = java.time.LocalTime.MAX,
            estado = Menu.EstadoMenu.ACTIVO,
            creadoPor = mozo
        )

        val productoConEspecial = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000401"),
            nombre = "Hamburguesa",
            precio = BigDecimal("10.00")
        )
        val productoSinEspecial = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000402"),
            nombre = "Gaseosa",
            precio = BigDecimal("5.00")
        )
        mockProductos(productoConEspecial, productoSinEspecial)

        every { menuRepository.findMenuActivo(sedeOrigen.id, any(), any()) } returns menuActivo
        every {
            menuItemRepository.findByMenuIdAndProductoId(menuActivo.id, productoConEspecial.id)
        } returns MenuItem(menu = menuActivo, producto = productoConEspecial, precioEspecial = BigDecimal("8.00"))
        every {
            menuItemRepository.findByMenuIdAndProductoId(menuActivo.id, productoSinEspecial.id)
        } returns MenuItem(menu = menuActivo, producto = productoSinEspecial, precioEspecial = null)

        val request = CreatePedidoRequest(
            tipo = pedido.tipo.name,
            sedeOrigenId = sedeOrigen.id,
            items = listOf(
                CreatePedidoItemRequest(
                    productoId = productoConEspecial.id,
                    tipo = PedidoDetalle.TipoConsumo.LLEVAR.name,
                    cantidad = 1
                ),
                CreatePedidoItemRequest(
                    productoId = productoSinEspecial.id,
                    tipo = PedidoDetalle.TipoConsumo.LLEVAR.name,
                    cantidad = 1
                )
            )
        )

        val response = pedidoService.create(request)

        assertEquals(0, response.total.compareTo(BigDecimal("13.00")))
        val itemEspecial = response.items.first { it.productoId == productoConEspecial.id }
        val itemBase = response.items.first { it.productoId == productoSinEspecial.id }
        assertEquals(0, itemEspecial.productoPrecio.compareTo(BigDecimal("8.00")))
        assertEquals(0, itemBase.productoPrecio.compareTo(BigDecimal("5.00")))
    }

    @Test
    fun `create should allow global extra extras suggestible outside polleria menu`() {
        val sedePolleria = Sede(nombre = "Polleria Centro", tipo = Sede.TipoSede.POLLERIA).apply {
            id = UUID.fromString("00000000-0000-0000-0000-000000000701")
            activo = true
        }
        val menuActivo = Menu(
            sede = sedePolleria,
            nombre = "Menu Polleria",
            fechaInicio = java.time.LocalDate.of(2026, 2, 28),
            horaInicio = java.time.LocalTime.MIN,
            horaFin = java.time.LocalTime.MAX,
            estado = Menu.EstadoMenu.ACTIVO,
            creadoPor = mozo
        )

        val platoMenu = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000702"),
            nombre = "Pollo entero",
            precio = BigDecimal("55.00"),
            categoria = Producto.CategoriaProducto.POLLOS
        )
        val extraGlobal = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000703"),
            nombre = "Crema extra",
            precio = BigDecimal("1.50"),
            esExtraSugerible = true,
            categoria = Producto.CategoriaProducto.EXTRAS
        )
        mockProductos(platoMenu, extraGlobal)

        every { sedeRepository.findByActivoTrueAndId(sedePolleria.id) } returns sedePolleria
        every { menuRepository.findMenuActivo(sedePolleria.id, any(), any()) } returns menuActivo
        every { menuItemRepository.findByMenuIdAndProductoId(menuActivo.id, platoMenu.id) } returns MenuItem(
            menu = menuActivo,
            producto = platoMenu,
            precioEspecial = null,
            disponible = true
        )

        val request = CreatePedidoRequest(
            tipo = Pedido.TipoPedido.LLEVAR.name,
            sedeOrigenId = sedePolleria.id,
            items = listOf(
                CreatePedidoItemRequest(
                    productoId = platoMenu.id,
                    tipo = PedidoDetalle.TipoConsumo.LLEVAR.name,
                    cantidad = 1,
                    extras = listOf(PedidoItemExtraRequest(productoId = extraGlobal.id, cantidad = 2))
                )
            )
        )

        val response = pedidoService.create(request)

        assertEquals(0, response.total.compareTo(BigDecimal("58.00")))
        verify(atLeast = 1) { menuItemRepository.findByMenuIdAndProductoId(menuActivo.id, platoMenu.id) }
        verify(exactly = 0) { menuItemRepository.findByMenuIdAndProductoId(menuActivo.id, extraGlobal.id) }
    }

    @Test
    fun `create should allow improvised items for polleria origin`() {
        val sedePolleria = Sede(nombre = "Polleria Centro", tipo = Sede.TipoSede.POLLERIA).apply {
            id = UUID.fromString("00000000-0000-0000-0000-000000000771")
            activo = true
        }
        val menuActivo = Menu(
            sede = sedePolleria,
            nombre = "Menu Polleria",
            fechaInicio = java.time.LocalDate.of(2026, 2, 28),
            horaInicio = java.time.LocalTime.MIN,
            horaFin = java.time.LocalTime.MAX,
            estado = Menu.EstadoMenu.ACTIVO,
            creadoPor = mozo
        )

        every { sedeRepository.findByActivoTrueAndId(sedePolleria.id) } returns sedePolleria
        every { menuRepository.findMenuActivo(sedePolleria.id, any(), any()) } returns menuActivo

        val request = CreatePedidoRequest(
            tipo = Pedido.TipoPedido.LLEVAR.name,
            sedeOrigenId = sedePolleria.id,
            itemsImprovisados = listOf(
                CreatePedidoItemImprovisadoRequest(
                    descripcion = "Caldo especial fuera de carta",
                    precio = BigDecimal("18.00"),
                    tipo = PedidoDetalle.TipoConsumo.LLEVAR.name,
                    cantidad = 2,
                    sedeCocinaId = sedePolleria.id,
                    notas = "Sin picante"
                )
            )
        )

        val response = pedidoService.create(request)

        assertEquals(0, response.total.compareTo(BigDecimal("36.00")))
        assertEquals(1, response.items.size)
        assertTrue(response.items.first().esImprovisado)
        assertEquals(sedePolleria.id, response.items.first().sedeCocinaId)
    }

    @Test
    fun `create should fallback extra kitchen site to pedido sede origen when product kitchen is null`() {
        val plato = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000704"),
            nombre = "Broaster",
            precio = BigDecimal("20.00")
        )
        val extraSinSede = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000705"),
            nombre = "Mayonesa",
            precio = BigDecimal("1.00"),
            esExtraSugerible = true,
            categoria = Producto.CategoriaProducto.EXTRAS,
            sedeCocina = null
        )
        mockProductos(plato, extraSinSede)

        val request = CreatePedidoRequest(
            tipo = Pedido.TipoPedido.LLEVAR.name,
            sedeOrigenId = sedeOrigen.id,
            items = listOf(
                CreatePedidoItemRequest(
                    productoId = plato.id,
                    tipo = PedidoDetalle.TipoConsumo.LLEVAR.name,
                    cantidad = 1,
                    extras = listOf(PedidoItemExtraRequest(productoId = extraSinSede.id, cantidad = 1))
                )
            )
        )

        val response = pedidoService.create(request)

        val extraResponse = response.items.first { it.productoId == extraSinSede.id }
        assertEquals(sedeOrigen.id, extraResponse.sedeCocinaId)
        assertEquals(sedeOrigen.nombre, extraResponse.sedeCocinaNombre)
    }

    @Test
    fun `create should reject extra suggestible when category is not extras`() {
        val plato = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000706"),
            nombre = "Mostrito",
            precio = BigDecimal("18.00")
        )
        val extraInvalido = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000707"),
            nombre = "Salsa aji",
            precio = BigDecimal("1.00"),
            esExtraSugerible = true,
            categoria = Producto.CategoriaProducto.COMBOS
        )
        mockProductos(plato, extraInvalido)

        val request = CreatePedidoRequest(
            tipo = Pedido.TipoPedido.DELIVERY.name,
            sedeOrigenId = sedeOrigen.id,
            items = listOf(
                CreatePedidoItemRequest(
                    productoId = plato.id,
                    tipo = PedidoDetalle.TipoConsumo.DELIVERY.name,
                    cantidad = 1,
                    extras = listOf(PedidoItemExtraRequest(productoId = extraInvalido.id, cantidad = 1))
                )
            )
        )

        val ex = assertThrows<BusinessException> {
            pedidoService.create(request)
        }

        assertTrue(ex.message?.contains("categoria EXTRAS") == true)
    }

    @Test
    fun `create should use extra precio venta even when menu special price exists`() {
        val menuActivo = Menu(
            sede = sedeOrigen,
            nombre = "Menu del dia",
            fechaInicio = java.time.LocalDate.of(2026, 2, 28),
            horaInicio = java.time.LocalTime.MIN,
            horaFin = java.time.LocalTime.MAX,
            estado = Menu.EstadoMenu.ACTIVO,
            creadoPor = mozo
        )

        val plato = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000708"),
            nombre = "Hamburguesa",
            precio = BigDecimal("20.00")
        )
        val extra = crearProducto(
            id = UUID.fromString("00000000-0000-0000-0000-000000000709"),
            nombre = "Queso extra",
            precio = BigDecimal("4.00"),
            esExtraSugerible = true,
            categoria = Producto.CategoriaProducto.EXTRAS
        )
        mockProductos(plato, extra)

        every { menuRepository.findMenuActivo(sedeOrigen.id, any(), any()) } returns menuActivo
        every { menuItemRepository.findByMenuIdAndProductoId(menuActivo.id, plato.id) } returns MenuItem(
            menu = menuActivo,
            producto = plato,
            precioEspecial = BigDecimal("15.00"),
            disponible = true
        )
        every { menuItemRepository.findByMenuIdAndProductoId(menuActivo.id, extra.id) } returns MenuItem(
            menu = menuActivo,
            producto = extra,
            precioEspecial = BigDecimal("1.00"),
            disponible = true
        )

        val request = CreatePedidoRequest(
            tipo = Pedido.TipoPedido.LLEVAR.name,
            sedeOrigenId = sedeOrigen.id,
            items = listOf(
                CreatePedidoItemRequest(
                    productoId = plato.id,
                    tipo = PedidoDetalle.TipoConsumo.LLEVAR.name,
                    cantidad = 1,
                    extras = listOf(PedidoItemExtraRequest(productoId = extra.id, cantidad = 1))
                )
            )
        )

        val response = pedidoService.create(request)

        val itemBase = response.items.first { it.productoId == plato.id }
        val itemExtra = response.items.first { it.productoId == extra.id }
        assertEquals(0, itemBase.productoPrecio.compareTo(BigDecimal("15.00")))
        assertEquals(0, itemExtra.productoPrecio.compareTo(BigDecimal("4.00")))
        assertEquals(0, response.total.compareTo(BigDecimal("19.00")))
    }

    @Test
    fun `findOperativosBySede should apply active filter by default`() {
        val estadosSlot = slot<Collection<Pedido.EstadoPedido>>()
        val tiposSlot = slot<Collection<Pedido.TipoPedido>>()

        every {
            pedidoRepository.findAllBySedeOrigenIdAndEstadoInAndTipoIn(
                sedeOrigen.id,
                capture(estadosSlot),
                capture(tiposSlot),
                any()
            )
        } returns emptyList()
        every { pedidoDetalleRepository.findAllByPedidoIdIn(any()) } returns emptyList()

        val response = pedidoService.findOperativosBySede(
            sedeId = sedeOrigen.id,
            tipos = null,
            onlyActive = true,
            order = "ASC"
        )

        assertTrue(response.isEmpty())
        assertEquals(setOf(Pedido.EstadoPedido.PENDIENTE, Pedido.EstadoPedido.ENTREGADO), estadosSlot.captured.toSet())
        assertEquals(setOf(Pedido.TipoPedido.MESA, Pedido.TipoPedido.LLEVAR), tiposSlot.captured.toSet())
    }

    @Test
    fun `findOperativosBySede should default tipos to mesa y llevar`() {
        val tiposSlot = slot<Collection<Pedido.TipoPedido>>()

        every {
            pedidoRepository.findAllBySedeOrigenIdAndEstadoInAndTipoIn(
                sedeOrigen.id,
                any(),
                capture(tiposSlot),
                any()
            )
        } returns emptyList()
        every { pedidoDetalleRepository.findAllByPedidoIdIn(any()) } returns emptyList()

        pedidoService.findOperativosBySede(
            sedeId = sedeOrigen.id,
            tipos = null,
            onlyActive = true,
            order = "ASC"
        )

        assertEquals(setOf(Pedido.TipoPedido.MESA, Pedido.TipoPedido.LLEVAR), tiposSlot.captured.toSet())
    }

    @Test
    fun `findOperativosBySede should request ascending order`() {
        val sortSlot = slot<org.springframework.data.domain.Sort>()

        every {
            pedidoRepository.findAllBySedeOrigenIdAndEstadoInAndTipoIn(
                sedeOrigen.id,
                any(),
                any(),
                capture(sortSlot)
            )
        } returns emptyList()
        every { pedidoDetalleRepository.findAllByPedidoIdIn(any()) } returns emptyList()

        pedidoService.findOperativosBySede(
            sedeId = sedeOrigen.id,
            tipos = "MESA,LLEVAR",
            onlyActive = true,
            order = "ASC"
        )

        val sortOrder = sortSlot.captured.getOrderFor("horaCreacion")
        assertNotNull(sortOrder)
        assertEquals(org.springframework.data.domain.Sort.Direction.ASC, sortOrder?.direction)
        assertEquals(org.springframework.data.domain.Sort.Direction.ASC, sortSlot.captured.getOrderFor("id")?.direction)
    }

    @Test
    fun `findOperativeActivitiesBySede should create initial activity`() {
        val pedido = crearPedido(tipo = Pedido.TipoPedido.MESA).apply {
            id = UUID.fromString("00000000-0000-0000-0000-000000000601")
            codigo = "M-260228-601"
            horaCreacion = LocalDateTime.of(2026, 2, 28, 12, 0, 0)
        }

        val actividadInicial = LocalDateTime.of(2026, 2, 28, 12, 0, 15)
        val item1 = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Arroz con pollo",
            productoPrecio = BigDecimal("15.00"),
            cantidad = 1,
            subtotal = BigDecimal("15.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            sedeCocina = sedeOrigen
        ).apply { horaEnvioCocina = actividadInicial }

        val item2 = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Chicha",
            productoPrecio = BigDecimal("5.00"),
            cantidad = 2,
            subtotal = BigDecimal("10.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            sedeCocina = sedeOrigen
        ).apply { horaEnvioCocina = actividadInicial }

        every {
            pedidoRepository.findAllBySedeOrigenIdAndEstadoInAndTipoIn(
                sedeOrigen.id,
                any(),
                any(),
                any()
            )
        } returns listOf(pedido)
        every { pedidoDetalleRepository.findAllByPedidoIdIn(listOf(pedido.id)) } returns listOf(item1, item2)

        val response = pedidoService.findOperativeActivitiesBySede(
            sedeId = sedeOrigen.id,
            tipos = "MESA",
            onlyActive = true,
            order = "ASC"
        )

        assertEquals(1, response.size)
        assertEquals("PEDIDO_INICIAL", response.first().tipoActividad.name)
        assertEquals(2, response.first().items.size)
        assertEquals(3, response.first().itemStats.totalItems)
    }

    @Test
    fun `findOperativeActivitiesBySede should create adenda activity with only added items`() {
        val pedido = crearPedido(tipo = Pedido.TipoPedido.MESA).apply {
            id = UUID.fromString("00000000-0000-0000-0000-000000000602")
            codigo = "M-260228-602"
            horaCreacion = LocalDateTime.of(2026, 2, 28, 12, 0, 0)
        }

        val itemInicial = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Mostrito",
            productoPrecio = BigDecimal("20.00"),
            cantidad = 1,
            subtotal = BigDecimal("20.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            sedeCocina = sedeOrigen
        ).apply { horaEnvioCocina = LocalDateTime.of(2026, 2, 28, 12, 0, 10) }

        val itemAdenda1 = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Inka Cola",
            productoPrecio = BigDecimal("6.00"),
            cantidad = 1,
            subtotal = BigDecimal("6.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            sedeCocina = sedeOrigen
        ).apply { horaEnvioCocina = LocalDateTime.of(2026, 2, 28, 12, 7, 0) }

        val itemAdenda2 = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Papas fritas",
            productoPrecio = BigDecimal("8.00"),
            cantidad = 1,
            subtotal = BigDecimal("8.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            sedeCocina = sedeOrigen
        ).apply { horaEnvioCocina = LocalDateTime.of(2026, 2, 28, 12, 7, 0) }

        every {
            pedidoRepository.findAllBySedeOrigenIdAndEstadoInAndTipoIn(
                sedeOrigen.id,
                any(),
                any(),
                any()
            )
        } returns listOf(pedido)
        every { pedidoDetalleRepository.findAllByPedidoIdIn(listOf(pedido.id)) } returns listOf(itemInicial, itemAdenda1, itemAdenda2)

        val response = pedidoService.findOperativeActivitiesBySede(
            sedeId = sedeOrigen.id,
            tipos = "MESA",
            onlyActive = true,
            order = "ASC"
        )

        assertEquals(2, response.size)
        val adenda = response.first { it.tipoActividad.name == "ADENDA" }
        assertEquals(2, adenda.items.size)
        assertTrue(adenda.items.all { it.productoNombre != "Mostrito" })
        assertEquals(setOf("Inka Cola", "Papas fritas"), adenda.items.map { it.productoNombre }.toSet())
    }

    @Test
    fun `findOperativeActivitiesBySede should order activities chronologically`() {
        val pedidoA = crearPedido(tipo = Pedido.TipoPedido.MESA).apply {
            id = UUID.fromString("00000000-0000-0000-0000-000000000603")
            codigo = "M-260228-603"
            horaCreacion = LocalDateTime.of(2026, 2, 28, 12, 0, 0)
        }
        val pedidoB = crearPedido(tipo = Pedido.TipoPedido.LLEVAR).apply {
            id = UUID.fromString("00000000-0000-0000-0000-000000000604")
            codigo = "L-260228-604"
            horaCreacion = LocalDateTime.of(2026, 2, 28, 12, 5, 0)
        }

        val itemAInicial = PedidoDetalle(
            pedido = pedidoA,
            producto = null,
            productoNombre = "Seco de res",
            productoPrecio = BigDecimal("18.00"),
            cantidad = 1,
            subtotal = BigDecimal("18.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            sedeCocina = sedeOrigen
        ).apply { horaEnvioCocina = LocalDateTime.of(2026, 2, 28, 12, 0, 20) }

        val itemBInicial = PedidoDetalle(
            pedido = pedidoB,
            producto = null,
            productoNombre = "Chaufa para llevar",
            productoPrecio = BigDecimal("14.00"),
            cantidad = 1,
            subtotal = BigDecimal("14.00"),
            tipo = PedidoDetalle.TipoConsumo.LLEVAR,
            sedeCocina = sedeOrigen
        ).apply { horaEnvioCocina = LocalDateTime.of(2026, 2, 28, 12, 5, 5) }

        val itemAAdenda = PedidoDetalle(
            pedido = pedidoA,
            producto = null,
            productoNombre = "Refresco",
            productoPrecio = BigDecimal("4.00"),
            cantidad = 1,
            subtotal = BigDecimal("4.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            sedeCocina = sedeOrigen
        ).apply { horaEnvioCocina = LocalDateTime.of(2026, 2, 28, 12, 10, 0) }

        every {
            pedidoRepository.findAllBySedeOrigenIdAndEstadoInAndTipoIn(
                sedeOrigen.id,
                any(),
                any(),
                any()
            )
        } returns listOf(pedidoA, pedidoB)
        every { pedidoDetalleRepository.findAllByPedidoIdIn(listOf(pedidoA.id, pedidoB.id)) } returns listOf(itemAInicial, itemBInicial, itemAAdenda)

        val response = pedidoService.findOperativeActivitiesBySede(
            sedeId = sedeOrigen.id,
            tipos = "MESA,LLEVAR",
            onlyActive = true,
            order = "ASC"
        )

        assertEquals(3, response.size)
        assertEquals(pedidoA.id, response[0].pedidoId)
        assertEquals("PEDIDO_INICIAL", response[0].tipoActividad.name)
        assertEquals(pedidoB.id, response[1].pedidoId)
        assertEquals("PEDIDO_INICIAL", response[1].tipoActividad.name)
        assertEquals(pedidoA.id, response[2].pedidoId)
        assertEquals("ADENDA", response[2].tipoActividad.name)
    }

    @Test
    fun `marcarEntregado should emit operativo actualizado event`() {
        val pedido = crearPedido(tipo = Pedido.TipoPedido.MESA).apply {
            estado = Pedido.EstadoPedido.PENDIENTE
        }
        every { pedidoRepository.findById(pedido.id) } returns Optional.of(pedido)

        pedidoService.marcarEntregado(pedido.id)

        verify { webSocketService.notificarPedidoOperativoActualizado(pedido, TipoEventoPedidoOperativo.ACTUALIZADO) }
    }

    @Test
    fun `editarPedido should emit operativo actualizado event`() {
        val pedido = crearPedido(tipo = Pedido.TipoPedido.LLEVAR).apply {
            estado = Pedido.EstadoPedido.PENDIENTE
        }
        every { pedidoRepository.findById(pedido.id) } returns Optional.of(pedido)

        pedidoService.editarPedido(
            pedido.id,
            EditPedidoRequest(
                clienteNombre = "Cliente Actualizado",
                clienteTelefono = "999999999",
                clienteDireccion = "Direccion 123",
                notas = "Sin cebolla"
            )
        )

        verify { webSocketService.notificarPedidoOperativoActualizado(pedido, TipoEventoPedidoOperativo.ACTUALIZADO) }
    }

    @Test
    fun `anularPedido should emit operativo anulado event`() {
        val pedido = crearPedido(tipo = Pedido.TipoPedido.MESA).apply {
            estado = Pedido.EstadoPedido.PENDIENTE
            mesa = null
        }
        every { pedidoRepository.findById(pedido.id) } returns Optional.of(pedido)
        every { pedidoDetalleRepository.findAllByPedidoId(pedido.id) } returns emptyList()

        pedidoService.anularPedido(
            id = pedido.id,
            request = AnularPedidoRequest(motivo = "Error operativo"),
            usuarioId = mozo.id
        )

        verify { webSocketService.notificarPedidoOperativoActualizado(pedido, TipoEventoPedidoOperativo.ANULADO) }
    }

    @Test
    fun `findOperativosBySede should include adenda metadata`() {
        val pedido = crearPedido(tipo = Pedido.TipoPedido.MESA).apply {
            id = UUID.fromString("00000000-0000-0000-0000-000000000501")
            codigo = "M-260228-501"
            estado = Pedido.EstadoPedido.PENDIENTE
            horaCreacion = LocalDateTime.of(2026, 2, 28, 12, 0, 0)
            total = BigDecimal("40.00")
            updatedAt = LocalDateTime.of(2026, 2, 28, 12, 10, 0)
        }

        val itemInicial = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Mostrito",
            productoPrecio = BigDecimal("10.00"),
            cantidad = 2,
            subtotal = BigDecimal("20.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            estadoCocina = PedidoDetalle.EstadoCocina.ENTREGADO,
            sedeCocina = sedeOrigen
        ).apply {
            createdAt = LocalDateTime.of(2026, 2, 28, 12, 0, 30)
            cantidadPagada = 2
        }

        val itemAdenda = PedidoDetalle(
            pedido = pedido,
            producto = null,
            productoNombre = "Gaseosa",
            productoPrecio = BigDecimal("10.00"),
            cantidad = 2,
            subtotal = BigDecimal("20.00"),
            tipo = PedidoDetalle.TipoConsumo.MESA,
            estadoCocina = PedidoDetalle.EstadoCocina.PENDIENTE,
            sedeCocina = sedeOrigen
        ).apply {
            createdAt = LocalDateTime.of(2026, 2, 28, 12, 5, 0)
            cantidadPagada = 0
        }

        every {
            pedidoRepository.findAllBySedeOrigenIdAndEstadoInAndTipoIn(
                sedeOrigen.id,
                any(),
                any(),
                any()
            )
        } returns listOf(pedido)
        every { pedidoDetalleRepository.findAllByPedidoIdIn(listOf(pedido.id)) } returns listOf(itemInicial, itemAdenda)

        val response = pedidoService.findOperativosBySede(
            sedeId = sedeOrigen.id,
            tipos = null,
            onlyActive = true,
            order = "ASC"
        )

        assertEquals(1, response.size)
        val operativo = response.first()
        assertEquals(1, operativo.adenda.adendaCount)
        assertEquals(LocalDateTime.of(2026, 2, 28, 12, 5, 0), operativo.adenda.lastAdendaAt)
        assertTrue(operativo.adenda.hasPendingAdenda)
        assertEquals(4, operativo.itemStats.totalItems)
        assertEquals(2, operativo.itemStats.pendientesCocina)
        assertEquals(0, operativo.itemStats.entregadosPendientesPago)
        assertFalse(operativo.mozoNombre.isNullOrBlank())
    }

    private fun crearPedido(tipo: Pedido.TipoPedido): Pedido = Pedido(
        codigo = "P-001",
        tipo = tipo,
        sedeOrigen = sedeOrigen,
        mozo = mozo,
        estado = Pedido.EstadoPedido.PENDIENTE
    )

    private fun crearProducto(
        id: UUID,
        nombre: String,
        precio: BigDecimal,
        esExtraSugerible: Boolean = false,
        categoria: Producto.CategoriaProducto = Producto.CategoriaProducto.COMBOS,
        sedeCocina: Sede? = sedeOrigen
    ): Producto = Producto(
        nombre = nombre,
        categoria = categoria,
        tipo = Producto.TipoProducto.ELABORADO,
        precioVenta = precio,
        sedeCocina = sedeCocina,
        activo = true,
        esExtraSugerible = esExtraSugerible
    ).apply { this.id = id }

    private fun mockProductos(vararg productos: Producto) {
        val productosById = productos.associateBy { it.id }
        every { productoRepository.findById(any()) } answers {
            Optional.ofNullable(productosById[firstArg<UUID>()])
        }
    }
}
