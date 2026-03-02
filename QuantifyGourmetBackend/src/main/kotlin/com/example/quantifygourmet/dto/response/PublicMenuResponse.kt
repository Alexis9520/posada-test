package com.example.quantifygourmet.dto.response

import java.time.LocalDate
import java.util.UUID

enum class PublicEstadoMenuDia {
    ACTIVO,
    SIN_MENU
}

data class PublicSedeInfoResponse(
    val id: UUID,
    val nombre: String,
    val tipo: String,
    val direccion: String?,
    val telefono: String?
)

data class PublicSedeMenuStatusResponse(
    val id: UUID,
    val nombre: String,
    val tipo: String,
    val direccion: String?,
    val telefono: String?,
    val estadoMenuDia: PublicEstadoMenuDia
)

data class PublicSedesMenuResponse(
    val fecha: LocalDate,
    val sedes: List<PublicSedeMenuStatusResponse>
)

data class PublicMenuBySedeResponse(
    val fecha: LocalDate,
    val sede: PublicSedeInfoResponse,
    val menu: MenuResponse?
)
