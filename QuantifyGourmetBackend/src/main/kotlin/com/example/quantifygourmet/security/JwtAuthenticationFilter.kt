package com.example.quantifygourmet.security

import com.example.quantifygourmet.exception.InvalidTokenException
import com.example.quantifygourmet.exception.TokenExpiredException
import com.fasterxml.jackson.databind.ObjectMapper
import io.jsonwebtoken.ExpiredJwtException
import io.jsonwebtoken.JwtException
import io.jsonwebtoken.MalformedJwtException
import io.jsonwebtoken.UnsupportedJwtException
import io.jsonwebtoken.security.SignatureException
import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.core.userdetails.UserDetailsService
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource
import org.springframework.stereotype.Component
import org.springframework.web.filter.OncePerRequestFilter
import java.time.LocalDateTime

/**
 * Filtro de autenticación JWT que intercepta cada request
 * Valida tokens de forma estricta y retorna errores JSON detallados
 */
@Component
class JwtAuthenticationFilter(
    private val jwtService: JwtService,
    private val userDetailsService: UserDetailsService,
    private val objectMapper: ObjectMapper
) : OncePerRequestFilter() {

    companion object {
        private val PUBLIC_EXACT_PATHS = setOf(
            "/api/v1/auth/login",
            "/api/v1/auth/refresh"
        )

        private val PUBLIC_PATH_PREFIXES = listOf(
            "/api/v1/public/",
            "/api/v1/setup/",
            "/api/v1/printer-agent/",
            "/swagger-ui",
            "/v3/api-docs",
            "/actuator/",
            "/ws/",
            "/ws-printer/"
        )
    }

    override fun doFilterInternal(
        request: HttpServletRequest,
        response: HttpServletResponse,
        filterChain: FilterChain
    ) {
        val requestPath = request.requestURI

        if (request.method.equals("OPTIONS", ignoreCase = true)) {
            filterChain.doFilter(request, response)
            return
        }

        // Si es un path público, continuar sin validar token
        if (isPublicPath(requestPath)) {
            filterChain.doFilter(request, response)
            return
        }

        val authHeader = request.getHeader("Authorization")

        // Si no hay header de autorización
        if (authHeader == null) {
            sendErrorResponse(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                "TOKEN_MISSING",
                "Token de autenticación requerido",
                requestPath
            )
            return
        }

        // Si no empieza con Bearer
        if (!authHeader.startsWith("Bearer ")) {
            sendErrorResponse(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                "TOKEN_INVALID_FORMAT",
                "Formato de token inválido. Debe ser: Bearer <token>",
                requestPath
            )
            return
        }

        val jwt = authHeader.substring(7)

        // Validar estructura básica del token (debe tener 3 partes separadas por .)
        if (!isValidTokenStructure(jwt)) {
            sendErrorResponse(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                "TOKEN_MALFORMED",
                "Token JWT malformado",
                requestPath
            )
            return
        }

        try {
            val userEmail = jwtService.extractUsername(jwt)

            // Si no se pudo extraer el username
            if (userEmail == null) {
                sendErrorResponse(
                    response,
                    HttpServletResponse.SC_UNAUTHORIZED,
                    "TOKEN_INVALID",
                    "Token inválido o corrupto",
                    requestPath
                )
                return
            }

            // Si ya hay autenticación en el contexto, continuar
            if (SecurityContextHolder.getContext().authentication != null) {
                filterChain.doFilter(request, response)
                return
            }

            val userDetails = userDetailsService.loadUserByUsername(userEmail)

            // Validar el token
            if (jwtService.isTokenValid(jwt, userDetails)) {
                val authToken = UsernamePasswordAuthenticationToken(
                    userDetails,
                    null,
                    userDetails.authorities
                )
                authToken.details = WebAuthenticationDetailsSource().buildDetails(request)
                SecurityContextHolder.getContext().authentication = authToken
                filterChain.doFilter(request, response)
            } else {
                // Token válido pero usuario no coincide o está expirado
                sendErrorResponse(
                    response,
                    HttpServletResponse.SC_UNAUTHORIZED,
                    "TOKEN_INVALID",
                    "Token inválido o expirado",
                    requestPath
                )
            }

        } catch (e: ExpiredJwtException) {
            sendErrorResponse(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                "TOKEN_EXPIRED",
                "Token de autenticación expirado",
                requestPath
            )
        } catch (e: SignatureException) {
            sendErrorResponse(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                "TOKEN_INVALID_SIGNATURE",
                "Firma del token inválida",
                requestPath
            )
        } catch (e: MalformedJwtException) {
            sendErrorResponse(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                "TOKEN_MALFORMED",
                "Token JWT malformado",
                requestPath
            )
        } catch (e: UnsupportedJwtException) {
            sendErrorResponse(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                "TOKEN_UNSUPPORTED",
                "Token JWT no soportado",
                requestPath
            )
        } catch (e: JwtException) {
            sendErrorResponse(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                "TOKEN_INVALID",
                "Token de autenticación inválido: ${e.message}",
                requestPath
            )
        } catch (e: Exception) {
            sendErrorResponse(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                "AUTHENTICATION_ERROR",
                "Error de autenticación: ${e.message}",
                requestPath
            )
        }
    }

    /**
     * Verifica si la ruta es pública (no requiere autenticación)
     */
    private fun isPublicPath(path: String): Boolean {
        return PUBLIC_EXACT_PATHS.contains(path) || PUBLIC_PATH_PREFIXES.any { path.startsWith(it) }
    }

    /**
     * Valida la estructura básica del token JWT (header.payload.signature)
     */
    private fun isValidTokenStructure(token: String): Boolean {
        val parts = token.split(".")
        return parts.size == 3 && parts.all { it.isNotBlank() }
    }

    /**
     * Envía una respuesta de error JSON
     */
    private fun sendErrorResponse(
        response: HttpServletResponse,
        status: Int,
        errorCode: String,
        message: String,
        path: String
    ) {
        response.status = status
        response.contentType = "application/json;charset=UTF-8"

        val errorResponse = mapOf(
            "timestamp" to LocalDateTime.now().toString(),
            "status" to status,
            "error" to getErrorName(status),
            "errorCode" to errorCode,
            "message" to message,
            "path" to path
        )

        response.writer.write(objectMapper.writeValueAsString(errorResponse))
    }

    private fun getErrorName(status: Int): String {
        return when (status) {
            401 -> "Unauthorized"
            403 -> "Forbidden"
            404 -> "Not Found"
            400 -> "Bad Request"
            500 -> "Internal Server Error"
            else -> "Error"
        }
    }
}
