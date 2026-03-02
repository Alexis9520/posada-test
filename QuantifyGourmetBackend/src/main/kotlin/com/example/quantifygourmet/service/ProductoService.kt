package com.example.quantifygourmet.service

import com.example.quantifygourmet.dto.request.CreateProductoRequest
import com.example.quantifygourmet.dto.request.UpdatePrecioRequest
import com.example.quantifygourmet.dto.request.UpdateProductoRequest
import com.example.quantifygourmet.dto.response.*
import com.example.quantifygourmet.entity.HistoricoPrecioProducto
import com.example.quantifygourmet.entity.Producto
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.exception.ResourceAlreadyExistsException
import com.example.quantifygourmet.exception.ResourceNotFoundException
import com.example.quantifygourmet.repository.HistoricoPrecioProductoRepository
import com.example.quantifygourmet.repository.ProductoRepository
import com.example.quantifygourmet.repository.SedeRepository
import com.example.quantifygourmet.repository.UsuarioRepository
import com.example.quantifygourmet.security.SecurityUtils
import org.springframework.data.domain.PageRequest
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDate
import java.util.*

@Service
class ProductoService(
    private val productoRepository: ProductoRepository,
    private val historicoPrecioRepository: HistoricoPrecioProductoRepository,
    private val sedeRepository: SedeRepository,
    private val usuarioRepository: UsuarioRepository,
    private val securityUtils: SecurityUtils
) {

    @Transactional(readOnly = true)
    fun findAll(
        nombre: String? = null,
        categoria: String? = null,
        tipo: String? = null,
        sedeCocinaId: UUID? = null,
        activo: Boolean? = null,
        page: Int = 0,
        size: Int = 20
    ): PageResponseDto<ProductoResponse> {
        val pageable = PageRequest.of(page, size, Sort.by("nombre").ascending())
        
        val resultPage = productoRepository.search(nombre, categoria, tipo, sedeCocinaId, activo, pageable)

        return PageResponseDto(
            content = resultPage.content.map { it.toResponse() },
            pageNumber = resultPage.number,
            pageSize = resultPage.size,
            totalElements = resultPage.totalElements,
            totalPages = resultPage.totalPages,
            last = resultPage.isLast
        )
    }

    @Transactional(readOnly = true)
    fun getResumen(
        nombre: String? = null,
        tipo: String? = null,
        sedeCocinaId: UUID? = null,
        activo: Boolean? = null
    ): ProductoResumenResponse {
        val nombreFiltro = nombre?.trim()?.takeIf { it.isNotBlank() }
        val filas = productoRepository.countResumenPorCategoria(nombreFiltro, tipo, sedeCocinaId, activo)

        val resumenPorCategoria = Producto.CategoriaProducto.values().associateWith {
            CategoriaAccumulator()
        }.toMutableMap()

        filas.forEach { fila ->
            val categoria = Producto.CategoriaProducto.valueOf(fila[0] as String)
            val esActivo = fila[1] as Boolean
            val cantidad = (fila[2] as Number).toLong()

            val acumulado = resumenPorCategoria[categoria] ?: CategoriaAccumulator()
            if (esActivo) {
                acumulado.activos += cantidad
            } else {
                acumulado.inactivos += cantidad
            }
            resumenPorCategoria[categoria] = acumulado
        }

        val categorias = Producto.CategoriaProducto.values().map { categoria ->
            val acumulado = resumenPorCategoria[categoria] ?: CategoriaAccumulator()
            ProductoCategoriaResumenResponse(
                categoria = categoria.name,
                total = acumulado.total,
                activos = acumulado.activos,
                inactivos = acumulado.inactivos
            )
        }

        val activosTotal = categorias.sumOf { it.activos }
        val inactivosTotal = categorias.sumOf { it.inactivos }

        return ProductoResumenResponse(
            total = activosTotal + inactivosTotal,
            activos = activosTotal,
            inactivos = inactivosTotal,
            categorias = categorias
        )
    }

    @Transactional(readOnly = true)
    fun findById(id: UUID): ProductoResponse {
        val producto = productoRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Producto", id.toString()) }
        return producto.toResponse()
    }

    @Transactional(readOnly = true)
    fun findByCategoria(categoria: String): List<ProductoResponse> {
        val categoriaEnum = Producto.CategoriaProducto.valueOf(categoria)
        return productoRepository.findAllByActivoTrue()
            .filter { it.categoria == categoriaEnum }
            .map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun findBySedeCocina(sedeCocinaId: UUID): List<ProductoResponse> {
        return productoRepository.findAllByActivoTrueAndSedeCocinaId(sedeCocinaId)
            .map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun findHistoricoPrecios(productoId: UUID): List<HistoricoPrecioResponse> {
        return historicoPrecioRepository.findAllByProductoId(productoId)
            .sortedByDescending { it.fechaInicio }
            .map { it.toResponse() }
    }

    @Transactional
    fun create(request: CreateProductoRequest): ProductoResponse {
        // Validar código único si se proporciona
        request.codigo?.let { codigo ->
            if (productoRepository.existsByCodigo(codigo)) {
                throw ResourceAlreadyExistsException("Producto", "código", codigo)
            }
        }

        // Validar nombre único
        if (productoRepository.existsByNombre(request.nombre)) {
            throw ResourceAlreadyExistsException("Producto", "nombre", request.nombre)
        }

        // Buscar sede cocina si se proporciona
        val sedeCocina = request.sedeCocinaId?.let { id ->
            sedeRepository.findByActivoTrueAndId(id)
                ?: throw ResourceNotFoundException("Sede", id.toString())
        }

        val categoria = Producto.CategoriaProducto.valueOf(request.categoria)
        validarReglaExtraSugerible(categoria, request.esExtraSugerible)

        val producto = Producto(
            nombre = request.nombre,
            descripcion = request.descripcion,
            codigo = request.codigo,
            sedeCocina = sedeCocina,
            categoria = categoria,
            tipo = Producto.TipoProducto.valueOf(request.tipo),
            precioVenta = request.precioVenta,
            imagenUrl = request.imagenUrl,
            activo = true,
            esExtraSugerible = request.esExtraSugerible
        )

        val saved = productoRepository.save(producto)

        // Crear registro en histórico de precios solo si tiene precio
        request.precioVenta?.let { precio ->
            val usuarioId = securityUtils.getCurrentUserId()
            val historico = HistoricoPrecioProducto(
                producto = saved,
                precio = precio,
                fechaInicio = LocalDate.now(),
                fechaFin = null,
                motivoCambio = "Precio inicial",
                usuario = usuarioId?.let { usuarioRepository.findById(it).orElse(null) }
            )
            historicoPrecioRepository.save(historico)
        }

        return saved.toResponse()
    }

    @Transactional
    fun update(id: UUID, request: UpdateProductoRequest): ProductoResponse {
        val producto = productoRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Producto", id.toString()) }

        // Validar código único
        request.codigo?.let { codigo ->
            if (codigo != producto.codigo && productoRepository.existsByCodigo(codigo)) {
                throw ResourceAlreadyExistsException("Producto", "código", codigo)
            }
        }

        // Validar nombre único
        if (request.nombre != producto.nombre && productoRepository.existsByNombre(request.nombre)) {
            throw ResourceAlreadyExistsException("Producto", "nombre", request.nombre)
        }

        // Buscar sede cocina
        val sedeCocina = request.sedeCocinaId?.let { sedeId ->
            sedeRepository.findByActivoTrueAndId(sedeId)
                ?: throw ResourceNotFoundException("Sede", sedeId.toString())
        }

        val categoriaActualizada = Producto.CategoriaProducto.valueOf(request.categoria)
        val esExtraSugeribleActualizado = request.esExtraSugerible ?: producto.esExtraSugerible
        validarReglaExtraSugerible(categoriaActualizada, esExtraSugeribleActualizado)

        producto.nombre = request.nombre
        producto.descripcion = request.descripcion
        producto.codigo = request.codigo
        producto.sedeCocina = sedeCocina
        producto.categoria = categoriaActualizada
        producto.tipo = Producto.TipoProducto.valueOf(request.tipo)
        request.activo?.let { producto.activo = it }
        request.esExtraSugerible?.let { producto.esExtraSugerible = it }
        request.imagenUrl?.let { producto.imagenUrl = it }
        // NOTA: El precio NO se actualiza aquí. Usar updatePrecio() para cambios de precio.

        val saved = productoRepository.save(producto)
        return saved.toResponse()
    }

    @Transactional
    fun updatePrecio(id: UUID, request: UpdatePrecioRequest): ProductoResponse {
        val producto = productoRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Producto", id.toString()) }

        actualizarPrecio(producto, request.nuevoPrecio, request.motivo)

        val saved = productoRepository.save(producto)
        return saved.toResponse()
    }

    private fun actualizarPrecio(producto: Producto, nuevoPrecio: java.math.BigDecimal, motivo: String?) {
        val usuarioId = securityUtils.getCurrentUserId()

        // Cerrar precio anterior
        val precioActual = historicoPrecioRepository.findByProductoIdAndFechaFinIsNull(producto.id)
        precioActual?.let {
            it.fechaFin = LocalDate.now().minusDays(1)
            historicoPrecioRepository.save(it)
        }

        // Crear nuevo precio
        val nuevoHistorico = HistoricoPrecioProducto(
            producto = producto,
            precio = nuevoPrecio,
            fechaInicio = LocalDate.now(),
            fechaFin = null,
            motivoCambio = motivo ?: "Cambio de precio",
            usuario = usuarioId?.let { usuarioRepository.findById(it).orElse(null) }
        )
        historicoPrecioRepository.save(nuevoHistorico)

        // Actualizar precio en producto
        producto.precioVenta = nuevoPrecio
    }

    @Transactional
    fun delete(id: UUID) {
        val producto = productoRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Producto", id.toString()) }

        producto.activo = false
        productoRepository.save(producto)
    }

    @Transactional(readOnly = true)
    fun findAllInactivos(): List<ProductoResponse> {
        return productoRepository.findAllByActivoFalse()
            .map { it.toResponse() }
    }

    @Transactional
    fun reactivar(id: UUID): ProductoResponse {
        val producto = productoRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Producto", id.toString()) }

        if (producto.activo) {
            throw IllegalStateException("El producto ya está activo")
        }

        producto.activo = true
        val saved = productoRepository.save(producto)
        return saved.toResponse()
    }

    @Transactional
    fun createBatch(requests: List<CreateProductoRequest>): BatchProductoResponse {
        val errores = mutableListOf<ProductoError>()
        val productosAInsertar = mutableListOf<Producto>()

        val nombresEnBatch = mutableSetOf<String>()
        val codigosEnBatch = mutableSetOf<String>()

        val codigosUnicos = requests.mapNotNull { it.codigo?.trim() }.toSet()
        val nombresUnicos = requests.map { it.nombre.trim() }.toSet()

        val codigosExistentes = if (codigosUnicos.isNotEmpty()) {
            productoRepository.findAllByCodigoIn(codigosUnicos).mapNotNull { it.codigo }.toSet()
        } else {
            emptySet()
        }

        val nombresExistentes = if (nombresUnicos.isNotEmpty()) {
            productoRepository.findAllByNombreIn(nombresUnicos).map { it.nombre }.toSet()
        } else {
            emptySet()
        }

        requests.forEachIndexed { index, request ->
            try {
                val nombreNormalizado = request.nombre.trim()
                if (!nombresEnBatch.add(nombreNormalizado.lowercase())) {
                    throw ResourceAlreadyExistsException("Producto", "nombre", request.nombre)
                }

                request.codigo?.let { codigo ->
                    val codigoNormalizado = codigo.trim()
                    if (!codigosEnBatch.add(codigoNormalizado.lowercase())) {
                        throw ResourceAlreadyExistsException("Producto", "código", codigo)
                    }
                }

                request.codigo?.let { codigo ->
                    if (codigosExistentes.contains(codigo.trim())) {
                        throw ResourceAlreadyExistsException("Producto", "código", codigo)
                    }
                }

                if (nombresExistentes.contains(nombreNormalizado)) {
                    throw ResourceAlreadyExistsException("Producto", "nombre", request.nombre)
                }

                val sedeCocina = request.sedeCocinaId?.let { id ->
                    sedeRepository.findByActivoTrueAndId(id)
                        ?: throw ResourceNotFoundException("Sede", id.toString())
                }

                val producto = Producto(
                    nombre = nombreNormalizado,
                    descripcion = request.descripcion,
                    codigo = request.codigo?.trim(),
                    sedeCocina = sedeCocina,
                    categoria = Producto.CategoriaProducto.valueOf(request.categoria),
                    tipo = Producto.TipoProducto.valueOf(request.tipo),
                    precioVenta = request.precioVenta,
                    imagenUrl = request.imagenUrl,
                    activo = true,
                    esExtraSugerible = request.esExtraSugerible
                )

                productosAInsertar.add(producto)
            } catch (ex: Exception) {
                errores.add(
                    ProductoError(
                        index = index,
                        nombreProducto = request.nombre,
                        error = ex.message ?: "Error desconocido"
                    )
                )
            }
        }

        val productosGuardados = productoRepository.saveAll(productosAInsertar)

        // Crear históricos solo para productos con precio
        val usuarioId = securityUtils.getCurrentUserId()
        val historicos = productosGuardados
            .filter { it.precioVenta != null }
            .map { saved ->
                HistoricoPrecioProducto(
                    producto = saved,
                    precio = saved.precioVenta!!,
                    fechaInicio = LocalDate.now(),
                    fechaFin = null,
                    motivoCambio = "Precio inicial",
                    usuario = usuarioId?.let { usuarioRepository.findById(it).orElse(null) }
                )
            }
        if (historicos.isNotEmpty()) {
            historicoPrecioRepository.saveAll(historicos)
        }

        val creados = productosGuardados.map { it.toResponse() }
        val resumen = ResumenBatch(
            totalRecibidos = requests.size,
            totalCreados = creados.size,
            totalErrores = errores.size,
            exitoso = errores.isEmpty()
        )

        return BatchProductoResponse(
            creados = creados,
            errores = errores,
            resumen = resumen
        )
    }

    // Extension functions
    private fun Producto.toResponse(): ProductoResponse = ProductoResponse(
        id = this.id,
        nombre = this.nombre,
        descripcion = this.descripcion,
        codigo = this.codigo,
        sedeCocinaId = this.sedeCocina?.id,
        sedeCocinaNombre = this.sedeCocina?.nombre,
        categoria = this.categoria.name,
        tipo = this.tipo.name,
        precioVenta = this.precioVenta,
        imagenUrl = this.imagenUrl,
        activo = this.activo,
        esExtraSugerible = this.esExtraSugerible,
        createdAt = this.createdAt
    )

    private fun HistoricoPrecioProducto.toResponse(): HistoricoPrecioResponse = HistoricoPrecioResponse(
        id = this.id,
        precio = this.precio,
        fechaInicio = this.fechaInicio,
        fechaFin = this.fechaFin,
        motivoCambio = this.motivoCambio,
        usuarioNombre = this.usuario?.let { "${it.nombres} ${it.apellidos}" }
    )

    private data class CategoriaAccumulator(
        var activos: Long = 0,
        var inactivos: Long = 0
    ) {
        val total: Long
            get() = activos + inactivos
    }

    private fun validarReglaExtraSugerible(categoria: Producto.CategoriaProducto, esExtraSugerible: Boolean) {
        if (esExtraSugerible && categoria != Producto.CategoriaProducto.EXTRAS) {
            throw BusinessException("Solo los productos de categoria EXTRAS pueden marcarse como extra sugerible global")
        }
    }
}
