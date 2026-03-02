# 📘 GUÍA DE INTEGRACIÓN BACKEND - Módulo Kardex de Mozo

> **Versión:** 1.0  
> **Fecha:** 2026-02-02  
> **Estado:** Listo para implementación

---

## 📋 RESUMEN

El Kardex de Mozo es un **reporte diario de rendimiento** que muestra:
- Ventas totales por mozo
- Detalle de pedidos atendidos
- Timeline de actividad
- Estadísticas (ticket promedio, mesas, etc.)
- Capacidad de impresión de reporte

---

## 🗄️ MODELO DE DATOS (Relacional)

### Datos Existentes (Reutilizar)

El módulo **NO requiere nuevas tablas**. Usa las existentes:

```sql
-- Tablas necesarias:
- pedidos (con mozo_id, hora_creacion, total, etc.)
- pedido_detalles (items de cada pedido)
- pagos (método de pago, propina)
- usuarios (datos del mozo)
- sedes (para filtrado)
```

### Vista Materializada Recomendada (Opcional)

Para performance en consultas frecuentes:

```sql
CREATE MATERIALIZED VIEW kardex_mozo_diario AS
SELECT 
  p.mozo_id,
  u.nombre_completo as mozo_nombre,
  DATE(p.hora_creacion) as fecha,
  p.sede_id,
  COUNT(*) as cantidad_pedidos,
  SUM(p.total) as total_ventas,
  AVG(p.total) as ticket_promedio,
  -- etc.
FROM pedidos p
JOIN usuarios u ON p.mozo_id = u.id
WHERE p.estado = 'PAGADO'
GROUP BY p.mozo_id, u.nombre_completo, DATE(p.hora_creacion), p.sede_id;

-- Refrescar cada hora o con trigger
CREATE INDEX idx_kardex_fecha ON kardex_mozo_diario(fecha);
```

---

## 🔌 ENDPOINTS REQUERIDOS

### 1. Listado de Kardex (Ranking)

#### GET `/api/waiter-kardex`
Obtiene el kardex de todos los mozos para una fecha.

**Query Params:**
```typescript
{
  fecha: string       // YYYY-MM-DD (requerido)
  sedeId?: string     // UUID (opcional)
}
```

**Response (200):**
```json
{
  "data": [
    {
      "mozoId": "uuid",
      "mozoNombre": "Juan Pérez",
      "mozoAvatar": "JP",
      "sedeId": "uuid",
      "sedeNombre": "Pollería Principal",
      "fecha": "2026-02-02",
      
      "horaInicio": "2026-02-02T10:30:00Z",
      "horaFin": "2026-02-02T22:15:00Z",
      "duracionMinutos": 705,
      
      "totalVentas": 1240.50,
      "cantidadPedidos": 23,
      "ticketPromedio": 53.93,
      "cantidadItems": 89,
      "mesasAtendidas": 15,
      "totalPropinas": 120.00,
      
      "pedidosPorTipo": {
        "MESA": 14,
        "LLEVAR": 5,
        "DELIVERY": 4
      },
      
      "ventasPorHora": [
        { "hora": 10, "horaLabel": "10h", "ventas": 120.00, "pedidos": 2 },
        { "hora": 11, "horaLabel": "11h", "ventas": 245.50, "pedidos": 4 }
      ],
      
      "pedidos": [ /* ... array de pedidos ... */ ]
    }
  ],
  "meta": {
    "fecha": "2026-02-02",
    "totalMozos": 5,
    "totalVentasEquipo": 5234.00
  }
}
```

---

### 2. Kardex Individual

#### GET `/api/waiter-kardex/{mozoId}`
Detalle completo de un mozo específico.

**Query Params:**
```typescript
{
  fecha: string       // YYYY-MM-DD (requerido)
}
```

**Response (200):** Mismo objeto que en el listado.

---

### 3. Comparativa Histórica

#### GET `/api/waiter-kardex/{mozoId}/comparison`
Compara rendimiento vs períodos anteriores.

**Query Params:**
```typescript
{
  fecha: string       // Fecha base de comparación
}
```

**Response (200):**
```json
{
  "mozoId": "uuid",
  "mozoNombre": "Juan Pérez",
  "hoy": {
    "ventas": 1240.50,
    "pedidos": 23
  },
  "ayer": {
    "ventas": 1100.00,
    "pedidos": 20
  },
  "promedioSemana": {
    "ventas": 1150.00,
    "pedidos": 21
  },
  "tendencia": "up",        // up | down | same
  "cambioPorcentaje": 12.7
}
```

---

## 🔍 SQL DE REFERENCIA

