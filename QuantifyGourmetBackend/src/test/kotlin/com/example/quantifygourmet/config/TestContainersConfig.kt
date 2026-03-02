package com.example.quantifygourmet.config

import org.springframework.boot.test.context.TestConfiguration
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Primary
import org.springframework.jdbc.datasource.DriverManagerDataSource
import org.testcontainers.containers.PostgreSQLContainer
import org.testcontainers.utility.DockerImageName
import javax.sql.DataSource

/**
 * Configuración de TestContainers para tests de integración
 */
@TestConfiguration
class TestContainersConfig {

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
        // Asegurar que el contenedor esté iniciado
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
}
