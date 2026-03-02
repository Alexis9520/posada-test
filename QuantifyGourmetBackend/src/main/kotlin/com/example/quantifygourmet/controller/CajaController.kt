package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.request.*
import com.example.quantifygourmet.dto.response.*
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.security.SecurityUtils
import com.example.quantifygourmet.service.CajaService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.web.bind.annotation.*
import java.util.*

@RestController
@RequestMapping("/api/v1/caja")
@Tag(name = "Caja", description = "Gestión de caja, pagos y arqueo")
@SecurityRequirement(name = "bearerAuth")
class CajaController(
    private val cajaService: CajaService,
    private val securityUtils: SecurityUtils
) {

    @GetMapping
    @PreAuthorize("hasRole('ADMIN_SISTEMA') or hasRole('ADMIN_SEDE')")
    @Operation(summary = "Listar todas las cajas")
    fun findAll(): ResponseEntity<List<CajaResponse>> {
        return ResponseEntity.ok(cajaService.findAll())
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener caja por ID")
    fun findById(@PathVariable id: UUID): ResponseEntity<CajaResponse> {
        return ResponseEntity.ok(cajaService.findById(id))
    }

    @GetMapping("/sede/{sedeId}")
    @Operation(summary = "Listar cajas por sede")
    fun findBySede(@PathVariable sedeId: UUID): ResponseEntity<List<CajaResponse>> {
        return ResponseEntity.ok(cajaService.findBySede(sedeId))
    }

    @GetMapping("/sede/{sedeId}/abierta")
    @Operation(summary = "Obtener caja abierta de una sede")
    fun findCajaAbierta(@PathVariable sedeId: UUID): ResponseEntity<CajaResponse?> {
        val caja = cajaService.findCajaAbierta(sedeId)
        return if (caja != null) {
            ResponseEntity.ok(caja)
        } else {
            ResponseEntity.noContent().build()
        }
    }

    @GetMapping("/sede/{sedeId}/hoy")
    @Operation(summary = "Obtener caja del día de una sede (si existe)")
    fun findCajaDelDia(@PathVariable sedeId: UUID): ResponseEntity<CajaResponse?> {
        val caja = cajaService.findCajaDelDia(sedeId)
        return if (caja != null) {
            ResponseEntity.ok(caja)
        } else {
            ResponseEntity.noContent().build()
        }
    }

    @GetMapping("/sede/{sedeId}/puede-abrir")
    @Operation(summary = "Verificar si se puede abrir caja ahora en la sede")
    fun puedeAbrirCajaHoy(@PathVariable sedeId: UUID): ResponseEntity<Map<String, Any>> {
        val resultado = cajaService.puedeAbrirCajaHoy(sedeId)
        return ResponseEntity.ok(resultado)
    }

    @PostMapping("/sede/{sedeId}/abrir")
    @PreAuthorize("hasRole('CAJA') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Abrir caja")
    fun abrirCaja(
        @PathVariable sedeId: UUID,
        @Valid @RequestBody request: AbrirCajaRequest
    ): ResponseEntity<CajaResponse> {
        val usuarioId = securityUtils.getCurrentUserId()
            ?: throw IllegalStateException("No se pudo obtener el usuario autenticado")
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(cajaService.abrirCaja(sedeId, usuarioId, request))
    }

    @PostMapping("/{cajaId}/cerrar")
    @PreAuthorize("hasRole('CAJA') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Cerrar caja")
    fun cerrarCaja(
        @PathVariable cajaId: UUID,
        @Valid @RequestBody request: CerrarCajaRequest
    ): ResponseEntity<CajaResponse> {
        val usuarioId = securityUtils.getCurrentUserId()
            ?: throw IllegalStateException("No se pudo obtener el usuario autenticado")
        return ResponseEntity.ok(cajaService.cerrarCaja(cajaId, usuarioId, request))
    }

    @GetMapping("/{cajaId}/estado")
    @Operation(summary = "Obtener estado actual de la caja")
    fun getEstadoCaja(@PathVariable cajaId: UUID): ResponseEntity<EstadoCajaResponse> {
        return ResponseEntity.ok(cajaService.calcularEstadoCaja(cajaId))
    }

    @PostMapping("/{cajaId}/pago")
    @PreAuthorize("hasRole('CAJA') or hasRole('MOZO') or hasRole('ADMIN_SEDE') or hasRole('ADMIN_SISTEMA')")
    @Operation(summary = "Registrar pago")
    fun registrarPago(
        @PathVariable cajaId: UUID,
        @Valid @RequestBody request: RegistrarPagoRequest
    ): ResponseEntity<PagoResponse> {
        val usuarioId = securityUtils.getCurrentUserId()
            ?: throw IllegalStateException("No se pudo obtener el usuario autenticado")
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(cajaService.registrarPago(cajaId, usuarioId, request))
    }

    @GetMapping("/{cajaId}/pagos")
    @Operation(summary = "Listar pagos de una caja")
    fun findPagosByCaja(
        @PathVariable cajaId: UUID,
        @RequestParam(name = "view", defaultValue = "flat") view: String
    ): ResponseEntity<Any> {
        return when (view.lowercase()) {
            "flat" -> ResponseEntity.ok(cajaService.findPagosByCaja(cajaId))
            "grouped" -> ResponseEntity.ok(cajaService.findPagosByCajaGrouped(cajaId))
            else -> throw BusinessException("Parametro view invalido. Valores permitidos: flat, grouped")
        }
    }

    @PostMapping("/{cajaId}/movimiento")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Registrar movimiento de caja (entrada/salida)")
    fun registrarMovimiento(
        @PathVariable cajaId: UUID,
        @Valid @RequestBody request: MovimientoCajaRequest
    ): ResponseEntity<MovimientoCajaResponse> {
        val usuarioId = securityUtils.getCurrentUserId()
            ?: throw IllegalStateException("No se pudo obtener el usuario autenticado")
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(cajaService.registrarMovimiento(cajaId, usuarioId, request))
    }

    @GetMapping("/{cajaId}/movimientos")
    @Operation(summary = "Listar movimientos de caja")
    fun findMovimientosByCaja(@PathVariable cajaId: UUID): ResponseEntity<List<MovimientoCajaResponse>> {
        return ResponseEntity.ok(cajaService.findMovimientosByCaja(cajaId))
    }

    @GetMapping("/{cajaId}/pedidos-anulados")
    @Operation(summary = "Listar pedidos anulados en el turno de caja")
    fun findPedidosAnuladosByCaja(@PathVariable cajaId: UUID): ResponseEntity<List<PedidoAnuladoAuditResponse>> {
        return ResponseEntity.ok(cajaService.findPedidosAnuladosByCaja(cajaId))
    }

    @GetMapping("/{cajaId}/items-anulados")
    @Operation(summary = "Listar items anulados en el turno de caja")
    fun findItemsAnuladosByCaja(@PathVariable cajaId: UUID): ResponseEntity<List<PedidoItemAnuladoAuditResponse>> {
        return ResponseEntity.ok(cajaService.findItemsAnuladosByCaja(cajaId))
    }
}
