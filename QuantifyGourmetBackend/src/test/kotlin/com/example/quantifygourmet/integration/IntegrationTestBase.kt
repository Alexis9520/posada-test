package com.example.quantifygourmet.integration

import com.example.quantifygourmet.config.TestDatabaseConfig
import com.fasterxml.jackson.databind.ObjectMapper
import org.junit.jupiter.api.BeforeEach
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.context.annotation.Import
import org.springframework.test.context.ActiveProfiles
import org.springframework.test.web.servlet.MockMvc

/**
 * Clase base para tests de integración
 * 
 * Características:
 * - Levanta contexto Spring completo
 * - Usa TestContainers (PostgreSQL real en Docker)
 * - Configura MockMvc para llamadas HTTP
 * - Perfil 'integration-test' para configuraciones específicas
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestDatabaseConfig::class)
@ActiveProfiles("integration-test")
abstract class IntegrationTestBase {

    @Autowired
    protected lateinit var mockMvc: MockMvc

    @Autowired
    protected lateinit var objectMapper: ObjectMapper

    @BeforeEach
    fun setUp() {
        // Setup común para todos los tests de integración
        // Se ejecuta antes de cada test
    }

    /**
     * Helper para convertir objetos a JSON string
     */
    protected fun Any.toJson(): String = objectMapper.writeValueAsString(this)

    /**
     * Helper para leer JSON string a objeto
     */
    protected fun <T> String.fromJson(clazz: Class<T>): T = 
        objectMapper.readValue(this, clazz)
}
