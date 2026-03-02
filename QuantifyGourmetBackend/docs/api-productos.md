# Documentación de API: Productos

Gestión del catálogo de productos (platos, bebidas, combos) del sistema QuantifyGourmet.

**URL Base:** `/api/v1/productos`  
**Seguridad:** Requiere Bearer Token JWT.

---

## 1. Listar Productos (Paginado y Filtrado)
Obtiene el catálogo de productos activos. Soporta búsqueda por nombre y filtros por categoría/tipo.

- **Método:** `GET`
- **Endpoint:** `/`
- **Parámetros de Consulta (Query Params):**
    - `nombre` (String, opcional): Búsqueda parcial por nombre (case insensitive).
    - `categoria` (String, opcional): Filtrar por categoría (ver tabla abajo).
    - `tipo` (String, opcional): Filtrar por tipo (`ELABORADO`, `BEBIDA`, `COMBO`).
    - `sedeCocinaId` (UUID, opcional): Filtrar productos que se preparan en una sede específica.
    - `activo` (Boolean, opcional): Filtrar por estado (`true` o `false`).
    - `page` (Int, opcional, default: `0`): Número de página.
    - `size` (Int, opcional, default: `20`): Elementos por página.

### Ejemplo de Respuesta (Success 200 OK)
```json
{
  "content": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440001",
      "nombre": "1/4 Pollo a la Brasa",
      "descripcion": "Incluye papas y ensalada",
      "codigo": "P001",
      "sedeCocinaId": "550e8400-e29b-41d4-a716-446655440000",
      "sedeCocinaNombre": "Sede Central",
      "categoria": "POLLOS",
      "tipo": "ELABORADO",
      "precioVenta": 25.50,
      "imagenUrl": "https://img.com/pollo.jpg",
      "activo": true,
      "createdAt": "2026-02-01T10:00:00"
    }
  ],
  "pageNumber": 0,
  "pageSize": 20,
  "totalElements": 1,
  "totalPages": 1,
  "last": true
}
```

---

## 2. Resumen de Productos por Categoría
Obtiene conteos globales del catálogo por categoría y estado. Este endpoint respeta filtros (`nombre`, `tipo`, `sedeCocinaId`, `activo`) y devuelve también categorías con conteo `0`.

- **Método:** `GET`
- **Endpoint:** `/resumen`
- **Parámetros de Consulta (Query Params):**
    - `nombre` (String, opcional)
    - `tipo` (String, opcional)
    - `sedeCocinaId` (UUID, opcional)
    - `activo` (Boolean, opcional)

### Ejemplo de Respuesta (Success 200 OK)
```json
{
  "total": 64,
  "activos": 58,
  "inactivos": 6,
  "categorias": [
    { "categoria": "POLLOS", "total": 20, "activos": 18, "inactivos": 2 },
    { "categoria": "PARRILLAS", "total": 8, "activos": 7, "inactivos": 1 },
    { "categoria": "CHAUFAS", "total": 10, "activos": 10, "inactivos": 0 }
  ]
}
```

---

## 3. Obtener Producto por ID
Busca el detalle de un producto específico.

- **Método:** `GET`
- **Endpoint:** `/{id}`

---

## 4. Listar por Categoría
Filtra productos según su categoría.

- **Método:** `GET`
- **Endpoint:** `/categoria/{categoria}`
- **Categorías Permitidas:** Ver sección de [Categorías](#categorías-permitidas).

---

## 5. Crear Producto
Registra un nuevo producto en el catálogo.
- **Roles permitidos:** `ADMIN_SISTEMA`, `ADMIN_SEDE`

- **Método:** `POST`
- **Endpoint:** `/`
- **Cuerpo de la Petición (JSON):**

| Campo | Tipo | Requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `nombre` | String | **Sí** | Nombre del producto. Único. |
| `categoria` | String | **Sí** | Ver [Categorías](#categorías-permitidas). |
| `tipo` | String | **Sí** | Ver [Tipos de Producto](#tipos-de-producto). |
| `precioVenta` | Decimal | No | Precio inicial. Genera registro en histórico. |
| `codigo` | String | No | Código corto para botones/atajos. Único. |
| `descripcion` | String | No | Detalle del producto. |
| `sedeCocinaId` | UUID | No | Sede encargada de preparar este item (null = sede local). |
| `imagenUrl` | String | No | Link a la foto del producto. |

### Ejemplo de Request
```json
{
  "nombre": "Gaseosa Inka Cola 1.5L",
  "descripcion": "Botella no retornable",
  "codigo": "B002",
  "categoria": "GASEOSAS",
  "tipo": "BEBIDA",
  "precioVenta": 12.00
}
```

---

## 6. Actualizar Precio
Cambia el precio de venta de un producto y registra el cambio en el histórico.
- **Roles permitidos:** `ADMIN_SISTEMA`, `ADMIN_SEDE`

- **Método:** `PATCH`
- **Endpoint:** `/{id}/precio`

### Ejemplo de Request
```json
{
  "nuevoPrecio": 13.50,
  "motivo": "Aumento de costos del proveedor"
}
```

---

## 7. Eliminar Producto (Lógico)
Desactiva un producto del catálogo.
- **Roles permitidos:** `ADMIN_SISTEMA`, `ADMIN_SEDE`

- **Método:** `DELETE`
- **Endpoint:** `/{id}`

---

## 8. Histórico de Precios
Obtiene todos los cambios de precio que ha tenido un producto.

- **Método:** `GET`
- **Endpoint:** `/{id}/historico-precios`

### Ejemplo de Respuesta
```json
[
  {
    "id": "UUID-HISTORICO",
    "precio": 13.50,
    "fechaInicio": "2026-02-01",
    "fechaFin": null,
    "motivoCambio": "Aumento de costos del proveedor",
    "usuarioNombre": "Admin General"
  },
  {
    "id": "UUID-HISTORICO-ANT",
    "precio": 12.00,
    "fechaInicio": "2026-01-20",
    "fechaFin": "2026-01-31",
    "motivoCambio": "Precio inicial",
    "usuarioNombre": "Admin General"
  }
]
```

---

## Tablas de Referencia

### Categorías Permitidas
`SEGUNDOS`, `SOPAS`, `LICORES`, `REFRESCOS`, `COMBOS`, `POLLOS`, `PARRILLAS`, `CHAUFAS`, `GASEOSAS`, `MATES`.

### Tipos de Producto
| Tipo | Descripción |
| :--- | :--- |
| `ELABORADO` | Platos que requieren preparación en cocina. |
| `BEBIDA` | Productos embotellados o preparados en barra. |
| `COMBO` | Paquetes promocionales que agrupan varios items. |
