# 📊 Modelo de Datos - QuantifyGourmet v2.1
## Simplificado para Restaurante Multi-Sede (Pollería + Restaurante)

---

## 🎯 ALCANCE DEFINIDO

✅ **Sí incluimos:**
- Gestión de sedes separadas (Pollería y Restaurante conectados por patio)
- Mozos que atienden en ambas sedes
- Histórico de precios en pedidos
- Menú del día + Plantillas de menú reutilizables
- Control de caja completo (apertura, cierre, arqueo)
- Reportes de ventas (por día, mes, año, mozo, sede)
- Platos más pedidos, días de mayor venta
- Integración con PedidosYa/Rappi

❌ **No incluimos:**
- Inventario de insumos/ingredientes
- Costos de producción
- Recetas
- Reportes de rentabilidad/márgenes

---

## 📋 TABLAS DEL SISTEMA

### A. INFRAESTRUCTURA (3 tablas)

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│     SEDES       │     │    USUARIOS     │     │     MESAS       │
├─────────────────┤     ├─────────────────┤     ├─────────────────┤
│ id (UUID v7) PK │     │ id (UUID v7) PK │     │ id (UUID v7) PK │
│ nombre          │◄────┤ sede_id (FK)    │     │ sede_id (FK)    │──┐
│ tipo            │     │ dni             │     │ numero          │  │
│ direccion       │     │ username        │     │ capacidad       │  │
│ config_impresoras│    │ password_hash   │     │ ubicacion       │  │
│                 │     │ rol             │     │ estado          │  │
│                 │     │ nombre_completo │     │ pedido_actual_id│──┘
│                 │     │ activo          │     │                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

**Rol de usuarios:**
- `ADMIN_SISTEMA` - Configura todo
- `ADMIN_SEDE` - Admin de su sede
- `CAJA` - Maneja pagos
- `MOZO` - Toma pedidos (puede trabajar en ambas sedes-tambien puede manejar pagos en cierto dias)
- `COCINERO` - Prepara pedidos
- `DELIVERY_COORD` - Coordina delivery

---

### B. CATÁLOGO Y PRECIOS (2 tablas)

```
┌─────────────────────┐     ┌─────────────────────────────┐
│     PRODUCTOS       │     │ HISTORICO_PRECIOS_PRODUCTOS │
├─────────────────────┤     ├─────────────────────────────┤
│ id (UUID v7) PK     │◄────┤ id (UUID v7) PK             │
│ nombre              │     │ producto_id (FK)            │
│ descripcion         │     │ precio                      │
│ codigo              │     │ fecha_inicio                │
│ sede_cocina_id (FK) │────►┤ fecha_fin                   │
│ categoria           │     │ motivo_cambio               │
│ tipo                │     │ usuario_id (FK)             │
│ precio_venta        │     │                             │
│ imagen_url          │     │                             │
│ activo              │     │                             │
└─────────────────────┘     └─────────────────────────────┘
```

**Categorías:**
- `ENTRADAS`
- `BEBIDAS`
- `POSTRES`
- `COMBOS`

**Tipo de producto:**
- `ELABORADO` - Platos de cocina
- `BEBIDA` - Bebidas
- `COMBO` - Promociones (ej: "1 pollo + gaseosa")

---

### C. MENÚS (4 tablas)

