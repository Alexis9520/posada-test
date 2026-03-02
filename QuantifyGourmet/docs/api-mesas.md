# Documentación Técnica de API: Mesas 🪑

Esta documentación detalla el funcionamiento integral de la gestión de mesas en QuantifyGourmet. Está diseñada para que el equipo de Frontend pueda implementar tanto el sistema de atención como el diseñador visual (Mesa Designer) sin ambigüedades.

**URL Base:** `/api/v1/mesas`  
**Seguridad:** Requiere cabecera `Authorization: Bearer <JWT_TOKEN>`.

---

## 1. Modelo de Datos Detallado (The Source of Truth)

Cada objeto `Mesa` contiene información administrativa y visual. El sistema utiliza un sistema de coordenadas cartesianas para representar las mesas en un Canvas 2D.

### Campos Administrativos
| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `id` | UUID | Identificador único global de la mesa. |
| `numero` | String | Identificador visual (ej: "M1"). Debe ser **único por sede**. |
| `capacidad` | Int | Cantidad de comensales permitidos (mínimo 1). |
| `ubicacion` | String? | Agrupador lógico para el front (ej: "Salón 1", "Terraza", "VIP"). |
| `estado` | Enum | Estado operativo actual. Ver [Sección Estados](#estados-de-mesa). |
| `pedidoActualId`| UUID? | ID del pedido vinculado. Solo presente si el estado es `OCUPADA`. |
| `qrCode` | String? | URL o cadena para el código QR físico de la mesa. |

### Campos de Layout Visual (Canvas)
| Campo | Tipo | Unidad | Descripción |
| :--- | :--- | :--- | :--- |
| `posX` | Double | px | Coordenada horizontal desde el borde izquierdo del contenedor. |
| `posY` | Double | px | Coordenada vertical desde el borde superior del contenedor. |
| `width` | Double | px | Ancho visual de la mesa. |
| `height` | Double | px | Alto visual de la mesa. |
| `rotation` | Double | grados | Ángulo de rotación de la mesa (0 a 360). |
| `forma` | Enum | N/A | Determina la geometría. Ver [Sección Formas](#formas-visuales). |

---

## 2. Endpoints de Consulta

### 2.1 Listar Mesas por Sede
Obtiene el plano completo de mesas para un local. **Accesible por cualquier rol autenticado.**

- **Método:** `GET`
- **Endpoint:** `/sede/{sedeId}`
- **Respuesta Exitosa (200 OK):**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "sedeId": "550e8400-e29b-41d4-a716-446655440000",
    "sedeNombre": "Sede Central",
    "numero": "M1",
    "capacidad": 4,
    "ubicacion": "Salón Principal",
    "estado": "LIBRE",
    "pedidoActualId": null,
    "pedidoActualCodigo": null,
    "qrCode": null,
    "posX": 120.5,
    "posY": 300.0,
    "rotation": 0.0,
    "width": 100.0,
    "height": 100.0,
    "forma": "CUADRADA",
    "createdAt": "2026-02-01T10:00:00"
  }
]
```

### 2.2 Obtener Mesa por ID
Consulta el detalle individual. Útil para refrescar el estado de una sola mesa.

- **Método:** `GET`
- **Endpoint:** `/{id}`
- **Respuesta Exitosa (200 OK):** (Mismo objeto individual que el listado).

### 2.3 Resumen de Sede (Dashboard)
Devuelve conteos rápidos para KPIs o selectores de sede.

- **Método:** `GET`
- **Endpoint:** `/sede/{sedeId}/resumen`
- **Respuesta Exitosa (200 OK):**
```json
{
  "total": 25,
  "libres": 18,
  "ocupadas": 5,
  "reservadas": 2,
  "inactivas": 0
}
```

---

## 3. Endpoints de Operación (Escritura)

### 3.1 Crear Nueva Mesa
Requiere asociar la mesa a una sede mediante la URL.
- **Roles:** `ADMIN_SISTEMA`, `ADMIN_SEDE`

- **Método:** `POST`
- **Endpoint:** `/sede/{sedeId}`
- **JSON Body:**
```json
{
  "numero": "T1",
  "capacidad": 4,
  "ubicacion": "Terraza",
  "posX": 150.0,
  "posY": 200.0,
  "width": 100.0,
  "height": 100.0,
  "rotation": 0.0,
  "forma": "CUADRADA"
}
```
- **Respuesta Exitosa (201 Created):** Devuelve el objeto `MesaResponse` creado.

### 3.2 Actualizar Mesa (Layout Designer)
Este endpoint debe usarse cada vez que se mueva, rote o redimensione una mesa en el diseñador visual.
- **Roles:** `ADMIN_SISTEMA`, `ADMIN_SEDE`

- **Método:** `PUT`
- **Endpoint:** `/{id}`
- **JSON Body:** (Mismo esquema que Crear Mesa).
- **Respuesta Exitosa (200 OK):** Devuelve el objeto `MesaResponse` actualizado.

### 3.3 Cambio de Estado Rápido
Especializado para la operación del mozo (abrir mesa, pagar cuenta, etc.).
- **Roles:** `MOZO`, `ADMIN_SEDE`, `ADMIN_SISTEMA`

- **Método:** `PATCH`
- **Endpoint:** `/{id}/estado`
- **JSON Body:** `{ "estado": "OCUPADA" }`
- **Respuesta Exitosa (200 OK):** Devuelve el objeto `MesaResponse` con el nuevo estado.

### 3.4 Eliminar Mesa (Lógico)
- **Método:** `DELETE`
- **Endpoint:** `/{id}`
- **Respuesta Exitosa (200 OK):**
```json
{
  "success": true,
  "message": "Mesa marcada como inactiva exitosamente",
  "data": null
}
```
