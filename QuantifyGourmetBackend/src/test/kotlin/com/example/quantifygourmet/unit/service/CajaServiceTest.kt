package com.example.quantifygourmet.unit.service

import com.example.quantifygourmet.dto.request.MetodoPagoDetalleRequest
import com.example.quantifygourmet.dto.request.RegistrarPagoPedidoRequest
import com.example.quantifygourmet.dto.request.RegistrarPagoRequest
import com.example.quantifygourmet.dto.websocket.TipoEventoPedidoOperativo
import com.example.quantifygourmet.entity.*
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.repository.*
import com.example.quantifygourmet.service.CajaService
import com.example.quantifygourmet.service.WebSocketService
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import java.math.BigDecimal
import java.time.Clock
import java.time.Instant
import java.time.ZoneOffset
import java.util.*

class CajaServiceTest {

    private lateinit var cajaService: CajaService
    private lateinit var cajaSesionRepository: CajaSesionRepository
    private lateinit var pagoRepository: PagoRepository
    private lateinit var movimientoCajaRepository: MovimientoCajaRepository
    private lateinit var sedeRepository: SedeRepository
    private lateinit var usuarioRepository: UsuarioRepository
    private lateinit var pedidoRepository: PedidoRepository
    private lateinit var pedidoDetalleRepository: PedidoDetalleRepository
    private lateinit var pagoDetalleItemRepository: PagoDetalleItemRepository
    private lateinit var mesaRepository: MesaRepository
    private lateinit var webSocketService: WebSocketService
    private lateinit var clock: Clock

    @BeforeEach
    fun setUp() {
        cajaSesionRepository = mockk()
        pagoRepository = mockk()
        movimientoCajaRepository = mockk()
        sedeRepository = mockk()
        usuarioRepository = mockk()
        pedidoRepository = mockk()
        pedidoDetalleRepository = mockk()
        pagoDetalleItemRepository = mockk()
        mesaRepository = mockk()
        webSocketService = mockk(relaxed = true)
        clock = Clock.fixed(Instant.parse("2026-02-20T12:00:00Z"), ZoneOffset.UTC)

        cajaService = CajaService(
            cajaSesionRepository,
            pagoRepository,
            movimientoCajaRepository,
            sedeRepository,
            usuarioRepository,
            pedidoRepository,
            pedidoDetalleRepository,
            pagoDetalleItemRepository,
            mesaRepository,
            webSocketService,
            clock
        )
    }

    @Test
    fun `registrar pago simple con efectivo debe calcular vuelto correctamente`() {
        val cajaId = UUID.randomUUID()
        val usuarioId = UUID.randomUUID()
        val pedidoId = UUID.randomUUID()

        val caja = crearCajaMock(cajaId)
        val pedido = crearPedidoMock(pedidoId, BigDecimal("100.00"), Pedido.EstadoPedido.ENTREGADO)
        pedido.sedeOrigen.id = caja.sede.id
        val usuario = crearUsuarioMock(usuarioId)
        val pagosGuardados = mutableListOf<Pago>()
        val detalleCobroGuardado = mutableListOf<PagoDetalleItem>()

        every { cajaSesionRepository.findById(cajaId) } returns Optional.of(caja)
        every { pedidoRepository.findById(pedidoId) } returns Optional.of(pedido)
        every { usuarioRepository.findById(usuarioId) } returns Optional.of(usuario)
        every { pagoRepository.findAllByPedidoId(pedidoId) } returns emptyList()
        every { pedidoDetalleRepository.findAllByPedidoId(pedidoId) } returns listOf(crearDetalleMock(pedido))
        every { pagoRepository.save(any()) } answers {
            firstArg<Pago>().apply {
                id = UUID.randomUUID()
                pagosGuardados.add(this)
            }
        }
        every { pedidoDetalleRepository.saveAll(any<List<PedidoDetalle>>()) } answers { firstArg() }
        every { pagoDetalleItemRepository.saveAll(any<List<PagoDetalleItem>>()) } answers {
            firstArg<List<PagoDetalleItem>>().also { detalleCobroGuardado.addAll(it) }
        }
        every { pedidoRepository.save(any()) } returns pedido

        val request = RegistrarPagoRequest(
            pedidoId = pedidoId,
            metodoPago = "EFECTIVO",
            montoRecibido = BigDecimal("120.00")
        )

        val response = cajaService.registrarPago(cajaId, usuarioId, request)

        assertEquals(BigDecimal("100.00"), response.monto)
        assertEquals(BigDecimal("20.00"), response.vuelto)
        assertFalse(response.esPagoMixto)
        assertEquals("EFECTIVO", response.metodoPago)
        assertEquals(Pedido.EstadoPedido.PAGADO, pedido.estado)
    }