```
┌─────────────────────┐     ┌─────────────────────┐
│  MENU_PLANTILLAS    │     │      MENUS          │
├─────────────────────┤     ├─────────────────────┤
│ id (UUID v7) PK     │◄────┤ id (UUID v7) PK     │
│ nombre              │     │ sede_id (FK)        │──┐
│ descripcion         │     │ plantilla_id (FK)   │  │
│ creado_por (FK)     │     │ nombre              │  │
│                     │     │ fecha_inicio        │  │
│                     │     │ fecha_fin           │  │
│                     │     │ hora_inicio         │  │
│                     │     │ hora_fin            │  │
│                     │     │ tipo                │  │
│                     │     │ estado              │  │
│                     │     │ es_default          │  │
└─────────────────────┘     └─────────────────────┘  │
                                                     │
┌─────────────────────┐     ┌─────────────────────┐  │
│MENU_PLANTILLA_ITEMS │     │    MENU_ITEMS       │  │
├─────────────────────┤     ├─────────────────────┤  │
│ id (UUID v7) PK     │     │ id (UUID v7) PK     │  │
│ plantilla_id (FK)   │────►│ menu_id (FK)        │  │
│ producto_id (FK)    │─────┤ producto_id (FK)    │◄─┘
│ seccion             │     │ precio_especial     │
│ orden_visual        │     │ disponible          │
│                     │     │ orden_visual        │
│                     │     │ seccion             │
└─────────────────────┘     └─────────────────────┘
```

**Flujo de menús:**
1. Creas una **plantilla** "Menú Ejecutivo Semanal" con secciones y productos
2. Cada semana clonas la plantilla a un **menú** específico con fechas
3. El menú se activa automáticamente en esas fechas/horas
4. Los **menu_items** pueden tener precio especial (ej: menú del día más barato)

---

### D. OPERACIÓN - PEDIDOS (2 tablas)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              PEDIDOS                                        │
├─────────────────────────────────────────────────────────────────────────────┤
│ id (UUID v7) PK                                                             │
│ codigo (ej: "P-001", "D-A3F2")                                              │
│ tipo: ENUM('MESA', 'LLEVAR', 'DELIVERY')                                    │
│ sede_origen_id (FK) ───► ¿Dónde se tomó el pedido?                         │
│ sede_cocina_id (FK) ───► ¿Dónde se cocina? (puede ser diferente)           │
│ estado: ENUM('PENDIENTE', 'ENTREGADO', 'PAGADO')                           │
│ mesa_id (FK, nullable) ───► NULL para delivery/llevar                      │
│ mozo_id (FK) ───► Quién atiende (puede ser de otra sede)                   │
│ total                                                                      │
│ notas                                                                       │
│ hora_creacion, hora_envio_cocina, hora_entrega, hora_pago                  │
│ anulado_por, anulado_en, motivo_anulacion                                  │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ 1:N
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          PEDIDO_DETALLES                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│ id (UUID v7) PK                                                             │
│ pedido_id (FK)                                                              │
│ producto_id (FK)                                                            │
│ producto_nombre ───► SNAPSHOT (por si cambia el nombre después)            │
│ producto_precio ───► SNAPSHOT (precio histórico)                           │
│ cantidad                                                                    │
│ subtotal                                                                    │
│ notas ("Sin mayonesa", "Bien cocido")                                      │
│ estado_cocina: ENUM('PENDIENTE', 'ENVIADO', 'MARCHANDO', 'LISTO')          │
│ sede_cocina_id (FK) ───► ¿Dónde se cocina ESTE item?                       │
│ hora_envio_cocina, hora_listo, hora_entrega                                │
│ impreso_cocina, hora_impresion                                             │
│ anulado, anulado_por, anulado_en, motivo_anulacion                         │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Ejemplo del flujo Pollería/Restaurante:**

```
MESA R-05 (en Restaurante)
├── Mozo Juan (pertenece a Pollería pero atiende en Restaurante)
├── Pedido #P-042
│   ├── Item: "1/2 Pollo a la Brasa" 
│   │   ├── sede_cocina_id = POLLERÍA  ◄── Se cocina allá
│   │   └── estado_cocina = PENDIENTE
│   │
│   ├── Item: "Pasta Alfredo"
│   │   ├── sede_cocina_id = RESTAURANTE  ◄── Se cocina acá
│   │   └── estado_cocina = PENDIENTE
│   │
│   └── Item: "Gaseosa 1L"
│       ├── sede_cocina_id = RESTAURANTE  ◄── Bar del restaurante
│       └── estado_cocina = PENDIENTE
│
└── Estado: EN_COCINA (hay items pendientes en ambas cocinas)
```

