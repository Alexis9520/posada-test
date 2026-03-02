package com.example.quantifygourmet.dto.response

import java.util.UUID

data class PrinterAgentBootstrapResponse(
    val sedes: List<PrinterAgentSedeResponse>
)

data class PrinterAgentSedeResponse(
    val id: UUID,
    val nombre: String,
    val tipo: String,
    val activo: Boolean
)
