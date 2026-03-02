# Documentación de API: Sedes

Gestión de las sedes (locales físicos) del sistema QuantifyGourmet.

**URL Base:** `/api/v1/sedes`  
**Seguridad:** Requiere Bearer Token JWT.

---

## 1. Listar Sedes
Obtiene una lista de las sedes registradas en el sistema.

- **Método:** `GET`
- **Endpoint:** `/`
- **Parámetros de Consulta (Query Params):**
    - `incluirInactivos` (Boolean, opcional, default: `false`): Si es `true`, incluye sedes que han sido eliminadas lógicamente.

### Ejemplo de Respuesta (Success 200 OK)
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "nombre": "Pollería Principal",
    "tipo": "POLLERIA",
    "direccion": "Av. Los Proceres 123",
    "telefono": "987654321",
    "activo": true,
    "createdAt": "2026-01-29T10:30:00"
  },
  {
    "id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
    "nombre": "Sede Norte (Inactiva)",
    "tipo": "RESTAURANTE",
    "direccion": "Calle Falsa 123",
    "telefono": null,
    "activo": false,
    "createdAt": "2026-01-30T15:20:00"
  }
]
```

---

## 2. Obtener Sede por ID
Busca una sede específica mediante su identificador único.

- **Método:** `GET`
- **Endpoint:** `/{id}`
- **Parámetros de Consulta:**
    - `incluirInactivos` (Boolean, opcional, default: `false`).

### Ejemplo de Respuesta (Success 200 OK)
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "nombre": "Pollería Principal",
  "tipo": "POLLERIA",
  "direccion": "Av. Los Proceres 123",
  "telefono": "987654321",
  "activo": true,
  "createdAt": "2026-01-29T10:30:00"
}
```

---

## 3. Crear Sede
Registra una nueva sede en el sistema.
- **Roles permitidos:** `ADMIN_SISTEMA`, `ADMIN_SEDE`

- **Método:** `POST`
- **Endpoint:** `/`
- **Cuerpo de la Petición (JSON):**

| Campo | Tipo | Requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `nombre` | String | **Sí** | Nombre descriptivo de la sede. |
| `tipo` | String | **Sí** | Valores permitidos: `RESTAURANTE`, `POLLERIA`. |
| `direccion` | String | No | Dirección física del local. |
| `telefono` | String | No | Número de contacto. |

### Ejemplo de Request
```json
{
  "nombre": "Sede Sur New",
  "tipo": "RESTAURANTE",
  "direccion": "Av. El Sol 456",
  "telefono": "01-4445566"
}
```

### Ejemplo de Respuesta (Created 201)
```json
{
  "id": "b2b2b2b2-b2b2-b2b2-b2b2-b2b2b2b2b2b2",
  "nombre": "Sede Sur New",
  "tipo": "RESTAURANTE",
  "direccion": "Av. El Sol 456",
  "telefono": "01-4445566",
  "activo": true,
  "createdAt": "2026-02-01T12:00:00"
}
```

---

## 4. Actualizar Sede
Modifica los datos de una sede existente.
- **Roles permitidos:** `ADMIN_SISTEMA`, `ADMIN_SEDE`

- **Método:** `PUT`
- **Endpoint:** `/{id}`
- **Cuerpo de la Petición (JSON):** (Mismo formato que Crear Sede)

### Ejemplo de Request
```json
{
  "nombre": "Sede Sur - Express",
  "tipo": "RESTAURANTE",
  "direccion": "Av. El Sol 456, Int 10",
  "telefono": "999888777"
}
```

### Ejemplo de Respuesta (Success 200 OK)
```json
{
  "id": "b2b2b2b2-b2b2-b2b2-b2b2-b2b2b2b2b2b2",
  "nombre": "Sede Sur - Express",
  "tipo": "RESTAURANTE",
  "direccion": "Av. El Sol 456, Int 10",
  "telefono": "999888777",
  "activo": true,
  "createdAt": "2026-02-01T12:00:00"
}
```

---

## 5. Eliminar Sede (Lógico)
Desactiva una sede del sistema. No se elimina de la base de datos.
- **Roles permitidos:** `ADMIN_SISTEMA`

- **Método:** `DELETE`
- **Endpoint:** `/{id}`

### Ejemplo de Respuesta (Success 200 OK)
```json
{
  "success": true,
  "message": "Sede eliminada correctamente",
  "data": null
}
```

---

## 6. Restaurar Sede
Reactiva una sede que fue previamente eliminada lógicamente.
- **Roles permitidos:** `ADMIN_SISTEMA`

- **Método:** `PATCH`
- **Endpoint:** `/{id}/restore`

### Ejemplo de Respuesta (Success 200 OK)
```json
{
  "success": true,
  "message": "Sede restaurada correctamente",
  "data": null
}
```

---

## Tipos de Sede Permitidos

Al crear o actualizar una sede, el campo `tipo` solo acepta los siguientes valores (en mayúsculas):

| Tipo | Descripción |
| :--- | :--- |
| `RESTAURANTE` | Sede estándar con atención a mesa y carta variada. |
| `POLLERIA` | Sede especializada en pollos a la brasa y complementos. |

> **Nota:** Aunque el sistema tiene definidos otros tipos internamente (`BAR`, `DELIVERY_HUB`), actualmente la lógica de negocio solo permite la creación de sedes tipo **RESTAURANTE** o **POLLERIA**.
