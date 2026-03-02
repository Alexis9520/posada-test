package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.request.SetupAdminRequest
import com.example.quantifygourmet.dto.response.SuccessResponseDto
import com.example.quantifygourmet.dto.response.UsuarioResponse
import com.example.quantifygourmet.service.SetupService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*

/**
 * Controller para el setup inicial del sistema
 * 
 * Estos endpoints son PÚBLICOS y solo funcionan cuando el sistema
 * no tiene usuarios registrados (estado inicial)
 */
@RestController
@RequestMapping("/api/v1/setup")
@Tag(name = "Setup", description = "Configuración inicial del sistema (público)")
class SetupController(
    private val setupService: SetupService
) {

    /**
     * Verifica el estado de inicialización del sistema
     * PÚBLICO - No requiere autenticación
     */
    @GetMapping("/status")
    @Operation(
        summary = "Verificar estado del sistema",
        description = "Indica si el sistema ya fue inicializado con al menos un usuario"
    )
    fun getStatus(): ResponseEntity<SetupService.SetupStatus> {
        return ResponseEntity.ok(setupService.getSetupStatus())
    }

    /**
     * Crea el primer usuario administrador
     * PÚBLICO - No requiere autenticación
     * Solo funciona si no hay usuarios en el sistema
     */
    @PostMapping("/admin")
    @Operation(
        summary = "Crear primer usuario admin",
        description = "Crea el primer usuario ADMIN_SISTEMA. Solo funciona si el sistema está vacío."
    )
    fun createFirstAdmin(@Valid @RequestBody request: SetupAdminRequest): ResponseEntity<UsuarioResponse> {
        val result = setupService.createFirstAdmin(request)
        val status = if (result.created) HttpStatus.CREATED else HttpStatus.OK
        return ResponseEntity.status(status).body(result.admin)
    }

    /**
     * Endpoint de verificación de salud del sistema
     * PÚBLICO - Útil para health checks
     */
    @GetMapping("/health")
    @Operation(
        summary = "Verificar que el sistema está funcionando",
        description = "Endpoint público para verificar que la API responde"
    )
    fun healthCheck(): ResponseEntity<SuccessResponseDto> {
        return ResponseEntity.ok(
            SuccessResponseDto(
                message = "Sistema funcionando correctamente",
                data = mapOf(
                    "initialized" to setupService.isSystemInitialized(),
                    "version" to "1.0.0"
                )
            )
        )
    }
}
