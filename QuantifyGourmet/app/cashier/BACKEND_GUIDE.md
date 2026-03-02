# 📘 GUÍA DE INTEGRACIÓN BACKEND - Módulo Cashier

> **Versión:** 2.0  
> **Fecha:** 2026-02-06  
> **Estado:** ✅ Integrado con Backend Real

---

## 📋 RESUMEN

El módulo Cashier ahora está **completamente integrado** con el backend Kotlin/Spring Boot. Todas las llamadas API usan los endpoints reales del backend.

---

## 🔌 ENDPOINTS UTILIZADOS

### Base URL: `/api/v1`

| Funcionalidad | Método | Endpoint | Descripción |
|--------------|--------|----------|-------------|
| **Caja Activa** | GET | `/caja/sede/{sedeId}/abierta` | Obtiene caja abierta de la sede |
| **Abrir Caja** | POST | `/caja/sede/{sedeId}/abrir` | Abre nueva sesión de caja |
| **Cerrar Caja** | POST | `/caja/{cajaId}/cerrar` | Cierra caja con arqueo |
| **Estado Caja** | GET | `/caja/{cajaId}/estado` | Obtiene totales y estado actual |
| **Registrar Pago** | POST | `/caja/{cajaId}/pago` | Procesa pago de pedido |
| **Listar Pagos** | GET | `/caja/{cajaId}/pagos` | Historial de pagos de la sesión |
| **Movimiento** | POST | `/caja/{cajaId}/movimiento` | Registra entrada/salida |
| **Pedidos Pendientes** | GET | `/pedidos/sede/{sedeId}/pendientes-pago` | Pedidos listos para pagar |

---

## 📦 CONTRATOS DE API

### 1. Abrir Caja

**Request:**
```json
POST /api/v1/caja/sede/{sedeId}/abrir
{
  "montoApertura": 200.00
}
```

**Response (201):**
```json
{
  "id": "uuid",
  "sedeId": "uuid",
  "sedeNombre": "Pollería Principal",
  "usuarioId": "uuid",
  "usuarioNombre": "Juan Pérez",
  "montoApertura": 200.00,
  "montoCierre": null,
  "montoSistema": null,
  "diferencia": null,
  "estado": "ABIERTA",
  "fechaApertura": "2026-02-06T10:00:00",
  "fechaCierre": null
}
```

---

### 2. Cerrar Caja

**Request:**
```json
POST /api/v1/caja/{cajaId}/cerrar
{
  "montoCierre": 1500.00,
  "arqueoEfectivo": {
    "billetes_200": 5,
    "billetes_100": 10,
    "monedas_1": 20,
    "monedas_0.5": 10
  },
  "arqueoNotas": "Todo cuadrado"
}
```

**Notas:**
- `montoSistema` y `diferencia` se calculan automáticamente en el backend
- El arqueo es opcional (formato libre `Map<String, Any>`)

---

### 3. Registrar Pago

**Request:**
```json
POST /api/v1/caja/{cajaId}/pago
{
  "pedidoId": "uuid",
  "metodoPago": "EFECTIVO",
  "montoRecibido": 200.00,
  "propina": 0
}
```

**Métodos de pago soportados:**
- `EFECTIVO`
- `YAPE`
- `PLIN`
- `PAGO_CONTRA_ENTREGA`

**Notas:**
- `montoRecibido` solo para EFECTIVO (para calcular vuelto)
- El monto del pedido se toma del pedido, no del request
- El backend actualiza el estado del pedido a "PAGADO"

---

### 4. Estado de Caja (Totales)

**Response:**
```json
{
  "cajaId": "uuid",
  "estado": "ABIERTA",
  "totalVentas": 2845.50,
  "totalEfectivo": 1250.00,
  "totalTarjetas": 0,
  "totalDigitales": 595.50,
  "totalEntradas": 0,
  "totalSalidas": 0,
  "saldoEsperado": 1450.00,
  "cantidadPedidos": 47
}
```

**Notas:**
- `saldoEsperado` = `apertura` + `efectivo` + `entradas` - `salidas`
- `totalDigitales` incluye YAPE + PLIN

