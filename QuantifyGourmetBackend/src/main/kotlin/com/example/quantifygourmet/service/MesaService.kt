package com.example.quantifygourmet.service

import com.example.quantifygourmet.dto.request.CreateMesaRequest
import com.example.quantifygourmet.dto.request.UpdateMesaEstadoRequest
import com.example.quantifygourmet.dto.response.MesaResponse
import com.example.quantifygourmet.dto.response.MesasPorEstadoResponse
import com.example.quantifygourmet.entity.Mesa
import com.example.quantifygourmet.entity.Pedido
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.exception.ResourceAlreadyExistsException
import com.example.quantifygourmet.exception.ResourceNotFoundException
import com.example.quantifygourmet.repository.MesaRepository
import com.example.quantifygourmet.repository.PedidoRepository
import com.example.quantifygourmet.repository.SedeRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.*

@Service
class MesaService(
    private val mesaRepository: MesaRepository,
    private val pedidoRepository: PedidoRepository,
    private val sedeRepository: SedeRepository,
    private val webSocketService: WebSocketService
) {

    @Transactional(readOnly = true)
    fun findAll(): List<MesaResponse> {
        return mesaRepository.findAll().map { it.toResponse() }
    }

    @Transactional
    fun findById(id: UUID): MesaResponse {
        val mesa = mesaRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Mesa", id.toString()) }
        return sincronizarPedidoActualSiCorresponde(mesa).toResponse()
    }

    @Transactional
    fun findBySede(sedeId: UUID): List<MesaResponse> {
        return mesaRepository.findAllBySedeId(sedeId)
            .map { sincronizarPedidoActualSiCorresponde(it).toResponse() }
    }

    @Transactional(readOnly = true)
    fun findBySedeAndEstado(sedeId: UUID, estado: String): List<MesaResponse> {
        val estadoEnum = Mesa.EstadoMesa.valueOf(estado)
        return mesaRepository.findAllBySedeIdAndEstado(sedeId, estadoEnum)
            .map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun getResumenPorEstado(sedeId: UUID): MesasPorEstadoResponse {
        val mesas = mesaRepository.findAllBySedeId(sedeId)

        return MesasPorEstadoResponse(
            total = mesas.size,
            libres = mesas.count { it.estado == Mesa.EstadoMesa.LIBRE },
            ocupadas = mesas.count { it.estado == Mesa.EstadoMesa.OCUPADA },
            reservadas = mesas.count { it.estado == Mesa.EstadoMesa.RESERVADA },
            inactivas = mesas.count { it.estado == Mesa.EstadoMesa.INACTIVA }
        )
    }

    @Transactional(readOnly = true)
    fun findAllInactivas(): List<MesaResponse> {
        return mesaRepository.findAllByEstado(Mesa.EstadoMesa.INACTIVA)
            .map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun findInactivasBySede(sedeId: UUID): List<MesaResponse> {
        return mesaRepository.findAllBySedeIdAndEstado(sedeId, Mesa.EstadoMesa.INACTIVA)
            .map { it.toResponse() }
    }

    @Transactional
    fun create(sedeId: UUID, request: CreateMesaRequest): MesaResponse {
        val sede = sedeRepository.findByActivoTrueAndId(sedeId)
            ?: throw ResourceNotFoundException("Sede", sedeId.toString())

        // Validar que no exista una mesa con el mismo número en la misma sede
        if (mesaRepository.existsBySedeIdAndNumero(sedeId, request.numero)) {
            throw ResourceAlreadyExistsException("Mesa", "número", request.numero)
        }

        val mesa = Mesa(
            sede = sede,
            numero = request.numero,
            capacidad = request.capacidad,
            ubicacion = request.ubicacion,
            estado = Mesa.EstadoMesa.LIBRE,
            posX = request.posX,
            posY = request.posY,
            forma = Mesa.FormaMesa.valueOf(request.forma),
            rotation = request.rotation,
            width = request.width,
            height = request.height
        )

        val saved = mesaRepository.save(mesa)
        
        // Notificar por WebSocket
        webSocketService.notificarMesaCreada(saved)
        
        return saved.toResponse()
    }

    @Transactional
    fun update(id: UUID, request: CreateMesaRequest): MesaResponse {
        val mesa = mesaRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Mesa", id.toString()) }

        // Validar número único (excepto si es la misma mesa)
        val existeOtra = mesaRepository.findBySedeIdAndNumero(mesa.sede.id, request.numero)
        if (existeOtra != null && existeOtra.id != id) {
            throw ResourceAlreadyExistsException("Mesa", "número", request.numero)
        }

        // No permitir modificar dimensiones/posición si está ocupada (opcional, pero recomendado)
        // Por ahora lo permitimos para corregir layouts en vivo

        mesa.numero = request.numero
        mesa.capacidad = request.capacidad
        mesa.ubicacion = request.ubicacion
        mesa.posX = request.posX
        mesa.posY = request.posY
        mesa.forma = Mesa.FormaMesa.valueOf(request.forma)
        mesa.rotation = request.rotation
        mesa.width = request.width
        mesa.height = request.height

        val saved = mesaRepository.save(mesa)
        
        // Notificar por WebSocket
        webSocketService.notificarMesaActualizada(saved)
        
        return saved.toResponse()
    }

    @Transactional
    fun updateEstado(id: UUID, request: UpdateMesaEstadoRequest): MesaResponse {
        val mesa = mesaRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Mesa", id.toString()) }

        val nuevoEstado = Mesa.EstadoMesa.valueOf(request.estado)
        val estadoAnterior = mesa.estado

        // Validaciones de cambio de estado
        when (mesa.estado) {
            Mesa.EstadoMesa.OCUPADA -> {
                if (nuevoEstado !in listOf(Mesa.EstadoMesa.LIBRE, Mesa.EstadoMesa.INACTIVA)) {
                    throw BusinessException("Mesa ocupada solo puede pasar a LIBRE o INACTIVA")
                }
                if (nuevoEstado == Mesa.EstadoMesa.LIBRE) {
                    mesa.pedidoActual = null
                }
            }
            Mesa.EstadoMesa.RESERVADA -> {
                if (nuevoEstado !in listOf(Mesa.EstadoMesa.LIBRE, Mesa.EstadoMesa.OCUPADA, Mesa.EstadoMesa.INACTIVA)) {
                    throw BusinessException("Mesa reservada solo puede pasar a LIBRE, OCUPADA o INACTIVA")
                }
            }
            Mesa.EstadoMesa.INACTIVA -> {
                if (nuevoEstado != Mesa.EstadoMesa.LIBRE) {
                    throw BusinessException("Mesa inactiva solo puede pasar a LIBRE (usar endpoint de reactivar)")
                }
            }
            Mesa.EstadoMesa.LIBRE -> {
                // Libre puede pasar a cualquier estado
            }
        }

        mesa.estado = nuevoEstado
        val saved = mesaRepository.save(mesa)
        
        // Notificar por WebSocket
        webSocketService.notificarMesaEstadoCambiado(saved, estadoAnterior)
        
        return saved.toResponse()
    }

    @Transactional
    fun reactivar(id: UUID): MesaResponse {
        val mesa = mesaRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Mesa", id.toString()) }

        if (mesa.estado != Mesa.EstadoMesa.INACTIVA) {
            throw BusinessException("Solo se puede reactivar una mesa inactiva")
        }

        mesa.estado = Mesa.EstadoMesa.LIBRE
        val saved = mesaRepository.save(mesa)
        
        // Notificar por WebSocket
        webSocketService.notificarMesaReactivada(saved)
        
        return saved.toResponse()
    }

    @Transactional
    fun delete(id: UUID) {
        val mesa = mesaRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Mesa", id.toString()) }

        if (mesa.estado == Mesa.EstadoMesa.OCUPADA) {
            throw BusinessException("No se puede marcar como inactiva una mesa ocupada")
        }

        mesa.estado = Mesa.EstadoMesa.INACTIVA
        mesa.pedidoActual = null
        val saved = mesaRepository.save(mesa)
        
        // Notificar por WebSocket
        webSocketService.notificarMesaEliminada(saved)
    }

    // Extension function para convertir a response
    private fun Mesa.toResponse(): MesaResponse = MesaResponse(
        id = this.id,
        sedeId = this.sede.id,
        sedeNombre = this.sede.nombre,
        numero = this.numero,
        capacidad = this.capacidad,
        ubicacion = this.ubicacion,
        estado = this.estado.name,
        pedidoActualId = this.pedidoActual?.id,
        pedidoActualCodigo = this.pedidoActual?.codigo,
        qrCode = this.qrCode,
        posX = this.posX,
        posY = this.posY,
        rotation = this.rotation,
        width = this.width,
        height = this.height,
        forma = this.forma.name,
        createdAt = this.createdAt
    )

    private fun sincronizarPedidoActualSiCorresponde(mesa: Mesa): Mesa {
        if (mesa.estado != Mesa.EstadoMesa.OCUPADA) return mesa

        val pedidoActual = mesa.pedidoActual
        val pedidoActualEsVigente = pedidoActual?.estado in listOf(Pedido.EstadoPedido.PENDIENTE, Pedido.EstadoPedido.ENTREGADO)
        if (pedidoActualEsVigente) return mesa

        val pedidoVigente = pedidoRepository.findFirstByMesaIdAndEstadoInOrderByHoraCreacionDesc(
            mesa.id,
            listOf(Pedido.EstadoPedido.PENDIENTE, Pedido.EstadoPedido.ENTREGADO)
        )

        if (pedidoVigente != null) {
            mesa.pedidoActual = pedidoVigente
            return mesaRepository.save(mesa)
        }

        // Si la mesa esta ocupada pero no existe pedido activo, la normalizamos a LIBRE.
        mesa.pedidoActual = null
        mesa.estado = Mesa.EstadoMesa.LIBRE
        return mesaRepository.save(mesa)
    }
}
