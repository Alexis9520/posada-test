package com.example.quantifygourmet.unit.service

import com.example.quantifygourmet.dto.request.CreateProductoRequest
import com.example.quantifygourmet.dto.request.UpdateProductoRequest
import com.example.quantifygourmet.entity.Producto
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.repository.HistoricoPrecioProductoRepository
import com.example.quantifygourmet.repository.ProductoRepository
import com.example.quantifygourmet.repository.SedeRepository
import com.example.quantifygourmet.repository.UsuarioRepository
import com.example.quantifygourmet.security.SecurityUtils
import com.example.quantifygourmet.service.ProductoService
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import java.util.Optional
import java.util.UUID

class ProductoServiceTest {

    private lateinit var productoRepository: ProductoRepository
    private lateinit var historicoPrecioRepository: HistoricoPrecioProductoRepository
    private lateinit var sedeRepository: SedeRepository
    private lateinit var usuarioRepository: UsuarioRepository
    private lateinit var securityUtils: SecurityUtils
    private lateinit var productoService: ProductoService

    @BeforeEach
    fun setUp() {
        productoRepository = mockk(relaxed = true)
        historicoPrecioRepository = mockk(relaxed = true)
        sedeRepository = mockk(relaxed = true)
        usuarioRepository = mockk(relaxed = true)
        securityUtils = mockk(relaxed = true)

        productoService = ProductoService(
            productoRepository = productoRepository,
            historicoPrecioRepository = historicoPrecioRepository,
            sedeRepository = sedeRepository,
            usuarioRepository = usuarioRepository,
            securityUtils = securityUtils
        )

        every { productoRepository.existsByNombre(any()) } returns false
        every { productoRepository.existsByCodigo(any()) } returns false
    }

    @Test
    fun `create should reject suggestible extra when category is not extras`() {
        val request = CreateProductoRequest(
            nombre = "Salsa especial",
            categoria = Producto.CategoriaProducto.COMBOS.name,
            tipo = Producto.TipoProducto.ELABORADO.name,
            esExtraSugerible = true
        )

        val ex = assertThrows<BusinessException> {
            productoService.create(request)
        }

        verify(exactly = 0) { productoRepository.save(any()) }
        kotlin.test.assertTrue(ex.message?.contains("categoria EXTRAS") == true)
    }

    @Test
    fun `update should reject keeping suggestible when changing category out of extras`() {
        val productoId = UUID.fromString("00000000-0000-0000-0000-000000000901")
        val producto = Producto(
            nombre = "Aji",
            categoria = Producto.CategoriaProducto.EXTRAS,
            tipo = Producto.TipoProducto.ELABORADO,
            esExtraSugerible = true
        ).apply { id = productoId }

        every { productoRepository.findById(productoId) } returns Optional.of(producto)

        val request = UpdateProductoRequest(
            nombre = "Aji",
            categoria = Producto.CategoriaProducto.COMBOS.name,
            tipo = Producto.TipoProducto.ELABORADO.name,
            esExtraSugerible = null
        )

        val ex = assertThrows<BusinessException> {
            productoService.update(productoId, request)
        }

        verify(exactly = 0) { productoRepository.save(any()) }
        kotlin.test.assertTrue(ex.message?.contains("categoria EXTRAS") == true)
    }
}
