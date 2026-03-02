# 🔐 Extracción de userId del JWT - Implementación

## Cambios Realizados

### 1. JwtService.kt
- ✅ `generateToken()` ahora acepta `userId` como parámetro opcional
- ✅ Nuevo método `extractUserId()` para extraer el ID del token

### 2. AuthService.kt
- ✅ Al hacer login, el token incluye el `userId` del usuario

### 3. SecurityUtils.kt (Nuevo)
- ✅ `getCurrentUsername()` - Obtiene username del contexto
- ✅ `getCurrentUser()` - Obtiene la entidad Usuario completa
- ✅ `getCurrentUserId()` - Obtiene el UUID del usuario
- ✅ `hasRole()` - Verifica roles
- ✅ `getCurrentToken()` - Obtiene el token JWT

### 4. CajaController.kt
- ✅ Inyecta `SecurityUtils`
- ✅ `abrirCaja()` usa `securityUtils.getCurrentUserId()`
- ✅ `registrarPago()` usa `securityUtils.getCurrentUserId()`
- ✅ `registrarMovimiento()` usa `securityUtils.getCurrentUserId()`
- ✅ Eliminados todos los `UUID.randomUUID()` hardcodeados

### 5. PedidoController.kt
- ✅ Inyecta `SecurityUtils`
- ✅ `anularPedido()` usa `securityUtils.getCurrentUserId()`
- ✅ Eliminado `UUID.randomUUID()` hardcodeado

## Flujo de Autenticación

```
1. Usuario hace POST /api/v1/auth/login
   └── Recibe token JWT con claims:
       ├── sub: username
       ├── userId: UUID del usuario
       ├── iat: fecha emisión
       └── exp: fecha expiración

2. Usuario hace petición con Header:
   Authorization: Bearer eyJhbGciOiJIUzI1NiIs...

3. JwtAuthenticationFilter valida token
   └── Guarda autenticación en SecurityContext

4. Controller usa SecurityUtils
   └── securityUtils.getCurrentUserId()
       └── Obtiene UUID del usuario autenticado

5. Service recibe el userId real
   └── No más UUID.randomUUID()!
```

## Ejemplo de Uso en Controller

```kotlin
@PostMapping("/sede/{sedeId}/abrir")
fun abrirCaja(
    @PathVariable sedeId: UUID,
    @RequestBody request: AbrirCajaRequest
): ResponseEntity<CajaResponse> {
    // Antes (hardcodeado):
    // val usuarioId = UUID.randomUUID() // ❌ MAL
    
    // Ahora (del JWT):
    val usuarioId = securityUtils.getCurrentUserId() // ✅ BIEN
        ?: throw IllegalStateException("No autenticado")
    
    return ResponseEntity.ok(cajaService.abrirCaja(sedeId, usuarioId, request))
}
```

## Token JWT Decodificado (Ejemplo)

```json
{
  "sub": "juan.mozo",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "iat": 1706544000,
  "exp": 1706630400
}
```

## Ventajas

✅ No hay IDs hardcodeados
✅ Cada acción queda registrada con el usuario real
✅ Auditoría completa
✅ Seguridad mejorada
✅ Fácil de usar con SecurityUtils