    @Test
    fun `registrar pago mixto con efectivo y yape debe crear dos pagos`() {
        val cajaId = UUID.randomUUID()
        val usuarioId = UUID.randomUUID()
        val pedidoId = UUID.randomUUID()
        val pagosGuardados = mutableListOf<Pago>()
        val detalleCobroGuardado = mutableListOf<PagoDetalleItem>()

        val caja = crearCajaMock(cajaId)
        val pedido = crearPedidoMock(pedidoId, BigDecimal("100.00"), Pedido.EstadoPedido.ENTREGADO)
        pedido.sedeOrigen.id = caja.sede.id
        val usuario = crearUsuarioMock(usuarioId)

        every { cajaSesionRepository.findById(cajaId) } returns Optional.of(caja)
        every { pedidoRepository.findById(pedidoId) } returns Optional.of(pedido)
        every { usuarioRepository.findById(usuarioId) } returns Optional.of(usuario)
        every { pagoRepository.findAllByPedidoId(pedidoId) } returns emptyList()
        every { pedidoDetalleRepository.findAllByPedidoId(pedidoId) } returns listOf(crearDetalleMock(pedido))
        every { pagoRepository.save(any()) } answers {
            firstArg<Pago>().apply {
                id = UUID.randomUUID()
                pagosGuardados.add(this)
            }
        }
        every { pedidoDetalleRepository.saveAll(any<List<PedidoDetalle>>()) } answers { firstArg() }
        every { pagoDetalleItemRepository.saveAll(any<List<PagoDetalleItem>>()) } answers {
            firstArg<List<PagoDetalleItem>>().also { detalleCobroGuardado.addAll(it) }
        }
        every { pedidoRepository.save(any()) } returns pedido

        val request = RegistrarPagoRequest(
            pedidoId = pedidoId,
            metodosPago = listOf(
                MetodoPagoDetalleRequest(
                    metodoPago = "EFECTIVO",
                    monto = BigDecimal("50.00"),
                    montoRecibido = BigDecimal("55.00")
                ),
                MetodoPagoDetalleRequest(
                    metodoPago = "YAPE",
                    monto = BigDecimal("50.00"),
                    referencia = "YAPE123"
                )
            ),
            propina = BigDecimal("5.00")
        )

        val response = cajaService.registrarPago(cajaId, usuarioId, request)

        assertTrue(response.esPagoMixto)
        assertEquals(BigDecimal("100.00"), response.monto)
        assertEquals(BigDecimal("5.00"), response.propina)
        assertEquals(2, response.detalles?.size)
        assertEquals(BigDecimal("5.00"), response.vuelto)
        assertTrue(pagosGuardados.isNotEmpty())
        assertTrue(detalleCobroGuardado.isNotEmpty())
        assertEquals(1, pagosGuardados.map { it.operacionPagoId }.toSet().size)
        assertTrue(detalleCobroGuardado.all { it.operacionPagoId == pagosGuardados.first().operacionPagoId })
        assertTrue(detalleCobroGuardado.all { it.pago == null })
        verify(atLeast = 2) { pagoRepository.save(any()) }
    }

    @Test
    fun `registrar pago debe fallar si pedido no esta entregado`() {
        val cajaId = UUID.randomUUID()
        val usuarioId = UUID.randomUUID()
        val pedidoId = UUID.randomUUID()

        val caja = crearCajaMock(cajaId)
        val pedido = crearPedidoMock(pedidoId, BigDecimal("100.00"), Pedido.EstadoPedido.PENDIENTE)
        pedido.sedeOrigen.id = caja.sede.id
        val usuario = crearUsuarioMock(usuarioId)

        every { cajaSesionRepository.findById(cajaId) } returns Optional.of(caja)
        every { pedidoRepository.findById(pedidoId) } returns Optional.of(pedido)
        every { usuarioRepository.findById(usuarioId) } returns Optional.of(usuario)
        every { pedidoDetalleRepository.findAllByPedidoId(pedidoId) } returns listOf(crearDetalleMock(pedido))

        val request = RegistrarPagoRequest(
            pedidoId = pedidoId,
            metodoPago = "YAPE"
        )

        val ex = assertThrows<BusinessException> {
            cajaService.registrarPago(cajaId, usuarioId, request)
        }

        assertTrue(ex.message!!.contains("ENTREGADO"))
    }