---

### E. CAJA Y PAGOS (3 tablas)

```
┌─────────────────────┐     ┌─────────────────────┐     ┌─────────────────────┐
│   CAJA_SESIONES     │     │       PAGOS         │     │  MOVIMIENTOS_CAJA   │
├─────────────────────┤     ├─────────────────────┤     ├─────────────────────┤
│ id (UUID v7) PK     │◄────┤ id (UUID v7) PK     │     │ id (UUID v7) PK     │
│ sede_id (FK)        │     │ pedido_id (FK)      │     │ caja_sesion_id (FK) │
│ usuario_id (FK)     │◄────┤ caja_sesion_id (FK) │     │ tipo (ENTRADA/SALIDA)│
│ monto_apertura      │     │ monto               │     │ concepto            │
│ monto_cierre        │     │ propina             │     │ monto               │
│ monto_sistema       │     │ metodo_pago         │     │ categoria           │
│ diferencia          │     │   (EFECTIVO,        │     │ realizado_por (FK)  │
│ fecha_apertura      │     │    TARJETA_CREDITO, │     │ autorizado_por (FK) │
│ fecha_cierre        │     │    TARJETA_DEBITO,  │     │ notas               │
│ estado              │     │    YAPE, PLIN)      │     │                     │
│ arqueo_efectivo     │     │ referencia          │     │                     │
│   (JSON billetes)   │     │ estado              │     │                     │
│ arqueo_notas        │     │ monto_recibido      │     │                     │
│                     │     │ vuelto              │     │                     │
│                     │     │ registrado_por (FK) │     │                     │
└─────────────────────┘     └─────────────────────┘     └─────────────────────┘
```

**Métodos de pago:**
- `EFECTIVO` - Con control de vuelto
- `TARJETA_CREDITO`
- `TARJETA_DEBITO`
- `YAPE`
- `PLIN`
- `TRANSFERENCIA`
- `PAGO_CONTRA_ENTREGA` (para delivery)

---

### F. AUDITORÍA Y LOGS (2 tablas)

```
┌─────────────────────┐     ┌─────────────────────┐
│  AUDITORIA_CAMBIOS  │     │ IMPRESIONES_COCINA  │
├─────────────────────┤     ├─────────────────────┤
│ id (UUID v7) PK     │     │ id (UUID v7) PK     │
│ tabla               │     │ pedido_detalle_id   │
│ registro_id         │     │ sede_id (FK)        │
│ accion              │     │ tipo                │
│ datos_anteriores    │     │ estado              │
│ datos_nuevos        │     │ error_mensaje       │
│ usuario_id (FK)     │     │ contenido           │
│ ip_address          │     │ intentos            │
│ created_at          │     │ hora_solicitud      │
│                     │     │ hora_impresion      │
└─────────────────────┘     └─────────────────────┘
```

---

## 🔄 FLUJOS DE NEGOCIO

### FLUJO 1: Mozo de Pollería atiende mesa en Restaurante

