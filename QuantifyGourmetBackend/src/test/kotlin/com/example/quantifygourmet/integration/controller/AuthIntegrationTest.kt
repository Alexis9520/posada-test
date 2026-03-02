package com.example.quantifygourmet.integration.controller

import com.example.quantifygourmet.dto.request.CreateUsuarioRequest
import com.example.quantifygourmet.dto.request.LoginRequest
import com.example.quantifygourmet.dto.request.RefreshTokenRequest
import com.example.quantifygourmet.entity.Sede
import com.example.quantifygourmet.entity.Usuario
import com.example.quantifygourmet.integration.IntegrationTestBase
import com.example.quantifygourmet.repository.SedeRepository
import com.example.quantifygourmet.repository.UsuarioRepository
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.MediaType
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.*

/**
 * Tests de integración para autenticación
 * 
 * Escenarios probados:
 * 1. Login exitoso con credenciales válidas
 * 2. Login fallido con password incorrecto
 * 3. Login fallido con usuario inexistente
 * 4. Registro de nuevo usuario
 * 5. Acceso a endpoint protegido sin token
 * 6. Acceso a endpoint protegido con token válido
 */
class AuthIntegrationTest : IntegrationTestBase() {

    @Autowired
    private lateinit var usuarioRepository: UsuarioRepository

    @Autowired
    private lateinit var sedeRepository: SedeRepository

    @Autowired
    private lateinit var passwordEncoder: PasswordEncoder

    private lateinit var sede: Sede
    private lateinit var usuario: Usuario

    @BeforeEach
    fun init() {
        // Limpiar datos
        usuarioRepository.deleteAll()
        sedeRepository.deleteAll()

        // Crear sede de prueba
        sede = sedeRepository.save(
            Sede(
                "Sede Test",
                Sede.TipoSede.POLLERIA
            )
        )

        // Crear usuario de prueba - usando argumentos posicionales
        val usuarioTest = Usuario()
        usuarioTest.dni = "12345678"
        usuarioTest.passwordHash = passwordEncoder.encode("password123")
        usuarioTest.nombres = "Usuario"
        usuarioTest.apellidos = "Test"
        usuarioTest.rol = Usuario.RolUsuario.MOZO
        usuarioTest.sede = sede
        
        usuario = usuarioRepository.save(usuarioTest)
    }