    @Test
    fun `pagar pedido automatico debe usar caja abierta de la sede`() {
        val pedidoId = UUID.randomUUID()
        val usuarioId = UUID.randomUUID()
        val sedeId = UUID.randomUUID()
        val cajaId = UUID.randomUUID()

        val pedido = crearPedidoMock(pedidoId, BigDecimal("80.00"), Pedido.EstadoPedido.ENTREGADO).apply {
            sedeOrigen.id = sedeId
        }
        val caja = crearCajaMock(cajaId).apply {
            sede.id = sedeId
        }
        val usuario = crearUsuarioMock(usuarioId)

        every { pedidoRepository.findById(pedidoId) } returns Optional.of(pedido)
        every { cajaSesionRepository.findBySedeIdAndEstado(sedeId, CajaSesion.EstadoCaja.ABIERTA) } returns caja
        every { cajaSesionRepository.findById(cajaId) } returns Optional.of(caja)
        every { usuarioRepository.findById(usuarioId) } returns Optional.of(usuario)
        every { pagoRepository.findAllByPedidoId(pedidoId) } returns emptyList()
        every { pedidoDetalleRepository.findAllByPedidoId(pedidoId) } returns listOf(
            crearDetalleMock(pedido).apply {
                cantidad = 8
                subtotal = BigDecimal("80.00")
            }
        )
        every { pagoRepository.save(any()) } answers { firstArg<Pago>().apply { id = UUID.randomUUID() } }
        every { pagoRepository.findById(any()) } answers {
            Optional.of(Pago())
        }
        every { pedidoDetalleRepository.saveAll(any<List<PedidoDetalle>>()) } answers { firstArg() }
        every { pagoDetalleItemRepository.saveAll(any<List<PagoDetalleItem>>()) } answers { firstArg() }
        every { pedidoRepository.save(any()) } returns pedido

        val request = RegistrarPagoPedidoRequest(
            metodoPago = "PLIN",
            referencia = "PLIN-001"
        )

        val response = cajaService.pagarPedidoAutomatico(pedidoId, usuarioId, request)

        assertEquals("PLIN", response.metodoPago)
        assertEquals(BigDecimal("80.00"), response.monto)
        verify { webSocketService.notificarPedidoOperativoActualizado(pedido, TipoEventoPedidoOperativo.PAGADO) }
    }

    private fun crearDetalleMock(pedido: Pedido): PedidoDetalle {
        val detalle = PedidoDetalle()
        detalle.pedido = pedido
        detalle.productoNombre = "Estofado"
        detalle.productoPrecio = BigDecimal("10.00")
        detalle.cantidad = 10
        detalle.cantidadPagada = 0
        detalle.subtotal = BigDecimal("100.00")
        return detalle
    }

    private fun crearCajaMock(id: UUID): CajaSesion {
        val caja = CajaSesion()
        caja.id = id
        caja.estado = CajaSesion.EstadoCaja.ABIERTA
        caja.montoApertura = BigDecimal("200.00")

        val sede = Sede()
        sede.id = UUID.randomUUID()
        sede.nombre = "Sede Test"
        caja.sede = sede

        caja.usuario = crearUsuarioMock(UUID.randomUUID())
        return caja
    }

    private fun crearPedidoMock(id: UUID, total: BigDecimal, estado: Pedido.EstadoPedido): Pedido {
        val pedido = Pedido()
        pedido.id = id
        pedido.codigo = "P-001"
        pedido.tipo = Pedido.TipoPedido.MESA
        pedido.total = total
        pedido.estado = estado

        val sede = Sede()
        sede.id = UUID.randomUUID()
        sede.nombre = "Sede Test"
        pedido.sedeOrigen = sede

        pedido.mozo = crearUsuarioMock(UUID.randomUUID())
        return pedido
    }

    private fun crearUsuarioMock(id: UUID): Usuario {
        val usuario = Usuario()
        usuario.id = id
        usuario.dni = "12345678"
        usuario.passwordHash = "hash"
        usuario.nombres = "Usuario"
        usuario.apellidos = "Test"
        usuario.rol = Usuario.RolUsuario.CAJA
        return usuario
    }
}