```
┌────────────────────────────────────────────────────────────────────────────┐
│  PASO 1: Apertura de Mesa                                                  │
├────────────────────────────────────────────────────────────────────────────┤
│  • Mozo Juan (sede=Pollería) selecciona "Atender en otra sede"             │
│  • Selecciona mesa R-05 del Restaurante                                    │
│  • Sistema crea PEDIDO:                                                    │
│    - sede_origen_id = RESTAURANTE  (donde está la mesa)                    │
│    - mozo_id = Juan (pertenece a Pollería)                                 │
│    - estado = PENDIENTE                                                    │
└────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────────┐
│  PASO 2: Toma de Orden                                                     │
├────────────────────────────────────────────────────────────────────────────┤
│  • Juan agrega items:                                                      │
│    1. "1/2 Pollo" → sede_cocina_id = POLLERÍA                              │
│    2. "Pasta"     → sede_cocina_id = RESTAURANTE                           │
│    3. "Gaseosa"   → sede_cocina_id = RESTAURANTE                           │
│                                                                            │
│  • Cada item tiene su propio sede_cocina_id según el producto              │
└────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────────┐
│  PASO 3: Envío a Cocina                                                    │
├────────────────────────────────────────────────────────────────────────────┤
│  • Juan presiona "Enviar a cocina"                                         │
│  • Sistema separa items por sede_cocina:                                   │
│                                                                            │
│    TICKET POLLERÍA (imprime en 192.168.1.10):                              │
│    ─────────────────────────────────────────                               │
│    MESA R-05 (Restaurante)                                                 │
│    Mozo: Juan                                                              │
│    ─────────────────────────────────────────                               │
│    1x 1/2 Pollo a la Brasa                                                 │
│                                                                            │
│    TICKET RESTAURANTE (imprime en 192.168.1.20):                           │
│    ─────────────────────────────────────────                               │
│    MESA R-05                                                               │
│    Mozo: Juan                                                              │
│    ─────────────────────────────────────────                               │
│    1x Pasta Alfredo                                                        │
│    1x Gaseosa 1L                                                           │
└────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────────┐
│  PASO 4: Preparación                                                       │
├────────────────────────────────────────────────────────────────────────────┤
│  • Cocina Pollería prepara el pollo                                        │
│  • Cocina Restaurante prepara pasta y sirve gaseosa                        │
│  • Ambos marcan "LISTO" en sus respectivas pantallas                       │
└────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────────┐
│  PASO 5: Entrega                                                           │
├────────────────────────────────────────────────────────────────────────────┤
│  • Juan ve en su app: "¡1/2 Pollo listo en Pollería!"                      │
│  • Camina por el patio, recoge el pollo                                    │
│  • Lleva todo a la mesa R-05                                               │
│  • Marca items como ENTREGADO                                              │
└────────────────────────────────────────────────────────────────────────────┘
```

---

### FLUJO 2: Menú del Día con Plantilla

```
┌────────────────────────────────────────────────────────────────────────────┐
│  CONFIGURACIÓN INICIAL (una sola vez)                                      │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  1. ADMIN crea MENU_PLANTILLA "Ejecutivo Semanal":                         │
│     ├── Sección "Entradas": Sopa del día, Ensalada                         │
│     ├── Sección "Fondos": 1/2 Pollo, Lomo saltado, Pasta                   │
│     ├── Sección "Bebidas": Limonada, Chicha                                │
│     └── Sección "Postres": Gelatina, Mazamorra                             │
│                                                                            │
│  2. ADMIN marca "Guardar como plantilla"                                   │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────────┐
│  USO SEMANAL                                                               │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  Lunes por la mañana:                                                      │
│  • Supervisor clona plantilla "Ejecutivo Semanal"                          │
│  • Crea MENU para semana del 3-9 de Febrero                                │
│  • Ajusta precios especiales:                                              │
│    - 1/2 Pollo: S/ 45.00 (normal S/ 48.00)                                 │
│    - Incluye bebida gratis                                                 │
│  • Activa el menú                                                          │
│                                                                            │
│  Resultado:                                                                │
│  • Clientes ven el "Menú Ejecutivo" en pantallas/cartas                    │
│  • Precios promocionales aplican automáticamente                           │
│  • Al finalizar la semana, el menú se desactiva automáticamente            │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

---

### FLUJO 3: Cambio de Precio con Histórico

```
┌────────────────────────────────────────────────────────────────────────────┐
│  ESCENARIO: Subir precio del "1/2 Pollo" de S/ 45 a S/ 48                  │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  ANTES (viernes):                                                          │
│  ├── PRODUCTOS.precio_venta = 45.00                                        │
│  └── Pedidos del viernes guardan producto_precio = 45.00                   │
│                                                                            │
│  CAMBIO (sábado AM):                                                       │
│  1. Admin edita producto, cambia precio a 48.00                            │
│  2. Sistema automáticamente:                                               │
│     ├── Inserta en HISTORICO_PRECIOS:                                      │
│     │   - precio: 45.00                                                    │
│     │   - fecha_inicio: 2026-01-01                                         │
│     │   - fecha_fin: 2026-02-01  ◄── Cierra el precio anterior             │
│     │   - motivo: "Aumento costo pollo vivo"                               │
│     │                                                                      │
│     └── Inserta nuevo registro:                                            │
│         - precio: 48.00                                                    │
│         - fecha_inicio: 2026-02-01                                         │
│         - fecha_fin: NULL  ◄── Precio vigente                              │
│                                                                            │
│  DESPUÉS (sábado PM):                                                      │
│  ├── PRODUCTOS.precio_venta = 48.00                                        │
│  ├── Nuevos pedidos guardan producto_precio = 48.00                        │
│  └── Pedidos del viernes mantienen producto_precio = 45.00  ◄── HISTÓRICO  │
│                                                                            │
│  RESULTADO:                                                                │
│  ├── Reporte de ventas del viernes: S/ 45 x cantidad vendida               │
│  ├── Reporte de ventas del sábado: S/ 48 x cantidad vendida                │
│  └── No hay discrepancias en los totales                                   │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 📊 REPORTES REQUERIDOS