### Query Principal (Kardex)

```sql
-- Obtener kardex de todos los mozos para una fecha
SELECT 
  u.id as mozo_id,
  u.nombre_completo as mozo_nombre,
  LEFT(u.nombre_completo, 2) as mozo_avatar,
  s.id as sede_id,
  s.nombre as sede_nombre,
  DATE(p.hora_creacion) as fecha,
  
  -- Horario
  MIN(p.hora_creacion) as hora_inicio,
  MAX(p.hora_cierre) as hora_fin,
  EXTRACT(EPOCH FROM (MAX(p.hora_cierre) - MIN(p.hora_creacion)))/60 as duracion_minutos,
  
  -- KPIs
  COUNT(DISTINCT p.id) as cantidad_pedidos,
  SUM(p.total) as total_ventas,
  AVG(p.total) as ticket_promedio,
  SUM(pg.propina) as total_propinas,
  COUNT(DISTINCT p.mesa_id) as mesas_atendidas,
  
  -- Pedidos por tipo
  COUNT(*) FILTER (WHERE p.tipo = 'MESA') as pedidos_mesa,
  COUNT(*) FILTER (WHERE p.tipo = 'LLEVAR') as pedidos_llevar,
  COUNT(*) FILTER (WHERE p.tipo = 'DELIVERY') as pedidos_delivery

FROM pedidos p
JOIN usuarios u ON p.mozo_id = u.id
JOIN sedes s ON p.sede_origen_id = s.id
LEFT JOIN pagos pg ON pg.pedido_id = p.id

WHERE DATE(p.hora_creacion) = :fecha
  AND p.estado = 'PAGADO'
  AND (:sedeId IS NULL OR p.sede_origen_id = :sedeId)

GROUP BY u.id, u.nombre_completo, s.id, s.nombre, DATE(p.hora_creacion)
ORDER BY total_ventas DESC;
```

### Query: Pedidos Detallados

```sql
-- Obtener pedidos de un mozo en una fecha
SELECT 
  p.id,
  p.codigo,
  p.tipo,
  p.estado,
  p.hora_creacion,
  p.hora_cierre,
  EXTRACT(EPOCH FROM (p.hora_cierre - p.hora_creacion))/60 as duracion_minutos,
  p.mesa_id,
  m.numero as mesa_numero,
  p.cliente_nombre,
  p.subtotal,
  p.descuento,
  p.impuestos,
  p.total,
  COALESCE(pg.propina, 0) as propina,
  pg.metodo_pago,
  p.notas,
  
  -- Items
  json_agg(
    json_build_object(
      'id', pd.id,
      'productoId', pd.producto_id,
      'productoNombre', pd.producto_nombre,
      'cantidad', pd.cantidad,
      'precioUnitario', pd.producto_precio,
      'subtotal', pd.subtotal,
      'notas', pd.notas
    )
  ) FILTER (WHERE pd.anulado = false) as items,
  
  -- Items anulados
  json_agg(
    json_build_object(
      'itemId', pd.id,
      'productoNombre', pd.producto_nombre,
      'cantidad', pd.cantidad,
      'monto', pd.subtotal,
      'motivo', pd.motivo_anulacion,
      'anuladoEn', pd.anulado_en
    )
  ) FILTER (WHERE pd.anulado = true) as items_anulados

FROM pedidos p
LEFT JOIN mesas m ON p.mesa_id = m.id
LEFT JOIN pedido_detalles pd ON pd.pedido_id = p.id
LEFT JOIN pagos pg ON pg.pedido_id = p.id

WHERE p.mozo_id = :mozoId
  AND DATE(p.hora_creacion) = :fecha
  AND p.estado = 'PAGADO'

GROUP BY p.id, p.codigo, p.tipo, p.estado, p.hora_creacion, p.hora_cierre,
         p.mesa_id, m.numero, p.cliente_nombre, p.subtotal, p.descuento,
         p.impuestos, p.total, pg.propina, pg.metodo_pago, p.notas

ORDER BY p.hora_creacion ASC;
```

### Query: Ventas por Hora

```sql
-- Agregar al query principal o hacer separado
SELECT 
  EXTRACT(HOUR FROM p.hora_creacion) as hora,
  SUM(p.total) as ventas,
  COUNT(*) as pedidos
FROM pedidos p
WHERE p.mozo_id = :mozoId
  AND DATE(p.hora_creacion) = :fecha
  AND p.estado = 'PAGADO'
GROUP BY EXTRACT(HOUR FROM p.hora_creacion)
ORDER BY hora;
```

---

## ⚡ OPTIMIZACIONES

