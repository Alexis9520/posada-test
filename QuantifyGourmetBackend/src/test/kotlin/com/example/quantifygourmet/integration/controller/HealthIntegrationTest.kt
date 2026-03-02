package com.example.quantifygourmet.integration.controller

import com.example.quantifygourmet.integration.IntegrationTestBase
import org.junit.jupiter.api.Test
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status

/**
 * Test básico de integración para verificar que el contexto carga
 */
class HealthIntegrationTest : IntegrationTestBase() {

    @Test
    fun `health endpoint debe retornar 200`() {
        mockMvc.perform(get("/actuator/health"))
            .andExpect(status().isOk)
    }
}