### 1. Ventas por Período
```sql
-- Ventas diarias por sede
SELECT 
    DATE(p.hora_creacion) as fecha,
    s.nombre as sede,
    COUNT(*) as total_pedidos,
    SUM(p.total) as total_ventas,
    AVG(p.total) as ticket_promedio
FROM pedidos p
JOIN sedes s ON s.id = p.sede_origen_id
WHERE p.estado = 'PAGADO'
  AND p.hora_creacion BETWEEN :fecha_inicio AND :fecha_fin
GROUP BY DATE(p.hora_creacion), s.id, s.nombre
ORDER BY fecha DESC, sede;
```

### 2. Ventas por Mozo
```sql
-- Ranking de mozos
SELECT 
    u.nombre_completo as mozo,
    s.nombre as sede_principal,
    COUNT(*) as pedidos_atendidos,
    SUM(p.total) as total_vendido,
    AVG(p.total) as ticket_promedio
FROM pedidos p
JOIN usuarios u ON u.id = p.mozo_id
JOIN sedes s ON s.id = u.sede_id
WHERE p.estado = 'PAGADO'
  AND p.hora_creacion BETWEEN :inicio AND :fin
GROUP BY u.id, u.nombre_completo, s.nombre
ORDER BY total_vendido DESC;
```

### 3. Platos Más Vendidos
```sql
-- Top productos
SELECT 
    pd.producto_nombre,
    SUM(pd.cantidad) as cantidad_vendida,
    SUM(pd.subtotal) as total_ingresos,
    COUNT(DISTINCT pd.pedido_id) as veces_pedido
FROM pedido_detalles pd
JOIN pedidos p ON p.id = pd.pedido_id
WHERE p.estado = 'PAGADO'
  AND pd.anulado = FALSE
  AND p.hora_creacion BETWEEN :inicio AND :fin
GROUP BY pd.producto_id, pd.producto_nombre
ORDER BY cantidad_vendida DESC
LIMIT 20;
```

