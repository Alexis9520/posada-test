package com.example.quantifygourmet.dto.response

import java.time.LocalDate
import java.util.UUID

data class MenusOperativosDiaResponse(
    val fecha: LocalDate,
    val sedes: List<MenuOperativoSedeResponse>
)

data class MenuOperativoSedeResponse(
    val sedeId: UUID,
    val sedeNombre: String,
    val estadoMenuDia: EstadoMenuDia,
    val menuActivo: MenuResponse? = null,
    val tieneBorrador: Boolean
)

enum class EstadoMenuDia {
    ACTIVO,
    SOLO_BORRADOR,
    SIN_MENU
}
