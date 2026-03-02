package com.example.quantifygourmet.config

import com.example.quantifygourmet.service.MenuService
import org.slf4j.LoggerFactory
import org.springframework.boot.context.event.ApplicationReadyEvent
import org.springframework.context.event.EventListener
import org.springframework.stereotype.Component

@Component
class MenuLifecycleInitializer(
    private val menuService: MenuService
) {

    private val logger = LoggerFactory.getLogger(MenuLifecycleInitializer::class.java)

    @EventListener(ApplicationReadyEvent::class)
    fun finalizeExpiredMenusAtStartup() {
        val total = menuService.finalizarMenusVencidos()
        logger.info("Menus vencidos finalizados al iniciar: {}", total)
    }
}
