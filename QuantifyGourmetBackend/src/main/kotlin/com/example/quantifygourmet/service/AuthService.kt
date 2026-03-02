package com.example.quantifygourmet.service

import com.example.quantifygourmet.dto.request.LoginRequest
import com.example.quantifygourmet.dto.request.RefreshTokenRequest
import com.example.quantifygourmet.dto.response.AuthResponse
import com.example.quantifygourmet.entity.RefreshTokenSession
import com.example.quantifygourmet.exception.AuthenticationException
import com.example.quantifygourmet.repository.RefreshTokenSessionRepository
import com.example.quantifygourmet.repository.UsuarioRepository
import com.example.quantifygourmet.security.JwtService
import com.example.quantifygourmet.security.SecurityUtils
import org.springframework.security.authentication.AuthenticationManager
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.security.MessageDigest
import java.time.LocalDateTime
import java.time.ZoneOffset
import java.util.UUID

@Service
class AuthService(
    private val authenticationManager: AuthenticationManager,
    private val jwtService: JwtService,
    private val usuarioRepository: UsuarioRepository,
    private val refreshTokenSessionRepository: RefreshTokenSessionRepository,
    private val securityUtils: SecurityUtils
) {

    @Transactional
    fun login(request: LoginRequest, requestIp: String? = null, userAgent: String? = null): AuthResponse {
        // Autenticar con Spring Security usando DNI
        val authentication = authenticationManager.authenticate(
            UsernamePasswordAuthenticationToken(
                request.dni,  // Usamos DNI como identificador
                request.password
            )
        )

        // Obtener usuario por DNI
        val usuario = usuarioRepository.findByDniAndActivoTrue(request.dni)
            ?: throw AuthenticationException("Usuario no encontrado o inactivo")

        // Actualizar último acceso
        usuario.ultimoAcceso = java.time.LocalDateTime.now()
        usuarioRepository.save(usuario)

        // Generar tokens JWT
        val userDetails = authentication.principal as org.springframework.security.core.userdetails.User
        val token = jwtService.generateToken(emptyMap(), userDetails, usuario.id)
        val refreshTokenJti = UUID.randomUUID()
        val refreshToken = jwtService.generateRefreshToken(userDetails, refreshTokenJti)
        val refreshExpiresAt = resolveRefreshExpiration(refreshToken)

        val refreshSession = RefreshTokenSession(
            usuario = usuario,
            tokenJti = refreshTokenJti,
            tokenHash = hashToken(refreshToken),
            expiresAt = refreshExpiresAt,
            createdByIp = requestIp,
            userAgent = userAgent
        )
        refreshTokenSessionRepository.save(refreshSession)

        return AuthResponse(
            token = token,
            refreshToken = refreshToken,
            userId = usuario.id,
            dni = usuario.dni,
            nombres = usuario.nombres,
            apellidos = usuario.apellidos,
            rol = usuario.rol.name,
            sedeId = usuario.sede?.id,
            sedeNombre = usuario.sede?.nombre,
            expiresIn = jwtService.getExpirationTime() / 1000 // Convertir a segundos
        )
    }

    @Transactional
    fun refreshToken(request: RefreshTokenRequest, requestIp: String? = null, userAgent: String? = null): AuthResponse {
        // Extraer el identificador del refresh token
        val identifier = jwtService.extractUsername(request.refreshToken)
            ?: throw AuthenticationException("Refresh token inválido")

        val refreshJti = jwtService.extractJti(request.refreshToken)
            ?: throw AuthenticationException("Refresh token inválido")

        // Buscar usuario
        val usuario = usuarioRepository.findByDniAndActivoTrue(identifier)
            ?: throw AuthenticationException("Usuario no encontrado o inactivo")

        // Crear UserDetails para validar el token
        val userDetails = org.springframework.security.core.userdetails.User(
            usuario.dni,
            usuario.passwordHash,
            emptyList()
        )

        // Validar que el refresh token sea válido y de tipo REFRESH
        if (!jwtService.isRefreshToken(request.refreshToken, userDetails)) {
            throw AuthenticationException("Refresh token inválido o expirado")
        }

        val now = LocalDateTime.now(ZoneOffset.UTC)
        val currentSession = refreshTokenSessionRepository.findByTokenJti(refreshJti)
            ?: throw AuthenticationException("Refresh token no reconocido")

        if (currentSession.usuario.id != usuario.id) {
            throw AuthenticationException("Refresh token inválido")
        }

        if (currentSession.revokedAt != null) {
            refreshTokenSessionRepository.revokeAllActiveByUsuarioId(usuario.id, now)
            throw AuthenticationException("Se detectó reutilización de refresh token. Inicie sesión nuevamente")
        }

        if (currentSession.expiresAt.isBefore(now)) {
            currentSession.revokedAt = now
            refreshTokenSessionRepository.save(currentSession)
            throw AuthenticationException("Refresh token expirado")
        }

        val providedHash = hashToken(request.refreshToken)
        if (currentSession.tokenHash != providedHash) {
            refreshTokenSessionRepository.revokeAllActiveByUsuarioId(usuario.id, now)
            throw AuthenticationException("Refresh token inválido")
        }

        // Generar nuevos tokens
        val newToken = jwtService.generateToken(emptyMap(), userDetails, usuario.id)
        val newRefreshJti = UUID.randomUUID()
        val newRefreshToken = jwtService.generateRefreshToken(userDetails, newRefreshJti)
        val newRefreshExpiresAt = resolveRefreshExpiration(newRefreshToken)

        currentSession.revokedAt = now
        currentSession.replacedByTokenJti = newRefreshJti
        currentSession.lastUsedAt = now
        refreshTokenSessionRepository.save(currentSession)

        val rotatedSession = RefreshTokenSession(
            usuario = usuario,
            tokenJti = newRefreshJti,
            tokenHash = hashToken(newRefreshToken),
            expiresAt = newRefreshExpiresAt,
            createdByIp = requestIp,
            userAgent = userAgent
        )
        refreshTokenSessionRepository.save(rotatedSession)

        return AuthResponse(
            token = newToken,
            refreshToken = newRefreshToken,
            userId = usuario.id,
            dni = usuario.dni,
            nombres = usuario.nombres,
            apellidos = usuario.apellidos,
            rol = usuario.rol.name,
            sedeId = usuario.sede?.id,
            sedeNombre = usuario.sede?.nombre,
            expiresIn = jwtService.getExpirationTime() / 1000
        )
    }

    @Transactional
    fun logout() {
        val currentUserId = securityUtils.getCurrentUserId() ?: return
        refreshTokenSessionRepository.revokeAllActiveByUsuarioId(
            usuarioId = currentUserId,
            revokedAt = LocalDateTime.now(ZoneOffset.UTC)
        )
    }

    private fun resolveRefreshExpiration(refreshToken: String): LocalDateTime {
        return jwtService.extractExpirationDateTime(refreshToken)
            ?: LocalDateTime.now(ZoneOffset.UTC)
                .plusSeconds(jwtService.getRefreshExpirationTime() / 1000)
    }

    private fun hashToken(rawToken: String): String {
        val digest = MessageDigest.getInstance("SHA-256")
        val hashBytes = digest.digest(rawToken.toByteArray(Charsets.UTF_8))
        return hashBytes.joinToString("") { "%02x".format(it) }
    }
}
