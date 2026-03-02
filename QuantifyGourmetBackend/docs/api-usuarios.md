# Documentación de API: Usuarios

Gestión del personal y usuarios del sistema QuantifyGourmet.

**URL Base:** `/api/v1/usuarios`  
**Seguridad:** Requiere Bearer Token JWT.

---

## 1. Listar Usuarios
Obtiene la lista de usuarios.
- **Roles permitidos:** `ADMIN_SISTEMA`, `ADMIN_SEDE`

- **Método:** `GET`
- **Endpoint:** `/`
- **Parámetros de Consulta:**
    - `incluirInactivos` (Boolean, opcional, default: `false`): Si es `true`, incluye usuarios eliminados lógicamente.
    - `estado` (String, opcional): `ACTIVO`, `SUSPENDIDO`, `INACTIVO`.

### Ejemplo de Respuesta (Success 200 OK)
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "dni": "12345678",
    "nombres": "Juan",
    "apellidos": "Pérez",
    "rol": "MOZO",
    "sedeId": "550e8400-e29b-41d4-a716-446655440000",
    "sedeNombre": "Pollería Principal",
    "activo": true,
    "estadoCuenta": "ACTIVO",
    "estadoMotivo": null,
    "estadoActualizadoAt": null,
    "ultimoAcceso": "2026-02-01T08:00:00",
    "createdAt": "2026-01-29T10:30:00"
  }
]
```

---

## 2. Obtener Usuario por ID
Busca un usuario específico por su UUID.

- **Método:** `GET`
- **Endpoint:** `/{id}`
- **Parámetros de Consulta:**
    - `incluirInactivos` (Boolean, opcional, default: `false`).

---

## 3. Listar Usuarios por Sede
Filtra los usuarios pertenecientes a una sede.

- **Método:** `GET`
- **Endpoint:** `/sede/{sedeId}`
- **Parámetros de Consulta:**
    - `incluirInactivos` (Boolean, opcional, default: `false`).

---

## 4. Crear Usuario
Registra un nuevo trabajador en el sistema.
- **Roles permitidos:** `ADMIN_SISTEMA`, `ADMIN_SEDE`

- **Método:** `POST`
- **Endpoint:** `/`
- **Cuerpo de la Petición (JSON):**

| Campo | Tipo | Requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `dni` | String | **Sí** | 8 dígitos exactos. |
| `password` | String | **Sí** | Mínimo 4 caracteres. |
| `nombres` | String | **Sí** | Nombres del usuario. |
| `apellidos` | String | **Sí** | Apellidos del usuario. |
| `rol` | String | **Sí** | `ADMIN_SISTEMA`, `ADMIN_SEDE`, `CAJA`, `MOZO`, `COCINERO`. |
| `sedeId` | UUID | No | Requerido excepto para `ADMIN_SISTEMA`. |

### Ejemplo de Request
```json
{
  "dni": "87654321",
  "password": "password123",
  "nombres": "Carlos",
  "apellidos": "Galán",
  "rol": "CAJA",
  "sedeId": "550e8400-e29b-41d4-a716-446655440000"
}
```

---

## 5. Actualizar Usuario
Modifica datos del usuario. El DNI no se puede editar desde este endpoint.

- **Roles permitidos:** `ADMIN_SISTEMA`, `ADMIN_SEDE`

- **Método:** `PUT`
- **Endpoint:** `/{id}`
- **Cuerpo de la Petición (JSON):**

| Campo | Tipo | Requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `nombres` | String | **Sí** | Nombres del usuario. |
| `apellidos` | String | **Sí** | Apellidos del usuario. |
| `password` | String | No | Si llega vacío o no se envía, no se cambia. Si se envía, mínimo 4 caracteres. |
| `rol` | String | **Sí** | `ADMIN_SISTEMA`, `ADMIN_SEDE`, `CAJA`, `MOZO`, `COCINERO`. |
| `sedeId` | UUID | No | Requerido excepto para `ADMIN_SISTEMA`. |

### Ejemplo de Request
```json
{
  "nombres": "Carlos",
  "apellidos": "Galán",
  "password": "",
  "rol": "CAJA",
  "sedeId": "550e8400-e29b-41d4-a716-446655440000"
}
```

---

## 6. Eliminar Usuario (Lógico)
Desactiva la cuenta del usuario (estado `INACTIVO`).
- **Roles permitidos:** `ADMIN_SISTEMA`

- **Método:** `DELETE`
- **Endpoint:** `/{id}`

### Ejemplo de Respuesta
```json
{
  "success": true,
  "message": "Usuario eliminado exitosamente"
}
```

---

## 7. Restaurar Usuario
Reactiva la cuenta de un usuario (estado `ACTIVO`).
- **Roles permitidos:** `ADMIN_SISTEMA`

- **Método:** `PATCH`
- **Endpoint:** `/{id}/restore`

---

## 8. Actualizar Estado de Cuenta
Permite cambiar el estado de cuenta de un usuario en forma explícita.
- **Roles permitidos:** `ADMIN_SISTEMA`

- **Método:** `PATCH`
- **Endpoint:** `/{id}/estado`
- **Cuerpo de la Petición (JSON):**

| Campo | Tipo | Requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `estado` | String | **Sí** | `ACTIVO`, `SUSPENDIDO`, `INACTIVO` |
| `motivo` | String | Condicional | Obligatorio para `SUSPENDIDO` e `INACTIVO` |

### Ejemplo de Request
```json
{
  "estado": "SUSPENDIDO",
  "motivo": "Falta administrativa"
}
```