    @Test
    fun `login exitoso debe retornar token JWT y datos del usuario`() {
        // Given
        val loginRequest = LoginRequest(
            dni = "12345678",
            password = "password123"
        )

        // When & Then
        mockMvc.perform(
            post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginRequest.toJson())
        )
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.token").exists())
            .andExpect(jsonPath("$.token").isString)
            .andExpect(jsonPath("$.type").value("Bearer"))
            .andExpect(jsonPath("$.dni").value("12345678"))
            .andExpect(jsonPath("$.nombres").value("Usuario"))
            .andExpect(jsonPath("$.apellidos").value("Test"))
            .andExpect(jsonPath("$.rol").value("MOZO"))
            .andExpect(jsonPath("$.sedeId").value(sede.id.toString()))
    }

    @Test
    fun `refresh token valido debe rotar refresh token`() {
        val loginRequest = LoginRequest("12345678", "password123")
        val loginResponse = mockMvc.perform(
            post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginRequest.toJson())
        )
            .andExpect(status().isOk)
            .andReturn()
            .response
            .contentAsString

        val refreshToken = extractRefreshTokenFromResponse(loginResponse)
        val refreshRequest = RefreshTokenRequest(refreshToken)

        val refreshResponse = mockMvc.perform(
            post("/api/v1/auth/refresh")
                .contentType(MediaType.APPLICATION_JSON)
                .content(refreshRequest.toJson())
        )
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.token").exists())
            .andExpect(jsonPath("$.refreshToken").exists())
            .andReturn()
            .response
            .contentAsString

        val rotatedRefreshToken = extractRefreshTokenFromResponse(refreshResponse)
        assert(rotatedRefreshToken != refreshToken) {
            "El refresh token debe rotar después de /auth/refresh"
        }
    }

    @Test
    fun `logout debe revocar refresh token activo`() {
        val loginRequest = LoginRequest("12345678", "password123")
        val loginResponse = mockMvc.perform(
            post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginRequest.toJson())
        )
            .andExpect(status().isOk)
            .andReturn()
            .response
            .contentAsString

        val accessToken = extractTokenFromResponse(loginResponse)
        val refreshToken = extractRefreshTokenFromResponse(loginResponse)

        mockMvc.perform(
            post("/api/v1/auth/logout")
                .header("Authorization", "Bearer $accessToken")
        )
            .andExpect(status().isOk)

        val refreshRequest = RefreshTokenRequest(refreshToken)
        mockMvc.perform(
            post("/api/v1/auth/refresh")
                .contentType(MediaType.APPLICATION_JSON)
                .content(refreshRequest.toJson())
        )
            .andExpect(status().isUnauthorized)
    }

    @Test
    fun `reuse de refresh token anterior debe fallar`() {
        val loginRequest = LoginRequest("12345678", "password123")
        val loginResponse = mockMvc.perform(
            post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginRequest.toJson())
        )
            .andExpect(status().isOk)
            .andReturn()
            .response
            .contentAsString

        val refreshToken = extractRefreshTokenFromResponse(loginResponse)
        val refreshRequest = RefreshTokenRequest(refreshToken)

        mockMvc.perform(
            post("/api/v1/auth/refresh")
                .contentType(MediaType.APPLICATION_JSON)
                .content(refreshRequest.toJson())
        )
            .andExpect(status().isOk)

        mockMvc.perform(
            post("/api/v1/auth/refresh")
                .contentType(MediaType.APPLICATION_JSON)
                .content(refreshRequest.toJson())
        )
            .andExpect(status().isUnauthorized)
    }

    @Test
    fun `login con password incorrecto debe retornar 401`() {
        // Given
        val loginRequest = LoginRequest(
            dni = "12345678",
            password = "passwordIncorrecto"
        )

        // When & Then
        mockMvc.perform(
            post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginRequest.toJson())
        )
            .andExpect(status().isUnauthorized)
    }

    @Test
    fun `login con usuario inexistente debe retornar 401`() {
        // Given
        val loginRequest = LoginRequest(
            dni = "00000000",
            password = "password123"
        )

        // When & Then
        mockMvc.perform(
            post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginRequest.toJson())
        )
            .andExpect(status().isUnauthorized)
    }

    @Test
    fun `acceso a endpoint protegido sin token debe retornar 401`() {
        // When & Then
        mockMvc.perform(
            post("/api/v1/sedes")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""{"nombre":"Nueva Sede","tipo":"POLLERIA"}""")
        )
            .andExpect(status().isUnauthorized)
    }

    @Test
    fun `acceso a endpoint protegido con token valido debe funcionar`() {
        // Given - Obtener token válido
        val loginRequest = LoginRequest("12345678", "password123")
        val loginResponse = mockMvc.perform(
            post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginRequest.toJson())
        )
            .andReturn()
            .response
            .contentAsString

        val token = extractTokenFromResponse(loginResponse)

        // When & Then - Acceder a endpoint protegido
        mockMvc.perform(
            post("/api/v1/sedes")
                .header("Authorization", "Bearer $token")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""{"nombre":"Nueva Sede","tipo":"POLLERIA"}""")
        )
            .andExpect(status().isCreated)
    }

    @Test
    fun `crear usuario debe funcionar con admin autenticado`() {
        // Given - Crear admin y obtener token
        val admin = Usuario()
        admin.dni = "87654321"
        admin.passwordHash = passwordEncoder.encode("admin123")
        admin.nombres = "Admin"
        admin.apellidos = "Test"
        admin.rol = Usuario.RolUsuario.ADMIN_SISTEMA
        admin.sede = sede
        
        usuarioRepository.save(admin)

        val loginRequest = LoginRequest("87654321", "admin123")
        val loginResponse = mockMvc.perform(
            post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginRequest.toJson())
        )
            .andReturn()
            .response
            .contentAsString

        val token = extractTokenFromResponse(loginResponse)

        val newUserRequest = CreateUsuarioRequest(
            dni = "11111111",
            password = "nuevo123",
            nombres = "Nuevo",
            apellidos = "Usuario",
            rol = "CAJA",
            sedeId = sede.id
        )

        // When & Then
        mockMvc.perform(
            post("/api/v1/usuarios")
                .header("Authorization", "Bearer $token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(newUserRequest.toJson())
        )
            .andExpect(status().isCreated)
            .andExpect(jsonPath("$.nombres").value("Nuevo"))
            .andExpect(jsonPath("$.apellidos").value("Usuario"))
            .andExpect(jsonPath("$.rol").value("CAJA"))
    }

    @Test
    fun `token JWT debe contener userId del usuario`() {
        // Given
        val loginRequest = LoginRequest("12345678", "password123")

        // When
        val response = mockMvc.perform(
            post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginRequest.toJson())
        )
            .andReturn()
            .response
            .contentAsString

        // Then
        val userId = extractUserIdFromResponse(response)
        assert(userId == usuario.id.toString()) {
            "El userId en la respuesta debe coincidir con el del usuario creado"
        }
    }

    // Helper methods
    private fun extractTokenFromResponse(response: String): String {
        // Extraer token del JSON de respuesta
        val tokenRegex = """"token":"([^"]+)"""".toRegex()
        return tokenRegex.find(response)?.groupValues?.get(1)
            ?: throw IllegalStateException("No se encontró token en la respuesta")
    }

    private fun extractRefreshTokenFromResponse(response: String): String {
        val refreshRegex = """"refreshToken":"([^"]+)"""".toRegex()
        return refreshRegex.find(response)?.groupValues?.get(1)
            ?: throw IllegalStateException("No se encontró refreshToken en la respuesta")
    }

    private fun extractUserIdFromResponse(response: String): String {
        // Extraer userId del JSON de respuesta
        val userIdRegex = """"userId":"([^"]+)"""".toRegex()
        return userIdRegex.find(response)?.groupValues?.get(1)
            ?: throw IllegalStateException("No se encontró userId en la respuesta")
    }
}
