# Documentación de API: Autenticación

Endpoints para el manejo de sesiones, login y gestión de tokens JWT en QuantifyGourmet.

**URL Base:** `/api/v1/auth`  
**Seguridad:** Público para Login y Refresh. Logout requiere Bearer Token.

---

## 1. Iniciar Sesión (Login)
Autentica al usuario mediante su DNI y contraseña. Devuelve un Token de acceso y un Refresh Token.

- **Método:** `POST`
- **Endpoint:** `/login`
- **Seguridad:** `PÚBLICO`
- **Cuerpo de la Petición (JSON):**

| Campo | Tipo | Requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `dni` | String | **Sí** | 8 dígitos del usuario. |
| `password` | String | **Sí** | Contraseña del usuario. |

### Ejemplo de Request
```json
{
  "dni": "12345678",
  "password": "password123"
}
```

### Ejemplo de Respuesta (Success 200 OK)
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
  "type": "Bearer",
  "userId": "550e8400-e29b-41d4-a716-446655440001",
  "dni": "12345678",
  "nombres": "Juan",
  "apellidos": "Pérez",
  "rol": "MOZO",
  "sedeId": "550e8400-e29b-41d4-a716-446655440000",
  "sedeNombre": "Pollería Principal",
  "expiresIn": 86400
}
```

---

## 2. Refrescar Token
Obtiene un nuevo `access token` utilizando el `refresh token` proporcionado. Útil para mantener la sesión activa sin pedir credenciales nuevamente.

- **Método:** `POST`
- **Endpoint:** `/refresh`
- **Seguridad:** `PÚBLICO` (Valida el refresh token internamente)
- **Cuerpo de la Petición (JSON):**

| Campo | Tipo | Requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `refreshToken` | String | **Sí** | El refresh token obtenido en el login. |

### Ejemplo de Request
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

### Ejemplo de Respuesta (Success 200 OK)
Devuelve un nuevo objeto `AuthResponse` con un nuevo token y un nuevo refresh token.

---

## 3. Cerrar Sesión (Logout)
Invalida la sesión actual del usuario.
*Nota: Actualmente el cliente debe eliminar el token localmente.*

- **Método:** `POST`
- **Endpoint:** `/logout`
- **Seguridad:** `Bearer Token JWT`

### Ejemplo de Respuesta (Success 200 OK)
```json
{
  "success": true,
  "message": "Sesión cerrada exitosamente",
  "data": null
}
```

---

## Errores Comunes en Autenticación

| Código | Mensaje | Descripción |
| :--- | :--- | :--- |
| 401 | `Credenciales inválidas` | El DNI o la contraseña no coinciden. |
| 403 | `Token expirado` | El token JWT ha vencido. |
| 404 | `Usuario no encontrado` | El DNI no existe en el sistema. |

---

## Roles del Sistema

A continuación se detallan los roles disponibles en el sistema y su propósito:

| Rol | Descripción |
| :--- | :--- |
| `ADMIN_SISTEMA` | Acceso total al sistema. Puede crear/gestionar sedes y usuarios de cualquier nivel. |
| `ADMIN_SEDE` | Administrador limitado a su sede asignada. Gestiona personal y configuración local. |
| `CAJA` | Encargado de la gestión de pagos, apertura y cierre de caja. |
| `MOZO` | Responsable de la toma de pedidos y atención en mesas. |
| `COCINERO` | Encargado de la preparación de platos y gestión de comandas en cocina. |
| `DELIVERY_COORD` | Coordinador de pedidos externos y repartidores. |
