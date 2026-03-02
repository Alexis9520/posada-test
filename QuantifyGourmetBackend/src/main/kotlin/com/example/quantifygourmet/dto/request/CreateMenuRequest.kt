package com.example.quantifygourmet.dto.request

import com.example.quantifygourmet.entity.Menu
import com.example.quantifygourmet.validation.EnumValue
import jakarta.validation.constraints.FutureOrPresent
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import java.time.LocalDate
import java.time.LocalTime
import java.util.UUID

data class CreateMenuRequest(
    @field:NotNull(message = "La sede es obligatoria")
    val sedeId: UUID,

    val plantillaId: UUID? = null,

    @field:NotBlank(message = "El nombre es obligatorio")
    val nombre: String,

    @field:NotNull(message = "La fecha de inicio es obligatoria")
    @field:FutureOrPresent(message = "La fecha debe ser hoy o futura")
    val fechaInicio: LocalDate,

    val fechaFin: LocalDate? = null,

    @field:NotNull(message = "La hora de inicio es obligatoria")
    val horaInicio: LocalTime,

    @field:NotNull(message = "La hora de fin es obligatoria")
    val horaFin: LocalTime,

    @field:EnumValue(enumClass = Menu.TipoMenu::class, message = "Tipo de menú inválido")
    val tipo: String = "DIARIO", // DIARIO, SEMANAL, ESPECIAL, PERMANENTE
    val esDefault: Boolean = false
)
