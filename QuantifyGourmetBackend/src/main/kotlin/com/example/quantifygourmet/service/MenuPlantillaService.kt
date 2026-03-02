package com.example.quantifygourmet.service

import com.example.quantifygourmet.dto.request.AddMenuPlantillaItemRequest
import com.example.quantifygourmet.dto.request.CreateMenuPlantillaRequest
import com.example.quantifygourmet.dto.request.UpdateMenuPlantillaItemRequest
import com.example.quantifygourmet.dto.request.UpdateMenuPlantillaRequest
import com.example.quantifygourmet.dto.response.MenuPlantillaItemResponse
import com.example.quantifygourmet.dto.response.MenuPlantillaResponse
import com.example.quantifygourmet.dto.response.MenuPlantillaSummaryResponse
import com.example.quantifygourmet.entity.MenuPlantilla
import com.example.quantifygourmet.entity.MenuPlantillaItem
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.exception.ResourceNotFoundException
import com.example.quantifygourmet.repository.MenuPlantillaItemRepository
import com.example.quantifygourmet.repository.MenuPlantillaRepository
import com.example.quantifygourmet.repository.ProductoRepository
import com.example.quantifygourmet.repository.SedeRepository
import com.example.quantifygourmet.repository.UsuarioRepository
import com.example.quantifygourmet.security.SecurityUtils
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
class MenuPlantillaService(
    private val plantillaRepository: MenuPlantillaRepository,
    private val plantillaItemRepository: MenuPlantillaItemRepository,
    private val productoRepository: ProductoRepository,
    private val sedeRepository: SedeRepository,
    private val usuarioRepository: UsuarioRepository,
    private val securityUtils: SecurityUtils
) {

    @Transactional(readOnly = true)
    fun findAll(): List<MenuPlantillaSummaryResponse> {
        return plantillaRepository.findAllByOrderByNombreAsc()
            .map { it.toSummaryResponse() }
    }

    @Transactional(readOnly = true)
    fun findAllBySede(sedeId: UUID): List<MenuPlantillaSummaryResponse> {
        return plantillaRepository.findAllBySedeIdOrderByNombreAsc(sedeId)
            .map { it.toSummaryResponse() }
    }

    @Transactional(readOnly = true)
    fun findById(id: UUID): MenuPlantillaResponse {
        val plantilla = plantillaRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Plantilla", id.toString()) }
        return plantilla.toResponse()
    }

    @Transactional
    fun create(request: CreateMenuPlantillaRequest): MenuPlantillaResponse {
        val userId = securityUtils.getCurrentUserId()
            ?: throw IllegalStateException("Usuario no autenticado")

        val usuario = usuarioRepository.findById(userId)
            .orElseThrow { ResourceNotFoundException("Usuario", userId.toString()) }

        val sede = sedeRepository.findByActivoTrueAndId(request.sedeId)
            ?: throw ResourceNotFoundException("Sede", request.sedeId.toString())

        if (securityUtils.hasRole("ADMIN_SEDE") && usuario.sede?.id != sede.id) {
            throw BusinessException("No puedes crear plantillas para otra sede")
        }

        val plantilla = MenuPlantilla(
            nombre = request.nombre,
            descripcion = request.descripcion,
            creadoPor = usuario,
            sede = sede
        )

        return plantillaRepository.save(plantilla).toResponse()
    }

    @Transactional
    fun update(id: UUID, request: UpdateMenuPlantillaRequest): MenuPlantillaResponse {
        val plantilla = plantillaRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Plantilla", id.toString()) }

        plantilla.nombre = request.nombre
        plantilla.descripcion = request.descripcion

        return plantillaRepository.save(plantilla).toResponse()
    }

    @Transactional
    fun delete(id: UUID) {
        val plantilla = plantillaRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Plantilla", id.toString()) }

        // Eliminar items primero
        plantillaItemRepository.deleteByPlantillaId(id)
        // Luego eliminar plantilla
        plantillaRepository.delete(plantilla)
    }

    @Transactional
    fun addItem(plantillaId: UUID, request: AddMenuPlantillaItemRequest): MenuPlantillaResponse {
        val plantilla = plantillaRepository.findById(plantillaId)
            .orElseThrow { ResourceNotFoundException("Plantilla", plantillaId.toString()) }

        val producto = productoRepository.findById(request.productoId)
            .orElseThrow { ResourceNotFoundException("Producto", request.productoId.toString()) }

        val sedeCocinaProducto = producto.sedeCocina?.id
            ?: throw BusinessException("El producto ${producto.nombre} no tiene sede de cocina asignada")

        if (sedeCocinaProducto != plantilla.sede.id) {
            throw BusinessException("El producto ${producto.nombre} no pertenece a la sede de la plantilla")
        }

        val item = MenuPlantillaItem(
            plantilla = plantilla,
            producto = producto,
            seccion = request.seccion,
            ordenVisual = request.ordenVisual
        )

        plantillaItemRepository.save(item)
        return findById(plantillaId)
    }

    @Transactional
    fun updateItem(plantillaId: UUID, itemId: UUID, request: UpdateMenuPlantillaItemRequest): MenuPlantillaResponse {
        val item = plantillaItemRepository.findById(itemId)
            .orElseThrow { ResourceNotFoundException("Item de plantilla", itemId.toString()) }

        if (item.plantilla.id != plantillaId) {
            throw IllegalArgumentException("El item no pertenece a esta plantilla")
        }

        request.seccion?.let { item.seccion = it }
        request.ordenVisual?.let { item.ordenVisual = it }

        plantillaItemRepository.save(item)
        return findById(plantillaId)
    }

    @Transactional
    fun removeItem(plantillaId: UUID, itemId: UUID): MenuPlantillaResponse {
        val item = plantillaItemRepository.findById(itemId)
            .orElseThrow { ResourceNotFoundException("Item de plantilla", itemId.toString()) }

        if (item.plantilla.id != plantillaId) {
            throw IllegalArgumentException("El item no pertenece a esta plantilla")
        }

        plantillaItemRepository.delete(item)
        return findById(plantillaId)
    }

    // Extension functions
    private fun MenuPlantilla.toResponse(): MenuPlantillaResponse {
        val itemsList = plantillaItemRepository.findAllByPlantillaIdOrderByOrdenVisualAsc(this.id)
            .map { it.toItemResponse() }

        return MenuPlantillaResponse(
            id = this.id,
            nombre = this.nombre,
            descripcion = this.descripcion,
            sedeId = this.sede.id,
            sedeNombre = this.sede.nombre,
            items = itemsList,
            createdAt = this.createdAt,
            creadoPorNombre = "${this.creadoPor.nombres} ${this.creadoPor.apellidos}"
        )
    }

    private fun MenuPlantilla.toSummaryResponse(): MenuPlantillaSummaryResponse {
        val cantidadItems = plantillaItemRepository.findAllByPlantillaIdOrderByOrdenVisualAsc(this.id).size

        return MenuPlantillaSummaryResponse(
            id = this.id,
            nombre = this.nombre,
            descripcion = this.descripcion,
            sedeId = this.sede.id,
            sedeNombre = this.sede.nombre,
            cantidadItems = cantidadItems,
            createdAt = this.createdAt
        )
    }

    private fun MenuPlantillaItem.toItemResponse(): MenuPlantillaItemResponse {
        return MenuPlantillaItemResponse(
            id = this.id,
            productoId = this.producto.id,
            productoNombre = this.producto.nombre,
            productoCategoria = this.producto.categoria.name,
            precioBase = this.producto.precioVenta,
            seccion = this.seccion,
            ordenVisual = this.ordenVisual,
            imagenUrl = this.producto.imagenUrl
        )
    }
}