---

### 5. Pedidos Pendientes de Pago

**Response:**
```json
[
  {
    "id": "uuid",
    "codigo": "M-250206-001",
    "tipo": "MESA",
    "estado": "ENTREGADO",
    "sedeOrigenId": "uuid",
    "sedeOrigenNombre": "Pollería Principal",
    "mesaId": "uuid",
    "mesaNumero": "05",
    "mozoId": "uuid",
    "mozoNombre": "Juan Pérez",
    "clienteNombre": "Familia González",
    "subtotal": 145.90,
    "descuento": 0,
    "total": 145.90,
    "horaCreacion": "2026-02-06T14:00:00",
    "items": [
      {
        "id": "uuid",
        "productoId": "uuid",
        "productoNombre": "Pollo a la Brasa",
        "cantidad": 1,
        "productoPrecio": 85.00,
        "subtotal": 85.00,
        "tipo": "MESA",
        "estadoCocina": "ENTREGADO"
      }
    ]
  }
]
```

---

## ⚠️ DIFERENCIAS CON LA VERSIÓN ANTERIOR

### Cambios importantes:

| Aspecto | Antes (Mock) | Ahora (Backend Real) |
|---------|--------------|---------------------|
| Rutas base | `/cash-sessions`, `/payments` | `/caja`, `/pedidos` |
| `sedeId` en body | Sí | No (viene del JWT/path) |
| `usuarioId` en body | Sí | No (viene del JWT) |
| `impuestos` en pedido | Sí | No (no existe en backend) |
| `sedeNombre` en pedido | `sedeNombre` | `sedeOrigenNombre` |
| Ventas por hora | Disponible | No implementado en backend |
| Totales en caja | `totalVentas`, `cantidadTransacciones` | Se calculan del estado |

---

## 🔒 SEGURIDAD

Todos los endpoints requieren:
- Header `Authorization: Bearer {token}`
- Usuario autenticado con rol apropiado:
  - `CAJA`, `ADMIN_SEDE`, o `ADMIN_SISTEMA` para abrir/cerrar caja
  - `CAJA`, `MOZO`, `ADMIN_SEDE` para registrar pagos

---

## 🧪 MODO MOCK

Para desarrollo local, puedes activar el modo mock:

```typescript
// En app/cashier/page.tsx
useCashRegister({
  userId: currentUser?.id,
  sedeId: currentUser?.sedeId,
  enableMock: true, // Cambiar a true para usar datos falsos
})
```

---

## ✅ CHECKLIST DE FUNCIONALIDADES

- [x] Abrir caja con monto inicial
- [x] Ver caja activa de la sede
- [x] Listar pedidos pendientes de pago
- [x] Procesar pagos (EFECTIVO, YAPE, PLIN)
- [x] Calcular vuelto para efectivo
- [x] Registrar movimientos de caja (entrada/salida)
- [x] Ver estado de caja (totales por método)
- [x] Cerrar caja con arqueo
- [x] Historial de transacciones

---

## 📝 NOTAS PARA DESARROLLADORES

1. **El backend calcula automáticamente:**
   - `montoSistema` y `diferencia` en el cierre
   - Totales por método de pago
   - Estado del pedido (cambia a PAGADO)

2. **Campos que el frontend ya NO envía:**
   - `sedeId` y `usuarioId` en el body (el backend los saca del JWT)
   - `monto` en el pago (el backend lo saca del pedido)
   - `cajaSesionId` en el pago (el backend lo saca de la URL)

3. **Limitaciones actuales del backend:**
   - No hay endpoint de ventas por hora (salesByHour queda vacío)
   - No hay desglose de YAPE vs PLIN en el estado (ambos van a "digitales")
   - No hay campo `cantidadTransacciones` en CajaResponse (se calcula en frontend)

---

## 🐛 DEBUGGING

Si hay errores de conexión:

1. Verificar que `API_URL` en `lib/config.ts` apunte al backend correcto
2. Verificar que el token JWT esté vigente
3. Revisar consola del navegador para errores detallados
4. El hook muestra toasts con los errores del backend
