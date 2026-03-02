package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.request.LoginRequest
import com.example.quantifygourmet.dto.request.RefreshTokenRequest
import com.example.quantifygourmet.dto.response.AuthResponse
import com.example.quantifygourmet.dto.response.SuccessResponseDto
import com.example.quantifygourmet.service.AuthService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.servlet.http.HttpServletRequest
import jakarta.validation.Valid
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Autenticación", description = "Endpoints de login y autenticación")
class AuthController(
    private val authService: AuthService
) {

    @PostMapping("/login")
    @Operation(summary = "Iniciar sesión", description = "Autentica un usuario y devuelve el token JWT y refresh token")
    fun login(
        @Valid @RequestBody request: LoginRequest,
        httpRequest: HttpServletRequest
    ): ResponseEntity<AuthResponse> {
        val response = authService.login(
            request = request,
            requestIp = httpRequest.remoteAddr,
            userAgent = httpRequest.getHeader("User-Agent")
        )
        return ResponseEntity.ok(response)
    }

    @PostMapping("/refresh")
    @Operation(summary = "Refrescar token", description = "Obtiene un nuevo access token usando el refresh token")
    fun refreshToken(
        @Valid @RequestBody request: RefreshTokenRequest,
        httpRequest: HttpServletRequest
    ): ResponseEntity<AuthResponse> {
        val response = authService.refreshToken(
            request = request,
            requestIp = httpRequest.remoteAddr,
            userAgent = httpRequest.getHeader("User-Agent")
        )
        return ResponseEntity.ok(response)
    }

    @PostMapping("/logout")
    @Operation(summary = "Cerrar sesión", description = "Revoca los refresh tokens activos del usuario autenticado")
    fun logout(): ResponseEntity<SuccessResponseDto> {
        authService.logout()
        return ResponseEntity.ok(
            SuccessResponseDto(
                message = "Sesión cerrada exitosamente"
            )
        )
    }
}
