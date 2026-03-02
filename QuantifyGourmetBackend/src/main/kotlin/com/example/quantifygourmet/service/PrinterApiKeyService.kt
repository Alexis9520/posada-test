package com.example.quantifygourmet.service

import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service
import java.nio.charset.StandardCharsets
import java.security.MessageDigest

@Service
class PrinterApiKeyService(
    @param:Value("\${app.printer.kitchen.api-key:}")
    private val kitchenApiKey: String,
    @param:Value("\${app.printer.kitchen.sede-ids:}")
    private val kitchenSedeIdsRaw: String
) {

    fun validateApiKey(apiKey: String?): Boolean {
        if (apiKey.isNullOrBlank() || kitchenApiKey.isBlank()) {
            return false
        }
        return secureEquals(apiKey, kitchenApiKey)
    }

    fun validateKitchenPrinter(apiKey: String?, requestedSedeIds: Set<String>): Boolean {
        if (apiKey.isNullOrBlank() || requestedSedeIds.isEmpty()) {
            return false
        }

        val configuredSedeIds = configuredSedeIds()
        if (kitchenApiKey.isBlank() || configuredSedeIds.isEmpty()) {
            return false
        }

        val apiKeyMatches = secureEquals(apiKey, kitchenApiKey)
        val sedeMatches = requestedSedeIds.all { configuredSedeIds.contains(it) }
        return apiKeyMatches && sedeMatches
    }

    fun configuredSedeIds(): Set<String> {
        return kitchenSedeIdsRaw
            .split(",")
            .map { it.trim() }
            .filter { it.isNotBlank() }
            .toSet()
    }

    private fun secureEquals(left: String, right: String): Boolean {
        val leftBytes = left.toByteArray(StandardCharsets.UTF_8)
        val rightBytes = right.toByteArray(StandardCharsets.UTF_8)
        return MessageDigest.isEqual(leftBytes, rightBytes)
    }
}
