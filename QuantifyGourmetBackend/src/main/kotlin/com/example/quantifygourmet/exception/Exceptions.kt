package com.example.quantifygourmet.exception

import org.springframework.http.HttpStatus

/**
 * Excepción base para errores de la aplicación
 */
abstract class QuantifyGourmetException(
    message: String,
    val status: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
    val errorCode: String = "INTERNAL_ERROR"
) : RuntimeException(message)

/**
 * Recurso no encontrado
 */
class ResourceNotFoundException(
    resourceName: String,
    identifier: String
) : QuantifyGourmetException(
    message = "$resourceName no encontrado con identificador: $identifier",
    status = HttpStatus.NOT_FOUND,
    errorCode = "RESOURCE_NOT_FOUND"
)

/**
 * Recurso ya existe
 */
class ResourceAlreadyExistsException(
    resourceName: String,
    field: String,
    value: String
) : QuantifyGourmetException(
    message = "$resourceName ya existe con $field: $value",
    status = HttpStatus.CONFLICT,
    errorCode = "RESOURCE_ALREADY_EXISTS"
)

/**
 * Error de autenticación
 */
class AuthenticationException(
    message: String = "Credenciales inválidas"
) : QuantifyGourmetException(
    message = message,
    status = HttpStatus.UNAUTHORIZED,
    errorCode = "AUTHENTICATION_ERROR"
)

/**
 * Error de autorización
 */
class AuthorizationException(
    message: String = "No tiene permisos para realizar esta acción"
) : QuantifyGourmetException(
    message = message,
    status = HttpStatus.FORBIDDEN,
    errorCode = "AUTHORIZATION_ERROR"
)

/**
 * Error de validación
 */
class ValidationException(
    message: String,
    val errors: Map<String, String> = emptyMap()
) : QuantifyGourmetException(
    message = message,
    status = HttpStatus.BAD_REQUEST,
    errorCode = "VALIDATION_ERROR"
)

/**
 * Error de negocio
 */
class BusinessException(
    message: String
) : QuantifyGourmetException(
    message = message,
    status = HttpStatus.BAD_REQUEST,
    errorCode = "BUSINESS_ERROR"
)

/**
 * Token JWT expirado
 */
class TokenExpiredException(
    message: String = "Token de autenticación expirado"
) : QuantifyGourmetException(
    message = message,
    status = HttpStatus.UNAUTHORIZED,
    errorCode = "TOKEN_EXPIRED"
)

/**
 * Token JWT inválido (malformado, firma inválida, etc.)
 */
class InvalidTokenException(
    message: String = "Token de autenticación inválido"
) : QuantifyGourmetException(
    message = message,
    status = HttpStatus.UNAUTHORIZED,
    errorCode = "TOKEN_INVALID"
)

/**
 * Token JWT no proporcionado
 */
class MissingTokenException(
    message: String = "Token de autenticación requerido"
) : QuantifyGourmetException(
    message = message,
    status = HttpStatus.UNAUTHORIZED,
    errorCode = "TOKEN_MISSING"
)
