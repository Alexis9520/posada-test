# 🧪 HTTP Requests para Testing

Esta carpeta contiene archivos `.http` para probar la API rápidamente.

## 📋 Requisitos

### VS Code
Instalar extensión: **REST Client** (de Huachao Mao)

### IntelliJ IDEA
Ya incluye soporte nativo para archivos `.http`

## 🚀 Cómo usar

1. **Asegurarte que la app esté corriendo:**
   ```bash
   ./gradlew bootRun
   # o
   make dev
   ```

2. **Abrir el archivo `requests.http`**

3. **Ejecutar requests en orden:**
   - Click en "Send Request" (VS Code)
   - Click en el ícono de play (IntelliJ)

## 📁 Archivos

| Archivo | Descripción |
|---------|-------------|
| `requests.http` | Flujo completo de testing (30 requests) |

## 🔀 Flujo de Testing

El archivo `requests.http` está organizado en este orden:

1. **Auth** (1-2) - Login y obtener token
2. **Sedes** (3-6) - Crear sedes
3. **Usuarios** (7-9) - Crear mozo y caja
4. **Mesas** (10-14) - Crear y gestionar mesas
5. **Productos** (15-19) - Crear productos y actualizar precios
6. **Pedidos** (20-23) - Crear pedido y enviar a cocina
7. **Caja** (24-30) - Abrir caja, pagos, cierre

## 📝 Variables

Las variables se guardan automáticamente entre requests:

```http
@authToken = {{login.response.body.token}}
@sedId = {{createSedePolleria.response.body.id}}
@userId = {{createMozo.response.body.id}}
@mesaId = {{createMesa.response.body.id}}
@productoId = {{createProducto.response.body.id}}
@pedidoId = {{createPedido.response.body.id}}
@cajaId = {{abrirCaja.response.body.id}}
```

## 🎯 Ejemplos de uso

### Login y usar token
```http
### Login
# @name login
POST {{baseUrl}}/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}

### Usar token en siguiente request
GET {{baseUrl}}/sedes
Authorization: Bearer {{login.response.body.token}}
```

### Crear y usar recurso
```http
### Crear mesa
# @name createMesa
POST {{baseUrl}}/mesas/sede/{{sedId}}
...

### Usar ID creado
GET {{baseUrl}}/mesas/{{createMesa.response.body.id}}
```

## ⚠️ Notas

- Los IDs se guardan en memoria (no persisten entre sesiones)
- Si la app se reinicia, los datos se pierden (H2 en memoria)
- Para PostgreSQL real, los datos persisten

## 🔧 Tips

### En VS Code:
- `Ctrl+Alt+L` - Reformatear JSON
- Click derecho → "Generate Code Snippet"
- Variables de entorno en `.env` file

### En IntelliJ:
- Autocompletado de endpoints
- Validación de sintaxis
- Historial de requests
