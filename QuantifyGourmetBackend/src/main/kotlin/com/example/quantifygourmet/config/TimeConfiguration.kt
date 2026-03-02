package com.example.quantifygourmet.config

import jakarta.annotation.PostConstruct
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import java.time.Clock
import java.time.ZoneId
import java.util.TimeZone

@Configuration
class TimeConfiguration(
    @Value("\${app.timezone:America/Lima}") private val timezone: String
) {

    private val logger = LoggerFactory.getLogger(TimeConfiguration::class.java)

    @PostConstruct
    fun initTimezone() {
        TimeZone.setDefault(TimeZone.getTimeZone(timezone))
        logger.info("Zona horaria global configurada a {}", TimeZone.getDefault().id)
    }

    @Bean
    fun appClock(): Clock = Clock.system(ZoneId.of(timezone))
}
