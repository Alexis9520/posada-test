package com.example.quantifygourmet.security

import com.example.quantifygourmet.repository.UsuarioRepository
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.core.userdetails.User
import org.springframework.security.core.userdetails.UserDetails
import org.springframework.security.core.userdetails.UserDetailsService
import org.springframework.security.core.userdetails.UsernameNotFoundException
import org.springframework.stereotype.Service

/**
 * Implementación de UserDetailsService para Spring Security
 * 
 * NOTA: Aunque el método se llama loadUserByUsername, usamos el DNI
 * como identificador principal para el login
 */
@Service
class CustomUserDetailsService(
    private val usuarioRepository: UsuarioRepository
) : UserDetailsService {

    override fun loadUserByUsername(dni: String): UserDetails {
        val usuario = usuarioRepository.findByDniAndActivoTrue(dni)
            ?: throw UsernameNotFoundException("Usuario no encontrado con DNI: $dni")

        return User.builder()
            .username(usuario.dni) // Usamos DNI como username en Spring Security
            .password(usuario.passwordHash)
            .authorities(SimpleGrantedAuthority("ROLE_${usuario.rol.name}"))
            .accountExpired(false)
            .accountLocked(false)
            .credentialsExpired(false)
            .disabled(!usuario.activo)
            .build()
    }
}