### Índices Recomendados

```sql
-- Para queries de kardex (críticos)
CREATE INDEX idx_pedidos_mozo_fecha ON pedidos(mozo_id, DATE(hora_creacion));
CREATE INDEX idx_pedidos_fecha_estado ON pedidos(DATE(hora_creacion), estado);
CREATE INDEX idx_pedidos_sede_fecha ON pedidos(sede_origen_id, DATE(hora_creacion));

-- Para joins
CREATE INDEX idx_pagos_pedido ON pagos(pedido_id);
CREATE INDEX idx_detalles_pedido ON pedido_detalles(pedido_id);
```

### Caché

```java
// Ejemplo en Spring Boot
@Cacheable(value = "kardexMozo", key = "#fecha.toString() + '-' + #sedeId")
public List<WaiterKardex> getKardex(LocalDate fecha, UUID sedeId) {
    // ... query
}

// Invalidar al crear nuevo pedido
@CacheEvict(value = "kardexMozo", allEntries = true)
public void evictKardexCache() {}
```

---

## 🔒 SEGURIDAD

### Roles Permitidos

```java
@PreAuthorize("hasAnyRole('ADMIN_SISTEMA', 'ADMIN_SEDE', 'CAJA')")
@GetMapping("/api/waiter-kardex")
public ResponseEntity<?> getKardex(...) { }
```

### Validaciones

1. **Sede:** Usuario solo ve mozos de su sede asignada (excepto ADMIN_SISTEMA)
2. **Fecha:** Máximo 90 días en el pasado (configurable)
3. **Rate Limit:** Máximo 10 requests/minuto por usuario

---

## 🧪 TESTING

### Datos de Prueba

```sql
-- Insertar pedidos de prueba para un mozo
INSERT INTO pedidos (id, codigo, tipo, estado, mozo_id, sede_origen_id, 
                     hora_creacion, hora_cierre, total)
VALUES 
  (gen_random_uuid(), 'P-99901', 'MESA', 'PAGADO', :mozoId, :sedeId,
   '2026-02-02 10:30:00', '2026-02-02 11:00:00', 120.50),
  (gen_random_uuid(), 'P-99902', 'LLEVAR', 'PAGADO', :mozoId, :sedeId,
   '2026-02-02 11:15:00', '2026-02-02 11:30:00', 89.90);
```

---

## 📊 EJEMPLO DE IMPLEMENTACIÓN (Spring Boot)

```java
@RestController
@RequestMapping("/api/waiter-kardex")
@RequiredArgsConstructor
public class WaiterKardexController {

    private final WaiterKardexService service;

    @GetMapping
    public ResponseEntity<ApiResponse<List<WaiterKardex>>> getAll(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
            @RequestParam(required = false) UUID sedeId) {
        
        var data = service.getKardexByDate(fecha, sedeId);
        return ResponseEntity.ok(ApiResponse.success(data));
    }

    @GetMapping("/{mozoId}")
    public ResponseEntity<ApiResponse<WaiterKardex>> getByWaiter(
            @PathVariable UUID mozoId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        
        var data = service.getKardexByWaiterAndDate(mozoId, fecha);
        return ResponseEntity.ok(ApiResponse.success(data));
    }

    @GetMapping("/{mozoId}/comparison")
    public ResponseEntity<ApiResponse<WaiterComparison>> getComparison(
            @PathVariable UUID mozoId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        
        var data = service.getComparison(mozoId, fecha);
        return ResponseEntity.ok(ApiResponse.success(data));
    }
}
```

---

## ✅ CHECKLIST DE IMPLEMENTACIÓN

- [ ] Endpoint GET `/api/waiter-kardex` (listado)
- [ ] Endpoint GET `/api/waiter-kardex/{mozoId}` (individual)
- [ ] Endpoint GET `/api/waiter-kardex/{mozoId}/comparison` (comparativa)
- [ ] Query optimizado con índices
- [ ] Validación de permisos por sede
- [ ] Caché implementada (opcional)
- [ ] Tests unitarios
- [ ] Tests de integración
- [ ] Documentación Swagger/OpenAPI
- [ ] Actualizar hook `useWaiterKardex.ts` (cambiar enableMock a false)

---

## 📞 NOTAS

- El frontend calcula el **ranking** ordenando por `totalVentas` descendente
- Las **tendencias** (up/down) se calculan comparando con el día anterior
- El **heatmap de actividad** se genera del array `ventasPorHora`
- La **impresión** es 100% frontend (react-to-print)

**¿Dudas?** Revisar tipos en `types/waiter.types.ts` y mocks en `data/mockData.ts`
