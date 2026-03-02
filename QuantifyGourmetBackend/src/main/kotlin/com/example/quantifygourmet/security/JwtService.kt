package com.example.quantifygourmet.security

import io.jsonwebtoken.Claims
import io.jsonwebtoken.Jwts
import io.jsonwebtoken.io.Decoders
import io.jsonwebtoken.security.Keys
import org.springframework.beans.factory.annotation.Value
import org.springframework.security.core.userdetails.UserDetails
import org.springframework.stereotype.Service
import java.time.LocalDateTime
import java.time.ZoneOffset
import java.util.Date
import java.util.UUID
import javax.crypto.SecretKey

/**
 * Servicio para manejo de tokens JWT
 */
@Service
class JwtService {

    companion object {
        const val CLAIM_TOKEN_TYPE = "tokenType"
        const val CLAIM_JTI = "jti"
        const val CLAIM_USER_ID = "userId"
        const val TOKEN_TYPE_ACCESS = "ACCESS"
        const val TOKEN_TYPE_REFRESH = "REFRESH"
    }

    @Value("\${jwt.secret}")
    private lateinit var secretKey: String

    @Value("\${jwt.expiration:86400000}")
    private var jwtExpiration: Long = 86400000 // 24 horas por defecto

    @Value("\${jwt.refresh-expiration:604800000}")
    private var refreshExpiration: Long = 604800000 // 7 días por defecto

    /**
     * Extrae el username (email) del token
     */
    fun extractUsername(token: String): String? {
        return extractClaim(token, Claims::getSubject)
    }

    /**
     * Extrae una claim específica del token
     */
    fun <T> extractClaim(token: String, claimsResolver: (Claims) -> T): T? {
        val claims = extractAllClaims(token)
        return claims?.let(claimsResolver)
    }

    /**
     * Genera un token JWT para un usuario
     */
    fun generateToken(userDetails: UserDetails): String {
        return generateToken(emptyMap(), userDetails)
    }

    /**
     * Genera un token JWT con claims adicionales incluyendo userId
     */
    fun generateToken(extraClaims: Map<String, Any>, userDetails: UserDetails, userId: java.util.UUID? = null): String {
        val claims = extraClaims.toMutableMap()
        claims[CLAIM_TOKEN_TYPE] = TOKEN_TYPE_ACCESS
        userId?.let { claims[CLAIM_USER_ID] = it.toString() }
        return buildToken(claims, userDetails, jwtExpiration)
    }

    /**
     * Extrae el userId del token
     */
    fun extractUserId(token: String): java.util.UUID? {
        return extractClaim(token) { claims ->
            claims[CLAIM_USER_ID]?.toString()?.let { java.util.UUID.fromString(it) }
        }
    }

    fun extractTokenType(token: String): String? {
        return extractClaim(token) { claims ->
            claims[CLAIM_TOKEN_TYPE]?.toString()
        }
    }

    fun extractJti(token: String): UUID? {
        return extractClaim(token) { claims ->
            claims[CLAIM_JTI]?.toString()?.let { UUID.fromString(it) }
        }
    }

    fun extractExpirationDate(token: String): Date? {
        return extractExpiration(token)
    }

    fun extractExpirationDateTime(token: String): LocalDateTime? {
        return extractExpiration(token)?.toInstant()?.atZone(ZoneOffset.UTC)?.toLocalDateTime()
    }

    /**
     * Genera un refresh token
     */
    fun generateRefreshToken(userDetails: UserDetails): String {
        return generateRefreshToken(userDetails, UUID.randomUUID())
    }

    fun generateRefreshToken(userDetails: UserDetails, jti: UUID): String {
        return buildToken(
            mapOf(
                CLAIM_TOKEN_TYPE to TOKEN_TYPE_REFRESH,
                CLAIM_JTI to jti.toString()
            ),
            userDetails,
            refreshExpiration
        )
    }

    fun isRefreshToken(token: String, userDetails: UserDetails): Boolean {
        return isTokenValid(token, userDetails) && extractTokenType(token) == TOKEN_TYPE_REFRESH
    }

    /**
     * Valida si un token es válido para un usuario
     */
    fun isTokenValid(token: String, userDetails: UserDetails): Boolean {
        val username = extractUsername(token)
        return username == userDetails.username && !isTokenExpired(token)
    }

    /**
     * Verifica si el token está expirado
     */
    private fun isTokenExpired(token: String): Boolean {
        return extractExpiration(token)?.before(Date()) ?: true
    }

    /**
     * Extrae la fecha de expiración del token
     */
    private fun extractExpiration(token: String): Date? {
        return extractClaim(token, Claims::getExpiration)
    }

    /**
     * Extrae todas las claims del token
     */
    private fun extractAllClaims(token: String): Claims? {
        return try {
            Jwts.parser()
                .verifyWith(getSignInKey())
                .build()
                .parseSignedClaims(token)
                .payload
        } catch (e: Exception) {
            null
        }
    }

    /**
     * Construye un token JWT
     */
    private fun buildToken(
        extraClaims: Map<String, Any>,
        userDetails: UserDetails,
        expiration: Long
    ): String {
        return Jwts.builder()
            .claims(extraClaims)
            .subject(userDetails.username)
            .issuedAt(Date(System.currentTimeMillis()))
            .expiration(Date(System.currentTimeMillis() + expiration))
            .signWith(getSignInKey())
            .compact()
    }

    /**
     * Obtiene la clave de firma
     * Si la clave está en Base64 la decodifica, si no, usa los bytes directamente
     */
    private fun getSignInKey(): SecretKey {
        val keyBytes = try {
            // Intentar decodificar como Base64
            Decoders.BASE64.decode(secretKey)
        } catch (e: Exception) {
            // Si falla (cualquier excepción), usar los bytes de la cadena directamente
            secretKey.toByteArray(Charsets.UTF_8)
        }
        return Keys.hmacShaKeyFor(keyBytes)
    }

    /**
     * Obtiene la fecha de expiración de un token
     */
    fun getExpirationTime(): Long {
        return jwtExpiration
    }

    fun getRefreshExpirationTime(): Long {
        return refreshExpiration
    }
}