### 4. Días de Mayor Venta
```sql
-- Análisis por día de semana
SELECT 
    EXTRACT(DOW FROM p.hora_creacion) as dia_semana,
    CASE EXTRACT(DOW FROM p.hora_creacion)
        WHEN 0 THEN 'Domingo'
        WHEN 1 THEN 'Lunes'
        WHEN 2 THEN 'Martes'
        WHEN 3 THEN 'Miércoles'
        WHEN 4 THEN 'Jueves'
        WHEN 5 THEN 'Viernes'
        WHEN 6 THEN 'Sábado'
    END as nombre_dia,
    COUNT(*) as total_pedidos,
    SUM(p.total) as total_ventas,
    AVG(p.total) as ticket_promedio
FROM pedidos p
WHERE p.estado = 'PAGADO'
  AND p.hora_creacion BETWEEN :inicio AND :fin
GROUP BY dia_semana
ORDER BY total_ventas DESC;
```

### 5. Kardex de Ventas (movimiento detallado)
```sql
-- Todos los pedidos con detalle
SELECT 
    p.codigo,
    p.hora_creacion,
    s.nombre as sede,
    u.nombre_completo as mozo,
    p.tipo as tipo_pedido,
    p.estado,
    p.subtotal,
    p.descuento,
    p.total,
    STRING_AGG(
        pd.cantidad || 'x ' || pd.producto_nombre,
        ', '
        ORDER BY pd.producto_nombre
    ) as detalle_items
FROM pedidos p
JOIN sedes s ON s.id = p.sede_origen_id
JOIN usuarios u ON u.id = p.mozo_id
JOIN pedido_detalles pd ON pd.pedido_id = p.id
WHERE p.hora_creacion BETWEEN :inicio AND :fin
  AND pd.anulado = FALSE
GROUP BY p.id, s.nombre, u.nombre_completo
ORDER BY p.hora_creacion DESC;
```

---

## ✅ CHECKLIST DE IMPLEMENTACIÓN

### Fase 1: Infraestructura (Semana 1)
- [ ] Crear entidades: Sede, Usuario, Mesa
- [ ] Configurar autenticación JWT con roles
- [ ] CRUD de usuarios
- [ ] Configuración de impresoras por sede

### Fase 2: Catálogo (Semana 1-2)
- [ ] CRUD de productos
- [ ] Histórico de precios automático
- [ ] Categorías y tipos de producto

### Fase 3: Menús (Semana 2)
- [ ] CRUD de plantillas de menú
- [ ] CRUD de menús con fechas
- [ ] Drag & drop para ordenar items
- [ ] Activación automática por fecha/hora

### Fase 4: Pedidos (Semana 3)
- [ ] Crear pedido con selección de mesa
- [ ] Agregar items con notas
- [ ] Lógica de sede_cocina_id
- [ ] Estados de pedido y detalle
- [ ] Impresión de tickets
- [ ] WebSockets para notificaciones en tiempo real

### Fase 5: Caja (Semana 4)
- [ ] Apertura/cierre de caja
- [ ] Registro de pagos (todos los métodos)
- [ ] Control de vuelto
- [ ] Arqueo con conteo de billetes
- [ ] Movimientos de caja (entradas/salidas)

### Fase 6: Reportes (Semana 5)
- [ ] Ventas por día/mes/año
- [ ] Ventas por sede
- [ ] Ventas por mozo
- [ ] Platos más vendidos
- [ ] Días de mayor venta
- [ ] Exportar a Excel/PDF

### Fase 7: Integraciones (Semana 6)
- [ ] Webhook PedidosYa
- [ ] Webhook Rappi
- [ ] Auto-aceptar pedidos delivery

---

## 📈 TOTAL: 14 TABLAS

1. `sedes`
2. `usuarios`
3. `mesas`
4. `productos`
5. `historico_precios_productos`
6. `menu_plantillas`
7. `menu_plantilla_items`
8. `menus`
9. `menu_items`
10. `pedidos`
11. `pedido_detalles`
12. `caja_sesiones`
13. `pagos`
14. `movimientos_caja`

**Plus:**
- `auditoria_cambios` (opcional pero recomendado)
- `impresiones_cocina` (para tracking)

---
