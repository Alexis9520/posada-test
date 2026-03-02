package com.example.quantifygourmet.service

import com.example.quantifygourmet.dto.request.CreateSedeRequest
import com.example.quantifygourmet.dto.response.SedeResponse
import com.example.quantifygourmet.entity.Sede
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.exception.ResourceAlreadyExistsException
import com.example.quantifygourmet.exception.ResourceNotFoundException
import com.example.quantifygourmet.repository.SedeRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.*

@Service
class SedeService(
    private val sedeRepository: SedeRepository
) {

    @Transactional(readOnly = true)
    fun findAll(incluirInactivos: Boolean = false): List<SedeResponse> {
        val sedes = if (incluirInactivos) {
            sedeRepository.findAll()
        } else {
            sedeRepository.findAllByActivoTrue()
        }
        return sedes.map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun findById(id: UUID, incluirInactivos: Boolean = false): SedeResponse {
        val sede = if (incluirInactivos) {
            sedeRepository.findById(id).orElseThrow { ResourceNotFoundException("Sede", id.toString()) }
        } else {
            sedeRepository.findByActivoTrueAndId(id)
                ?: throw ResourceNotFoundException("Sede", id.toString())
        }
        return sede.toResponse()
    }

    @Transactional
    fun create(request: CreateSedeRequest): SedeResponse {
        // Validar tipo permitido (RESTAURANTE, POLLERIA y DELIVERY_HUB)
        val tipoSede = try {
            Sede.TipoSede.valueOf(request.tipo)
        } catch (e: IllegalArgumentException) {
            throw BusinessException("Tipo de sede inválido. Solo se permiten: RESTAURANTE, POLLERIA, DELIVERY_HUB")
        }

        if (tipoSede !in listOf(Sede.TipoSede.RESTAURANTE, Sede.TipoSede.POLLERIA, Sede.TipoSede.DELIVERY_HUB)) {
            throw BusinessException("Tipo de sede no permitido. Solo se permiten: RESTAURANTE, POLLERIA, DELIVERY_HUB")
        }

        // Validar que no exista una sede con el mismo nombre
        val existe = sedeRepository.findAll().any {
            it.nombre.equals(request.nombre, ignoreCase = true) && it.activo
        }
        if (existe) {
            throw ResourceAlreadyExistsException("Sede", "nombre", request.nombre)
        }

        val sede = Sede(
            nombre = request.nombre,
            tipo = tipoSede,
            direccion = request.direccion,
            telefono = request.telefono
        )

        val saved = sedeRepository.save(sede)
        return saved.toResponse()
    }

    @Transactional
    fun update(id: UUID, request: CreateSedeRequest): SedeResponse {
        val sede = sedeRepository.findByActivoTrueAndId(id)
            ?: throw ResourceNotFoundException("Sede", id.toString())

        // Validar tipo permitido (RESTAURANTE, POLLERIA y DELIVERY_HUB)
        val tipoSede = try {
            Sede.TipoSede.valueOf(request.tipo)
        } catch (e: IllegalArgumentException) {
            throw BusinessException("Tipo de sede inválido. Solo se permiten: RESTAURANTE, POLLERIA, DELIVERY_HUB")
        }

        if (tipoSede !in listOf(Sede.TipoSede.RESTAURANTE, Sede.TipoSede.POLLERIA, Sede.TipoSede.DELIVERY_HUB)) {
            throw BusinessException("Tipo de sede no permitido. Solo se permiten: RESTAURANTE, POLLERIA, DELIVERY_HUB")
        }

        // Validar nombre único (excepto si es la misma sede)
        val existeOtra = sedeRepository.findAll().any {
            it.nombre.equals(request.nombre, ignoreCase = true)
                    && it.activo
                    && it.id != id
        }
        if (existeOtra) {
            throw ResourceAlreadyExistsException("Sede", "nombre", request.nombre)
        }

        sede.nombre = request.nombre
        sede.tipo = tipoSede
        sede.direccion = request.direccion
        sede.telefono = request.telefono

        val saved = sedeRepository.save(sede)
        return saved.toResponse()
    }

    @Transactional
    fun delete(id: UUID) {
        val sede = sedeRepository.findByActivoTrueAndId(id)
            ?: throw ResourceNotFoundException("Sede", id.toString())
        sede.activo = false
        sedeRepository.save(sede)
    }

    @Transactional
    fun restore(id: UUID) {
        val sede = sedeRepository.findById(id).orElseThrow { ResourceNotFoundException("Sede", id.toString()) }
        if (sede.activo) {
            throw BusinessException("La sede ya se encuentra activa")
        }
        sede.activo = true
        sedeRepository.save(sede)
    }

    // Extension function para convertir a response
    private fun Sede.toResponse(): SedeResponse = SedeResponse(
        id = this.id,
        nombre = this.nombre,
        tipo = this.tipo.name,
        direccion = this.direccion,
        telefono = this.telefono,
        activo = this.activo,
        createdAt = this.createdAt
    )
}
