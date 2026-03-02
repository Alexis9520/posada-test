package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.request.*
import com.example.quantifygourmet.dto.response.PagoResponse
import com.example.quantifygourmet.dto.response.PedidoHistorialDiarioResponse
import com.example.quantifygourmet.dto.response.PedidoOperativoActividadResponse
import com.example.quantifygourmet.dto.response.PedidoOperativoResponse
import com.example.quantifygourmet.dto.response.PedidoResumenCobrosResponse
import com.example.quantifygourmet.dto.response.PedidoResponse
import com.example.quantifygourmet.security.SecurityUtils
import com.example.quantifygourmet.service.CajaService
import com.example.quantifygourmet.service.PedidoService
import com.example.quantifygourmet.service.PrecuentaPdfService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.web.bind.annotation.*
import java.util.*

@RestController
@RequestMapping("/api/v1/pedidos")
@Tag(name = "Pedidos", description = "Gestión de pedidos del restaurante")
@SecurityRequirement(name = "bearerAuth")
class PedidoController(
    private val pedidoService: PedidoService,
    private val cajaService: CajaService,
    private val securityUtils: SecurityUtils,
    private val precuentaPdfService: PrecuentaPdfService
) {

    @GetMapping
    @Operation(summary = "Listar todos los pedidos")
    fun findAll(): ResponseEntity<List<PedidoResponse>> {
        return ResponseEntity.ok(pedidoService.findAll())
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener pedido por ID")
    fun findById(@PathVariable id: UUID): ResponseEntity<PedidoResponse> {
        return ResponseEntity.ok(pedidoService.findById(id))
    }

    @GetMapping("/{id}/resumen-cobros")
    @PreAuthorize("hasRole('CAJA') or hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Obtener resumen de cobros por pedido")
    fun getResumenCobros(@PathVariable id: UUID): ResponseEntity<PedidoResumenCobrosResponse> {
        return ResponseEntity.ok(pedidoService.getResumenCobrosByPedidoId(id))
    }

    @GetMapping("/sede/{sedeId}")
    @Operation(summary = "Listar pedidos por sede")
    fun findBySede(@PathVariable sedeId: UUID): ResponseEntity<List<PedidoResponse>> {
        return ResponseEntity.ok(pedidoService.findBySede(sedeId))
    }

    @GetMapping("/sede/{sedeId}/activos")
    @Operation(summary = "Listar pedidos activos de una sede")
    fun findPedidosActivos(@PathVariable sedeId: UUID): ResponseEntity<List<PedidoResponse>> {
        return ResponseEntity.ok(pedidoService.findPedidosActivosBySede(sedeId))
    }

    @GetMapping("/sede/{sedeId}/pendientes-pago")
    @Operation(summary = "Listar pedidos pendientes de pago por sede")
    fun findPendientesPagoBySede(@PathVariable sedeId: UUID): ResponseEntity<List<PedidoResponse>> {
        return ResponseEntity.ok(pedidoService.findPendientesPagoBySede(sedeId))
    }

    @GetMapping("/sede/{sedeId}/operativos")
    @Operation(summary = "Listar cola operativa de pedidos por sede")
    fun findOperativosBySede(
        @PathVariable sedeId: UUID,
        @RequestParam(required = false) tipos: String?,
        @RequestParam(defaultValue = "true") onlyActive: Boolean,
        @RequestParam(defaultValue = "ASC") order: String
    ): ResponseEntity<List<PedidoOperativoResponse>> {
        return ResponseEntity.ok(
            pedidoService.findOperativosBySede(
                sedeId = sedeId,
                tipos = tipos,
                onlyActive = onlyActive,
                order = order
            )
        )
    }

    @GetMapping("/sede/{sedeId}/operativos/actividades")
    @Operation(summary = "Listar cola operativa cronologica por actividades")
    fun findOperativeActivitiesBySede(
        @PathVariable sedeId: UUID,
        @RequestParam(required = false) tipos: String?,
        @RequestParam(defaultValue = "true") onlyActive: Boolean,
        @RequestParam(defaultValue = "ASC") order: String
    ): ResponseEntity<List<PedidoOperativoActividadResponse>> {
        return ResponseEntity.ok(
            pedidoService.findOperativeActivitiesBySede(
                sedeId = sedeId,
                tipos = tipos,
                onlyActive = onlyActive,
                order = order
            )
        )
    }

    @GetMapping("/sede/{sedeId}/historial-diario")
    @PreAuthorize("hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA') or hasRole('CAJA')")
    @Operation(summary = "Obtener historial completo de pedidos del día")
    fun findHistorialDiario(
        @PathVariable sedeId: UUID,
        @RequestParam(required = false) fecha: java.time.LocalDate?,
        @RequestParam(required = false) tipos: List<String>?,
        @RequestParam(required = false) estados: List<String>?
    ): ResponseEntity<PedidoHistorialDiarioResponse> {
        return ResponseEntity.ok(
            pedidoService.findHistorialDiario(
                sedeId = sedeId,
                fecha = fecha,
                tipos = tipos,
                estados = estados
            )
        )
    }

    @PostMapping
    @PreAuthorize("hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Crear pedido")
    fun create(@Valid @RequestBody request: CreatePedidoRequest): ResponseEntity<PedidoResponse> {
        return ResponseEntity.status(HttpStatus.CREATED).body(pedidoService.create(request))
    }

    @PostMapping("/{id}/items")
    @PreAuthorize("hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Agregar items a un pedido existente")
    fun addItems(
        @PathVariable id: UUID,
        @Valid @RequestBody request: AddPedidoItemsRequest
    ): ResponseEntity<PedidoResponse> {
        return ResponseEntity.ok(pedidoService.addItems(id, request))
    }

    @PostMapping("/{id}/items/anular")
    @PreAuthorize("hasRole('MOZO') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Anular item (total o parcial) de un pedido activo")
    fun anularItemPedido(
        @PathVariable id: UUID,
        @Valid @RequestBody request: AnularPedidoItemRequest
    ): ResponseEntity<PedidoResponse> {
        val usuarioId = securityUtils.getCurrentUserId()
            ?: throw IllegalStateException("No se pudo obtener el usuario autenticado")
        return ResponseEntity.ok(pedidoService.anularItemPedido(id, request, usuarioId))
    }

    @PostMapping("/{id}/pagar")
    @PreAuthorize("hasRole('CAJA') or hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Pagar pedido usando caja abierta de la sede")
    fun pagarPedido(
        @PathVariable id: UUID,
        @Valid @RequestBody request: RegistrarPagoPedidoRequest
    ): ResponseEntity<PagoResponse> {
        val usuarioId = securityUtils.getCurrentUserId()
            ?: throw IllegalStateException("No se pudo obtener el usuario autenticado")
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(cajaService.pagarPedidoAutomatico(id, usuarioId, request))
    }

    @PostMapping("/{id}/pagar-parcial")
    @PreAuthorize("hasRole('CAJA') or hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Registrar pago parcial de pedido por items/cantidades")
    fun pagarPedidoParcial(
        @PathVariable id: UUID,
        @Valid @RequestBody request: RegistrarPagoParcialPedidoRequest
    ): ResponseEntity<PagoResponse> {
        val usuarioId = securityUtils.getCurrentUserId()
            ?: throw IllegalStateException("No se pudo obtener el usuario autenticado")
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(cajaService.pagarPedidoParcialAutomatico(id, usuarioId, request))
    }

    @PostMapping("/{id}/pago-adelantado")
    @PreAuthorize("hasRole('CAJA') or hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Registrar pago adelantado (pagado completo sin liberar la mesa)")
    fun pagarAdelantado(
        @PathVariable id: UUID,
        @Valid @RequestBody request: RegistrarPagoPedidoRequest
    ): ResponseEntity<PagoResponse> {
        val usuarioId = securityUtils.getCurrentUserId()
            ?: throw IllegalStateException("No se pudo obtener el usuario autenticado")
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(cajaService.pagarAdelantado(id, usuarioId, request))
    }

    @PostMapping("/{id}/cerrar-cuenta")
    @PreAuthorize("hasRole('CAJA') or hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Cerrar cuenta (pasar de PAGO_ADELANTADO a PAGADO y liberar mesa)")
    fun cerrarCuenta(@PathVariable id: UUID): ResponseEntity<PedidoResponse> {
        return ResponseEntity.ok(cajaService.cerrarCuenta(id))
    }

    @PostMapping("/{id}/entregar")
    @PreAuthorize("hasRole('MOZO') or hasRole('ADMIN_SEDE')")
    @Operation(summary = "Marcar pedido como entregado")
    fun marcarEntregado(@PathVariable id: UUID): ResponseEntity<PedidoResponse> {
        return ResponseEntity.ok(pedidoService.marcarEntregado(id))
    }

    @PostMapping("/{id}/items/entregar")
    @PreAuthorize("hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Marcar items específicos como entregados. Si itemIds está vacío, marca todos los pendientes.")
    fun marcarItemsEntregados(
        @PathVariable id: UUID,
        @Valid @RequestBody request: MarcarItemsEntregadosRequest
    ): ResponseEntity<PedidoResponse> {
        return ResponseEntity.ok(pedidoService.marcarItemsEntregados(id, request))
    }

    @PostMapping("/{id}/anular")
    @PreAuthorize("hasRole('CAJA') or hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Anular pedido")
    fun anularPedido(
        @PathVariable id: UUID,
        @Valid @RequestBody request: AnularPedidoRequest
    ): ResponseEntity<PedidoResponse> {
        val usuarioId = securityUtils.getCurrentUserId()
            ?: throw IllegalStateException("No se pudo obtener el usuario autenticado")
        return ResponseEntity.ok(pedidoService.anularPedido(id, request, usuarioId))
    }

    @PatchMapping("/{id}/editar")
    @PreAuthorize("hasRole('CAJA') or hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Editar datos de pedido")
    fun editarPedido(
        @PathVariable id: UUID,
        @RequestBody request: EditPedidoRequest
    ): ResponseEntity<PedidoResponse> {
        return ResponseEntity.ok(pedidoService.editarPedido(id, request))
    }

    @GetMapping("/{id}/precuenta/pdf")
    @PreAuthorize("hasRole('CAJA') or hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Generar precuenta en PDF")
    fun generarPrecuentaPdf(@PathVariable id: UUID): ResponseEntity<ByteArray> {
        val pdfBytes = precuentaPdfService.generarPrecuentaPdf(id)
        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .header("Content-Disposition", "inline; filename=precuenta-$id.pdf")
            .body(pdfBytes)
    }

    @GetMapping("/{id}/ticket-venta/pdf")
    @PreAuthorize("hasRole('CAJA') or hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Generar ticket de venta en PDF")
    fun generarTicketVentaPdf(@PathVariable id: UUID): ResponseEntity<ByteArray> {
        val pdfBytes = precuentaPdfService.generarTicketVentaPdf(id)
        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .header("Content-Disposition", "inline; filename=ticket-venta-$id.pdf")
            .body(pdfBytes)
    }
}
