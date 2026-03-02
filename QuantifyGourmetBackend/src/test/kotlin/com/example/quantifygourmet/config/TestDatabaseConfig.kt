package com.example.quantifygourmet.config

import org.springframework.boot.test.context.TestConfiguration
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Primary
import org.springframework.jdbc.datasource.DriverManagerDataSource
import javax.sql.DataSource

/**
 * Configuración de BD H2 para tests de integración
 * 
 * NOTA: Para usar TestContainers con PostgreSQL real, necesitás:
 * 1. Docker instalado y corriendo
 * 2. Descomentar la configuración de TestContainers abajo
 * 
 * Por ahora usamos H2 para facilitar el desarrollo
 */
@TestConfiguration
class TestDatabaseConfig {

    /*
    // CONFIGURACIÓN TESTCONTAINERS (PostgreSQL real)
    // Descomentar cuando tengas Docker disponible
    
    companion object {
        private val postgres: PostgreSQLContainer<*> by lazy {
            PostgreSQLContainer(DockerImageName.parse("postgres:16-alpine"))
                .withDatabaseName("quantifygourmet_test")
                .withUsername("test")
                .withPassword("test")
                .apply { start() }
        }
    }

    @Bean
    @Primary
    fun dataSource(): DataSource {
        if (!postgres.isRunning) {
            postgres.start()
        }

        return DriverManagerDataSource().apply {
            setDriverClassName("org.postgresql.Driver")
            url = postgres.jdbcUrl
            username = postgres.username
            password = postgres.password
        }
    }
    */

    // CONFIGURACIÓN H2 (para desarrollo sin Docker)
    @Bean
    @Primary
    fun dataSource(): DataSource {
        return DriverManagerDataSource().apply {
            setDriverClassName("org.h2.Driver")
            url = "jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE;MODE=PostgreSQL"
            username = "sa"
            password = ""
        }
    }
}
