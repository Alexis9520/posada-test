package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.response.*
import com.example.quantifygourmet.service.DashboardService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import org.springframework.format.annotation.DateTimeFormat
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.validation.annotation.Validated
import org.springframework.web.bind.annotation.*
import java.time.LocalDate
import java.util.*

@Validated
@RestController
@RequestMapping("/api/v1/dashboard")
@Tag(name = "Dashboard", description = "Métricas y KPIs para el panel de administración")
@PreAuthorize("hasRole('ADMIN_SISTEMA') or hasRole('ADMIN_SEDE')")
class DashboardController(
    private val dashboardService: DashboardService
) {

    @GetMapping("/kpis")
    @Operation(summary = "Obtiene los KPIs principales del dashboard con tendencias")
    fun getKpis(
        @Parameter(description = "ID de la sede (null para todas)")
        @RequestParam(required = false) sedeId: UUID?,
        
        @Parameter(description = "Período: HOY, AYER, ULTIMOS_7_DIAS, ESTE_MES, RANGO")
        @RequestParam(defaultValue = "HOY") periodo: String,
        
        @Parameter(description = "Fecha inicio (requerido si período = RANGO)")
        @RequestParam(required = false) 
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaInicio: LocalDate?,
        
        @Parameter(description = "Fecha fin (requerido si período = RANGO)")
        @RequestParam(required = false) 
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaFin: LocalDate?
    ): ResponseEntity<DashboardKpisResponse> {
        return ResponseEntity.ok(
            dashboardService.getKpis(sedeId, periodo, fechaInicio, fechaFin)
        )
    }

    @GetMapping("/ventas-por-hora")
    @Operation(summary = "Obtiene las ventas por hora para un día específico")
    fun getVentasPorHora(
        @Parameter(description = "ID de la sede (null para todas)")
        @RequestParam(required = false) sedeId: UUID?,
        
        @Parameter(description = "Fecha a consultar")
        @RequestParam 
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fecha: LocalDate
    ): ResponseEntity<List<VentaHoraResponse>> {
        return ResponseEntity.ok(
            dashboardService.getVentasPorHora(sedeId, fecha)
        )
    }

    @GetMapping("/ventas-por-hora-periodo")
    @Operation(summary = "Obtiene las ventas por hora agregadas para un periodo")
    fun getVentasPorHoraPeriodo(
        @Parameter(description = "ID de la sede (null para todas)")
        @RequestParam(required = false) sedeId: UUID?,

        @Parameter(description = "Período: HOY, AYER, ULTIMOS_7_DIAS, ESTE_MES, RANGO")
        @RequestParam(defaultValue = "HOY") periodo: String,

        @Parameter(description = "Fecha inicio (requerido si período = RANGO)")
        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaInicio: LocalDate?,

        @Parameter(description = "Fecha fin (requerido si período = RANGO)")
        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaFin: LocalDate?
    ): ResponseEntity<List<VentaHoraResponse>> {
        return ResponseEntity.ok(
            dashboardService.getVentasPorHoraPeriodo(sedeId, periodo, fechaInicio, fechaFin)
        )
    }

    @GetMapping("/top-productos")
    @Operation(summary = "Obtiene los productos más vendidos")
    fun getTopProductos(
        @Parameter(description = "ID de la sede (null para todas)")
        @RequestParam(required = false) sedeId: UUID?,
        
        @Parameter(description = "Fecha inicio")
        @RequestParam 
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaInicio: LocalDate,
        
        @Parameter(description = "Fecha fin")
        @RequestParam 
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaFin: LocalDate,
        
        @Parameter(description = "Cantidad de productos a retornar")
        @RequestParam(defaultValue = "10") 
        @Min(value = 1, message = "El límite debe ser al menos 1")
        @Max(value = 50, message = "El límite no puede exceder 50")
        limit: Int
    ): ResponseEntity<List<TopProductoResponse>> {
        return ResponseEntity.ok(
            dashboardService.getTopProductos(sedeId, fechaInicio, fechaFin, limit)
        )
    }

    @GetMapping("/top-mozos")
    @Operation(summary = "Obtiene el ranking de mozos con métricas de rendimiento")
    fun getTopMozos(
        @Parameter(description = "ID de la sede (null para todas)")
        @RequestParam(required = false) sedeId: UUID?,
        
        @Parameter(description = "Fecha inicio")
        @RequestParam 
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaInicio: LocalDate,
        
        @Parameter(description = "Fecha fin")
        @RequestParam 
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaFin: LocalDate,
        
        @Parameter(description = "Cantidad de mozos a retornar")
        @RequestParam(defaultValue = "10") 
        @Min(value = 1, message = "El límite debe ser al menos 1")
        @Max(value = 50, message = "El límite no puede exceder 50")
        limit: Int
    ): ResponseEntity<List<TopMozoResponse>> {
        return ResponseEntity.ok(
            dashboardService.getTopMozos(sedeId, fechaInicio, fechaFin, limit)
        )
    }

    @GetMapping("/picos-demanda")
    @Operation(summary = "Obtiene los picos de demanda para el heatmap")
    fun getPicosDemanda(
        @Parameter(description = "ID de la sede (null para todas)")
        @RequestParam(required = false) sedeId: UUID?,
        
        @Parameter(description = "Cantidad de días a analizar (1-90)")
        @RequestParam(defaultValue = "30") 
        @Min(value = 1, message = "Mínimo 1 día")
        @Max(value = 90, message = "Máximo 90 días")
        dias: Int
    ): ResponseEntity<List<PicoDemandaResponse>> {
        return ResponseEntity.ok(
            dashboardService.getPicosDemanda(sedeId, dias)
        )
    }

    @GetMapping("/tipos-pedido")
    @Operation(summary = "Obtiene la distribución de tipos de pedido")
    fun getTiposPedido(
        @Parameter(description = "ID de la sede (null para todas)")
        @RequestParam(required = false) sedeId: UUID?,
        
        @Parameter(description = "Fecha inicio")
        @RequestParam 
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaInicio: LocalDate,
        
        @Parameter(description = "Fecha fin")
        @RequestParam 
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaFin: LocalDate
    ): ResponseEntity<List<TipoPedidoResponse>> {
        return ResponseEntity.ok(
            dashboardService.getTiposPedido(sedeId, fechaInicio, fechaFin)
        )
    }

    @GetMapping("/metodos-pago")
    @Operation(summary = "Obtiene la distribución de métodos de pago")
    fun getMetodosPago(
        @Parameter(description = "ID de la sede (null para todas)")
        @RequestParam(required = false) sedeId: UUID?,
        
        @Parameter(description = "Fecha inicio")
        @RequestParam 
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaInicio: LocalDate,
        
        @Parameter(description = "Fecha fin")
        @RequestParam 
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) fechaFin: LocalDate
    ): ResponseEntity<List<MetodoPagoResponse>> {
        return ResponseEntity.ok(
            dashboardService.getMetodosPago(sedeId, fechaInicio, fechaFin)
        )
    }

    @GetMapping("/estado-mesas")
    @Operation(summary = "Obtiene el estado actual de las mesas")
    fun getEstadoMesas(
        @Parameter(description = "ID de la sede (null para todas)")
        @RequestParam(required = false) sedeId: UUID?
    ): ResponseEntity<EstadoMesasResponse> {
        return ResponseEntity.ok(
            dashboardService.getEstadoMesas(sedeId)
        )
    }
}
