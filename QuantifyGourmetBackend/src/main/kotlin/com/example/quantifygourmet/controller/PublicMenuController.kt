package com.example.quantifygourmet.controller

import com.example.quantifygourmet.dto.response.EstadoMenuDia
import com.example.quantifygourmet.dto.response.PublicEstadoMenuDia
import com.example.quantifygourmet.dto.response.PublicMenuBySedeResponse
import com.example.quantifygourmet.dto.response.PublicSedeInfoResponse
import com.example.quantifygourmet.dto.response.PublicSedeMenuStatusResponse
import com.example.quantifygourmet.dto.response.PublicSedesMenuResponse
import com.example.quantifygourmet.service.MenuService
import com.example.quantifygourmet.service.SedeService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.time.Clock
import java.time.LocalDate
import java.util.UUID

@RestController
@RequestMapping("/api/v1/public/menus")
@Tag(name = "Menús Públicos", description = "Consulta pública del menú para comensales")
class PublicMenuController(
    private val menuService: MenuService,
    private val sedeService: SedeService,
    private val clock: Clock
) {

    @GetMapping("/sedes")
    @Operation(summary = "Listar sedes activas con estado del menú del día")
    fun listSedesConEstadoMenu(): ResponseEntity<PublicSedesMenuResponse> {
        val fecha = LocalDate.now(clock)
        val sedes = sedeService.findAll(incluirInactivos = false)
        val operativos = menuService.getMenusOperativosDelDia()
            .sedes
            .associateBy { it.sedeId }

        val response = sedes.map { sede ->
            val estado = when (operativos[sede.id]?.estadoMenuDia) {
                EstadoMenuDia.ACTIVO -> PublicEstadoMenuDia.ACTIVO
                else -> PublicEstadoMenuDia.SIN_MENU
            }

            PublicSedeMenuStatusResponse(
                id = sede.id,
                nombre = sede.nombre,
                tipo = sede.tipo,
                direccion = sede.direccion,
                telefono = sede.telefono,
                estadoMenuDia = estado
            )
        }

        return ResponseEntity.ok(
            PublicSedesMenuResponse(
                fecha = fecha,
                sedes = response
            )
        )
    }

    @GetMapping("/sede/{sedeId}/activo")
    @Operation(summary = "Obtener menú activo público de una sede")
    fun findMenuActivoBySede(@PathVariable sedeId: UUID): ResponseEntity<PublicMenuBySedeResponse> {
        val fecha = LocalDate.now(clock)
        val sede = sedeService.findById(sedeId)
        val menu = menuService.findMenuActivo(sedeId)

        return ResponseEntity.ok(
            PublicMenuBySedeResponse(
                fecha = fecha,
                sede = PublicSedeInfoResponse(
                    id = sede.id,
                    nombre = sede.nombre,
                    tipo = sede.tipo,
                    direccion = sede.direccion,
                    telefono = sede.telefono
                ),
                menu = menu
            )
        )
    }
}
