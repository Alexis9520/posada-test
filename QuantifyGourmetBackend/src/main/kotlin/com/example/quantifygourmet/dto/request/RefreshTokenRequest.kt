package com.example.quantifygourmet.dto.request

import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.NotBlank

@Schema(description = "Request para refrescar token")
data class RefreshTokenRequest(
    @field:NotBlank(message = "El refresh token es obligatorio")
    @field:Schema(description = "Refresh token", example = "eyJhbGciOiJIUzI1NiIs...")
    val refreshToken: String
)
