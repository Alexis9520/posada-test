# Backend Guide - Módulo de Perfil de Usuario

## Descripción
Página de perfil para que el usuario logueado pueda ver su información personal y estadísticas.

---

## Endpoints Requeridos

### 1. Obtener Perfil Completo
```
GET /api/users/me
```

**Headers:**
```
Authorization: Bearer {token}
```

**Response 200:**
```json
{
  "id": "uuid",
  "dni": "12345678",
  "name": "Juan Pérez",
  "email": "juan@example.com",
  "phone": "999888777",
  "role": "ADMINISTRADOR",
  "site": "restaurante",
  "sedeId": "uuid-sede",
  "sedeNombre": "Sede Principal",
  "avatar": "https://...",
  "createdAt": "2024-01-15",
  "lastLogin": "2026-02-02T10:30:00"
}
```

### 2. Actualizar Perfil
```
PUT /api/users/me
```

**Headers:**
```
Authorization: Bearer {token}
Content-Type: application/json
```

**Body:**
```json
{
  "name": "Juan Pérez Actualizado",
  "email": "juan.nuevo@example.com",
  "phone": "999888777"
}
```

**Response 200:**
```json
{
  "message": "Perfil actualizado correctamente",
  "user": { ... }
}
```

### 3. Cambiar Contraseña
```
POST /api/users/me/change-password
```

**Headers:**
```
Authorization: Bearer {token}
Content-Type: application/json
```

**Body:**
```json
{
  "currentPassword": "oldpass123",
  "newPassword": "newpass456"
}
```

**Response 200:**
```json
{
  "message": "Contraseña cambiada correctamente"
}
```

**Error 400:**
```json
{
  "error": "La contraseña actual es incorrecta"
}
```

### 4. Estadísticas del Usuario (Opcional)
```
GET /api/users/me/stats
```

**Headers:**
```
Authorization: Bearer {token}
```

**Response 200:**
```json
{
  "totalOrders": 156,
  "totalSales": 24580.50,
  "sessionsCount": 42,
  "memberSince": "2024-01-15"
}
```

---

## Modelo de Datos Sugerido

```sql
-- Extensión de la tabla users existente
ALTER TABLE users ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500);
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login TIMESTAMP;

-- Tabla de sesiones para conteo
CREATE TABLE user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  login_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  logout_at TIMESTAMP,
  ip_address INET
);

-- Índices recomendados
CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_login_at ON user_sessions(login_at);
```

---

## Validaciones de Seguridad

1. **Autenticación requerida** - Todos los endpoints deben validar el JWT
2. **Validación de contraseña actual** - Para cambio de contraseña
3. **Sanitización de inputs** - Prevenir XSS en campos de texto
4. **Rate limiting** - Máximo 5 intentos de cambio de contraseña por hora
5. **Auditoría** - Loggear cambios de contraseña y actualizaciones de perfil

---

## Notas de Implementación

- El frontend YA tiene el usuario básico en el store (nombre, dni, rol, sede)
- Este módulo es principalmente de LECTURA por ahora
- Las estadísticas pueden calcularse desde tablas existentes (pedidos, ventas)
- El avatar es opcional, usar iniciales como fallback
