package com.example.quantifygourmet.dto.websocket

import jakarta.validation.constraints.NotNull
import java.time.LocalDateTime
import java.util.UUID

data class PrinterAckRequest(
    @field:NotNull
    val jobId: UUID,
    val success: Boolean,
    val errorMessage: String? = null
)

data class PrinterAckResponse(
    val jobId: UUID,
    val success: Boolean,
    val message: String,
    val timestamp: LocalDateTime = LocalDateTime.now()
)
