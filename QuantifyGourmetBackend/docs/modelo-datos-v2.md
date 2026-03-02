# 📊 Modelo de Datos - QuantifyGourmet
## Sistema de Gestión de Restaurantes Multi-Sede

---

## 🆔 Convención de IDs

**Usamos UUID v7** - Genera IDs ordenables temporalmente (mejor que v4 para índices):
- Orden cronológico implícito
- Mejor performance en índices B-tree
- No necesitamos `created_at` para ordenar por tiempo

```kotlin
// Implementación con Java 21+
UUID uuid = UuidCreator.getTimeOrderedEpoch(); // de uuid-creator library
```

---

## 🏢 A. GESTIÓN DE INFRAESTRUCTURA

### 1. sedes
Unidades físicas del negocio (Pollería, Restaurante, etc.)

```sql
CREATE TABLE sedes (
    id UUID PRIMARY KEY,              -- UUID v7
    nombre VARCHAR(50) NOT NULL,
    tipo ENUM('POLLERIA', 'RESTAURANTE', 'BAR', 'DELIVERY_HUB') NOT NULL,
    direccion VARCHAR(255),
    telefono VARCHAR(20),
    -- Configuración de impresoras por área (cocina, bar, caja)
    config_impresoras JSONB NOT NULL DEFAULT '{
        "cocina": {"ip": null, "puerto": 9100, "activa": false},
        "bar": {"ip": null, "puerto": 9100, "activa": false},
        "caja": {"ip": null, "puerto": 9100, "activa": false}
    }',
    -- Horarios de atención
    horario_atencion JSONB DEFAULT '{
        "lunes": {"apertura": "08:00", "cierre": "22:00"},
        ...
    }',
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Ejemplo de datos:**
| id | nombre | tipo | config_impresoras |
|----|--------|------|-------------------|
| uuid7-1 | "Pollería Principal" | POLLERIA | `{"cocina": {"ip": "192.168.1.10", "activa": true}}` |
| uuid7-2 | "Restaurante Sala" | RESTAURANTE | `{"cocina": {"ip": "192.168.1.11"}, "bar": {"ip": "192.168.1.12"}}` |

---

### 2. usuarios
Personal del sistema

```sql
CREATE TABLE usuarios (
    id UUID PRIMARY KEY,              -- UUID v7
    dni VARCHAR(8) NOT NULL UNIQUE,            -- Opcional pero útil
    password_hash VARCHAR(255) NOT NULL,
    nombre_completo VARCHAR(100) NOT NULL,
    
    -- Rol jerárquico
    rol ENUM(
        'ADMIN_SISTEMA',      -- Acceso total, configura sedes
        'ADMIN_SEDE',         -- Admin de su sede asignada
        'SUPERVISOR',         -- Supervisa cajas y pedidos
        'CAJA',               -- Maneja pagos y caja
        'MOZO',               -- Toma pedidos en mesas
        'COCINERO',           -- Prepara pedidos
        'DELIVERY_COORD'      -- Coordina delivery
    ) NOT NULL,
    
    sede_id UUID REFERENCES sedes(id), -- Sede principal (null si es admin sistema)
    
    -- Permisos adicionales (JSON para flexibilidad)
    permisos_extra JSONB DEFAULT '[]', -- ["VER_REPORTES", "ANULAR_PEDIDOS"]
    
    -- Control de sesión
    ultimo_acceso TIMESTAMP,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

### 3. mesas
Mesas físicas de cada sede

```sql
CREATE TABLE mesas (
    id UUID PRIMARY KEY,              -- UUID v7
    sede_id UUID NOT NULL REFERENCES sedes(id),
    numero VARCHAR(10) NOT NULL,      -- "M1", "P-04", "VIP-1"
    
    -- Capacidad y ubicación
    capacidad INT DEFAULT 4,
    ubicacion VARCHAR(50),            -- "Terraza", "Salón principal", "Barra"
    
    -- Estados posibles
    estado ENUM(
        'LIBRE',        -- Disponible para usar
        'OCUPADA',      -- Tiene pedido activo
        'SUCIA',        -- Esperando limpieza
        'RESERVADA',    -- Reservada para más tarde
        'INACTIVA'      -- Fuera de servicio
    ) DEFAULT 'LIBRE',
    
    -- Pedido actual (null si LIBRE)
    pedido_actual_id UUID,            -- Referencia al pedido activo
    
    -- QR para auto-atención (opcional futuro)
    qr_code VARCHAR(255),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(sede_id, numero)
);
```

---

## 📦 B. GESTIÓN DE CATÁLOGO Y COSTOS

### 4. unidades_medida
Unidades para recetas e inventario

```sql
CREATE TABLE unidades_medida (
    id UUID PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL,      -- "Kilogramo", "Litro", "Unidad"
    abreviatura VARCHAR(10) NOT NULL, -- "kg", "L", "und"
    tipo ENUM('PESO', 'VOLUMEN', 'UNIDAD', 'LONGITUD') NOT NULL,
    factor_conversion DECIMAL(10,6) DEFAULT 1.0, -- Respecto a unidad base
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Datos iniciales:
-- ('uuid', 'Kilogramo', 'kg', 'PESO', 1.0)
-- ('uuid', 'Gramo', 'g', 'PESO', 0.001)
-- ('uuid', 'Litro', 'L', 'VOLUMEN', 1.0)
-- ('uuid', 'Unidad', 'und', 'UNIDAD', 1.0)
```

---

### 5. ingredientes
Materia prima del inventario

```sql
CREATE TABLE ingredientes (
    id UUID PRIMARY KEY,              -- UUID v7
    sede_id UUID NOT NULL REFERENCES sedes(id), -- ¿A qué sede pertenece el stock?
    
    nombre VARCHAR(100) NOT NULL,
    codigo_sku VARCHAR(50),           -- Código interno
    
    -- Unidad base para el inventario
    unidad_base_id UUID NOT NULL REFERENCES unidades_medida(id),
    
    -- Stock actual
    stock_actual DECIMAL(10,3) DEFAULT 0,
    stock_minimo DECIMAL(10,3) DEFAULT 0,  -- Alerta cuando baja de aquí
    stock_maximo DECIMAL(10,3),              -- Capacidad máxima de almacén
    
    -- Costo (último precio de compra)
    costo_unitario DECIMAL(10,2),
    
    -- Proveedor principal
    proveedor_principal_id UUID,
    
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

### 6. productos
Lo que se vende al cliente (plato, bebida, combo)

```sql
CREATE TABLE productos (
    id UUID PRIMARY KEY,              -- UUID v7
    
    -- Identificación
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    codigo VARCHAR(20) UNIQUE,        -- Código corto para botones (ej: "P001")
    
    -- 🎯 CLAVE: ¿Dónde se cocina este producto?
    -- Si es NULL, se cocina en la sede donde se pide
    sede_cocina_id UUID REFERENCES sedes(id),
    
    -- Categoría para menú
    categoria ENUM(
        'ENTRADAS',
        'FONDOS_POLLO',      -- Se cocina en pollería
        'FONDOS_CARNE',      -- Se cocina en restaurante
        'FONDOS_PASTA',
        'BEBIDAS',
        'POSTRES',
        'COMBOS'
    ) NOT NULL,
    
    -- Tipo de producto
    tipo ENUM('ELABORADO', 'BEBIDA', 'COMBO', 'INSUMO') DEFAULT 'ELABORADO',
    
    -- Precio actual (solo referencia, el precio real está en histórico)
    precio_venta DECIMAL(10,2) NOT NULL,
    
    -- Costo teórico (calculado de receta)
    costo_teorico DECIMAL(10,2),
    
    -- Margen esperado
    margen_esperado DECIMAL(5,2) GENERATED ALWAYS AS (
        CASE 
            WHEN precio_venta > 0 THEN ((precio_venta - COALESCE(costo_teorico, 0)) / precio_venta * 100)
            ELSE 0 
        END
    ) STORED,
    
    -- Tiempo estimado de preparación (minutos)
    tiempo_preparacion INT DEFAULT 15,
    
    -- Imagen para el menú digital
    imagen_url VARCHAR(500),
    
    -- Para combos: productos incluidos
    es_combo BOOLEAN DEFAULT FALSE,
    
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

### 7. recetas
Ingredientes de cada producto elaborado

```sql
CREATE TABLE recetas (
    id UUID PRIMARY KEY,              -- UUID v7
    producto_id UUID NOT NULL REFERENCES productos(id),
    
    -- Ingrediente necesario
    ingrediente_id UUID NOT NULL REFERENCES ingredientes(id),
    
    -- Cantidad necesaria POR UNIDAD de producto
    cantidad DECIMAL(10,4) NOT NULL,
    unidad_id UUID NOT NULL REFERENCES unidades_medida(id),
    
    -- Costo al momento de crear la receta (histórico)
    costo_ingrediente_historico DECIMAL(10,4),
    
    -- ¿Es opcional? (ej: aderezos)
    es_opcional BOOLEAN DEFAULT FALSE,
    
    notas TEXT,                       -- "Para 1 pollo entero", "Al gusto"
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(producto_id, ingrediente_id)
);
```

**Ejemplo - Receta de "1/2 Pollo a la Brasa":**
| producto_id | ingrediente_id | cantidad | unidad | notas |
|-------------|----------------|----------|--------|-------|
| prod-1/2-pollo | pollo-crudo | 0.5 | kg | "1/2 pollo crudo" |
| prod-1/2-pollo | papas | 0.4 | kg | "Papas fritas" |
| prod-1/2-pollo | ensalada | 1 | porcion | "Ensalada familiar" |

---

### 8. producto_combo_items
Productos que componen un combo

```sql
CREATE TABLE producto_combo_items (
    id UUID PRIMARY KEY,
    combo_id UUID NOT NULL REFERENCES productos(id),
    producto_incluido_id UUID NOT NULL REFERENCES productos(id),
    cantidad INT DEFAULT 1,
    
    -- Precio del item dentro del combo (puede tener descuento)
    precio_en_combo DECIMAL(10,2),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(combo_id, producto_incluido_id)
);
```

---

### 9. historico_precios_productos
**IMPORTANTE**: Guarda histórico de precios para que pedidos antiguos mantengan su precio

```sql
CREATE TABLE historico_precios_productos (
    id UUID PRIMARY KEY,              -- UUID v7
    producto_id UUID NOT NULL REFERENCES productos(id),
    
    precio DECIMAL(10,2) NOT NULL,
    costo DECIMAL(10,2),              -- Costo estimado al momento
    
    -- Vigencia del precio
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE,                   -- NULL = precio actual
    
    -- Quién y por qué cambió
    motivo_cambio VARCHAR(255),
    usuario_id UUID REFERENCES usuarios(id),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 📅 C. MENÚS Y CARTA

### 10. menus
Menú del día o de la semana

```sql
CREATE TABLE menus (
    id UUID PRIMARY KEY,              -- UUID v7
    sede_id UUID NOT NULL REFERENCES sedes(id),
    
    nombre VARCHAR(100),              -- "Menú Ejecutivo Lunes", "Carta Especial"
    
    -- Vigencia
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE,
    
    -- Horario de aplicación (ej: solo almuerzo)
    hora_inicio TIME DEFAULT '00:00',
    hora_fin TIME DEFAULT '23:59',
    
    -- Tipo de menú
    tipo ENUM('DIARIO', 'SEMANAL', 'ESPECIAL', 'PERMANENTE') DEFAULT 'DIARIO',
    
    -- Estado
    estado ENUM('BORRADOR', 'ACTIVO', 'FINALIZADO') DEFAULT 'BORRADOR',
    
    -- ¿Es el menú por defecto para esta sede?
    es_default BOOLEAN DEFAULT FALSE,
    
    creado_por UUID NOT NULL REFERENCES usuarios(id),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

### 11. menu_items
Productos disponibles en un menú específico

```sql
CREATE TABLE menu_items (
    id UUID PRIMARY KEY,              -- UUID v7
    menu_id UUID NOT NULL REFERENCES menus(id),
    producto_id UUID NOT NULL REFERENCES productos(id),
    
    -- Precio especial para este menú (NULL = usar precio base)
    precio_especial DECIMAL(10,2),
    
    -- ¿Disponible actualmente? (para agotados del día)
    disponible BOOLEAN DEFAULT TRUE,
    
    -- Orden para mostrar en UI (drag & drop)
    orden_visual INT DEFAULT 0,
    
    -- Sección del menú (para organizar)
    seccion VARCHAR(50),              -- "Entradas", "Platos Principales"
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(menu_id, producto_id)
);
```

---

## 🍽️ D. OPERACIÓN - PEDIDOS

### 12. pedidos
Cabecera de la orden

```sql
CREATE TABLE pedidos (
    id UUID PRIMARY KEY,              -- UUID v7
    
    -- Código corto para referencia (ej: "P-001", "D-A3F2")
    codigo VARCHAR(20) NOT NULL,
    
    -- Tipo de pedido
    tipo ENUM(
        'MESA',         -- Pedido en mesa
        'LLEVAR',       -- Para llevar
        'DELIVERY',     -- Delivery con dirección
        'PEDIDOS_YA',   -- Integración PedidosYa
        'RAPPI'         -- Integración Rappi
    ) NOT NULL,
    
    -- Sede donde se originó el pedido
    sede_origen_id UUID NOT NULL REFERENCES sedes(id),
    
    -- 🎯 CLAVE: Sede donde se cocina (puede ser diferente)
    sede_cocina_id UUID REFERENCES sedes(id),
    
    -- Estado del pedido general
    estado ENUM(
        'PENDIENTE',        -- Recién creado, no enviado a cocina
        'EN_COCINA',        -- En preparación
        'LISTO',            -- Listo para entregar/servir
        'ENTREGADO',        -- Entregado al cliente
        'PAGADO',           -- Pagado y cerrado
        'ANULADO'           -- Cancelado
    ) DEFAULT 'PENDIENTE',
    
    -- Mesa (NULL para delivery/llevar)
    mesa_id UUID REFERENCES mesas(id),
    
    -- Mozo que atiende
    mozo_id UUID REFERENCES usuarios(id),
    
    -- Cliente (para llevar/delivery)
    cliente_nombre VARCHAR(100),
    cliente_telefono VARCHAR(20),
    cliente_direccion TEXT,
    cliente_referencias TEXT,
    
    -- Para delivery
    codigo_seguimiento VARCHAR(20),   -- Código que ve el cliente
    tiempo_estimado_entrega INT,      -- Minutos estimados
    
    -- Totales (calculados, pero guardados para histórico)
    subtotal DECIMAL(10,2) DEFAULT 0,
    descuento DECIMAL(10,2) DEFAULT 0,
    impuestos DECIMAL(10,2) DEFAULT 0,  -- IGV/IVA
    total DECIMAL(10,2) DEFAULT 0,
    
    -- Notas generales
    notas TEXT,
    
    -- Tiempos para métricas
    hora_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    hora_envio_cocina TIMESTAMP,
    hora_listo TIMESTAMP,
    hora_entrega TIMESTAMP,
    hora_cierre TIMESTAMP,
    
    -- Anulación (si aplica)
    anulado_por UUID REFERENCES usuarios(id),
    anulado_en TIMESTAMP,
    motivo_anulacion TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índice para búsqueda por código
CREATE INDEX idx_pedidos_codigo ON pedidos(codigo);
CREATE INDEX idx_pedidos_estado ON pedidos(estado);
CREATE INDEX idx_pedidos_mesa ON pedidos(mesa_id) WHERE mesa_id IS NOT NULL;
```

---

### 13. pedido_detalles
Items de cada pedido

```sql
CREATE TABLE pedido_detalles (
    id UUID PRIMARY KEY,              -- UUID v7
    pedido_id UUID NOT NULL REFERENCES pedidos(id),
    
    -- Producto pedido (congelado al momento del pedido)
    producto_id UUID NOT NULL REFERENCES productos(id),
    producto_nombre VARCHAR(100) NOT NULL,  -- Snapshot del nombre
    producto_precio DECIMAL(10,2) NOT NULL, -- Snapshot del precio
    
    -- Cantidad
    cantidad INT NOT NULL DEFAULT 1,
    
    -- Subtotal (cantidad * precio)
    subtotal DECIMAL(10,2) NOT NULL,
    
    -- Modificaciones
    notas TEXT,                       -- "Sin mayonesa", "Bien cocido"
    
    -- 🎯 Estado en cocina
    estado_cocina ENUM(
        'PENDIENTE',      -- No enviado aún
        'ENVIADO',        -- En cola de impresión
        'MARCHANDO',      -- Cocinero lo tomó
        'LISTO',          -- Listo para recoger
        'ENTREGADO',      -- Entregado al mozo/cliente
        'ANULADO'         -- Item cancelado
    ) DEFAULT 'PENDIENTE',
    
    -- Tiempos
    hora_envio_cocina TIMESTAMP,
    hora_listo TIMESTAMP,
    hora_entrega TIMESTAMP,
    
    -- 🎯 CLAVE: ¿En qué sede se cocina este item?
    sede_cocina_id UUID REFERENCES sedes(id),
    
    -- ¿Fue impreso en cocina?
    impreso_cocina BOOLEAN DEFAULT FALSE,
    hora_impresion TIMESTAMP,
    
    -- Anulación de item específico
    anulado BOOLEAN DEFAULT FALSE,
    anulado_por UUID REFERENCES usuarios(id),
    anulado_en TIMESTAMP,
    motivo_anulacion TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para queries de cocina
CREATE INDEX idx_detalle_pedido ON pedido_detalles(pedido_id);
CREATE INDEX idx_detalle_estado ON pedido_detalles(estado_cocina);
CREATE INDEX idx_detalle_sede_cocina ON pedido_detalles(sede_cocina_id);
```

---

## 💰 E. CAJA Y PAGOS

### 14. caja_sesiones
Turnos de caja

```sql
CREATE TABLE caja_sesiones (
    id UUID PRIMARY KEY,              -- UUID v7
    sede_id UUID NOT NULL REFERENCES sedes(id),
    
    -- Cajero
    usuario_id UUID NOT NULL REFERENCES usuarios(id),
    
    -- Montos
    monto_apertura DECIMAL(10,2) NOT NULL,
    monto_cierre DECIMAL(10,2),
    monto_sistema DECIMAL(10,2),      -- Lo que debería haber según sistema
    diferencia DECIMAL(10,2),         -- monto_cierre - monto_sistema
    
    -- Tiempos
    fecha_apertura TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_cierre TIMESTAMP,
    
    -- Estado
    estado ENUM('ABIERTA', 'CERRADA', 'ARQUEADA') DEFAULT 'ABIERTA',
    
    -- Arqueo
    arqueo_efectivo JSONB,            -- Detalle de billetes/monedas
    arqueo_notas TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

### 15. pagos
Transacciones de pago

```sql
CREATE TABLE pagos (
    id UUID PRIMARY KEY,              -- UUID v7
    
    -- Relación
    pedido_id UUID NOT NULL REFERENCES pedidos(id),
    caja_sesion_id UUID NOT NULL REFERENCES caja_sesiones(id),
    
    -- Monto
    monto DECIMAL(10,2) NOT NULL,
    propina DECIMAL(10,2) DEFAULT 0,
    
    -- Método de pago
    metodo_pago ENUM(
        'EFECTIVO',
        'TARJETA_CREDITO',
        'TARJETA_DEBITO',
        'YAPE',
        'PLIN',
        'TRANSFERENCIA',
        'PAGO_CONTRA_ENTREGA'
    ) NOT NULL,
    
    -- Referencia del pago (últimos 4 dígitos, código, etc.)
    referencia VARCHAR(50),
    
    -- Estado
    estado ENUM('PENDIENTE', 'COMPLETADO', 'RECHAZADO', 'DEVUELTO') DEFAULT 'COMPLETADO',
    
    -- Vuelto (si aplica)
    monto_recibido DECIMAL(10,2),     -- Cuánto dio el cliente
    vuelto DECIMAL(10,2),             -- Cuánto se devolvió
    
    -- Quién registró
    registrado_por UUID NOT NULL REFERENCES usuarios(id),
    
    fecha_pago TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

### 16. movimientos_caja
Entradas/salidas de caja (retiros, gastos, etc.)

```sql
CREATE TABLE movimientos_caja (
    id UUID PRIMARY KEY,              -- UUID v7
    caja_sesion_id UUID NOT NULL REFERENCES caja_sesiones(id),
    
    tipo ENUM('ENTRADA', 'SALIDA') NOT NULL,
    concepto VARCHAR(100) NOT NULL,   -- "Retiro proveedor", "Cambio monedas"
    monto DECIMAL(10,2) NOT NULL,
    
    -- Categorización
    categoria ENUM(
        'RETIRO_PROVEEDOR',
        'GASTO_OPERATIVO',
        'COMPRA_URGENTE',
        'DEPOSITO_BANCO',
        'AJUSTE',
        'OTRO'
    ) NOT NULL,
    
    -- Quién autorizó
    realizado_por UUID NOT NULL REFERENCES usuarios(id),
    autorizado_por UUID REFERENCES usuarios(id),
    
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 📊 F. AUDITORÍA Y LOGS

### 17. auditoria_cambios
Log de cambios importantes

```sql
CREATE TABLE auditoria_cambios (
    id UUID PRIMARY KEY,              -- UUID v7
    
    -- Qué cambió
    tabla VARCHAR(50) NOT NULL,       -- "pedidos", "productos"
    registro_id UUID NOT NULL,        -- ID del registro afectado
    accion ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
    
    -- Datos
    datos_anteriores JSONB,
    datos_nuevos JSONB,
    
    -- Quién y cuándo
    usuario_id UUID REFERENCES usuarios(id),
    ip_address INET,
    user_agent TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

### 18. impresiones_cocina
Tracking de impresiones

```sql
CREATE TABLE impresiones_cocina (
    id UUID PRIMARY KEY,              -- UUID v7
    
    pedido_detalle_id UUID NOT NULL REFERENCES pedido_detalles(id),
    sede_id UUID NOT NULL REFERENCES sedes(id),  -- Dónde se imprimió
    
    -- Tipo de impresión
    tipo ENUM('TICKET_ORDEN', 'TICKET_PRECUESTA', 'COMPROBANTE'),
    
    -- Estado
    estado ENUM('PENDIENTE', 'ENVIADO', 'IMPRESO', 'ERROR') DEFAULT 'PENDIENTE',
    
    -- Error si falló
    error_mensaje TEXT,
    
    -- Contenido (para reimprimir si es necesario)
    contenido TEXT,
    
    intentos INT DEFAULT 0,
    
    hora_solicitud TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    hora_impresion TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🔄 FLUJOS DE NEGOCIO DOCUMENTADOS

### FLUJO 1: Pedido en Mesa (Restaurante → Cocina en Pollería)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    FLUJO: Pedido 1/2 Pollo en Mesa                          │
└─────────────────────────────────────────────────────────────────────────────┘

1. CLIENTE llega al Restaurante
   └── Mozo abre mesa M-05 en sistema
       └── Estado mesa: LIBRE → OCUPADA
       └── Se crea PEDIDO (id: uuid7-1)
           ├── tipo: MESA
           ├── sede_origen_id: RESTAURANTE
           ├── mesa_id: M-05
           └── estado: PENDIENTE

2. MOZO toma orden
   └── Agrega item: "1/2 Pollo a la Brasa"
       └── producto.sede_cocina_id = POLLERÍA  ← ¡CLAVE!
       └── Se crea PEDIDO_DETALLE
           ├── pedido_id: uuid7-1
           ├── producto_id: 1/2-pollo
           ├── sede_cocina_id: POLLERÍA  ← Se copia del producto
           └── estado_cocina: PENDIENTE

3. MOZO envía a cocina (botón "Enviar")
   └── PEDIDO.estado: PENDIENTE → EN_COCINA
   └── PEDIDO_DETALLE.estado_cocina: PENDIENTE → ENVIADO
   └── Se crea IMPRESION_COCINA
       ├── sede_id: POLLERÍA
       ├── estado: PENDIENTE
       └── contenido: "M-05 - 1/2 Pollo..."

4. SISTEMA detecta impresión pendiente
   └── Consulta config_impresoras de POLLERÍA
   └── Envía a IP: 192.168.1.10 (impresora cocina pollería)
   └── IMPRESION_COCINA.estado: PENDIENTE → IMPRESO

5. COCINERO (en Pollería) recibe ticket
   └── Ve: "MESA M-05 (Restaurante) - 1/2 Pollo"
   └── PREPARA el plato
   └── Marca LISTO en sistema
       └── PEDIDO_DETALLE.estado_cocina: ENVIADO → LISTO
       └── PEDIDO_DETALLE.hora_listo: NOW()

6. MOZO (en Restaurante) ve notificación
   └── "¡Pedido de M-05 listo en Pollería!"
   └── Va a buscar el plato
   └── Marca ENTREGADO
       └── PEDIDO_DETALLE.estado_cocina: LISTO → ENTREGADO
       └── PEDIDO.estado: EN_COCINA → ENTREGADO

7. CLIENTE pide la cuenta
   └── Mozo genera pre-cuenta
   └── Cliente paga
       └── Se crea PAGO
           ├── metodo_pago: YAPE
           ├── monto: 45.00
           └── estado: COMPLETADO
       └── PEDIDO.estado: ENTREGADO → PAGADO
       └── Mesa M-05: OCUPADA → SUCIA
```

---

### FLUJO 2: Pedido Delivery (App → Pollería)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    FLUJO: Delivery PedidosYa                                │
└─────────────────────────────────────────────────────────────────────────────┘

1. CLIENTE ordena por PedidosYa
   └── Llega webhook a nuestro sistema
   └── Se crea PEDIDO
       ├── tipo: PEDIDOS_YA
       ├── codigo_seguimiento: "ABC123"
       ├── sede_origen_id: POLLERÍA  ← Delivery siempre de pollería
       ├── sede_cocina_id: POLLERÍA
       ├── cliente_nombre: "Juan Pérez"
       ├── cliente_direccion: "Av. Principal 123"
       └── estado: PENDIENTE

2. SISTEMA auto-acepta (si está configurado)
   └── PEDIDO.estado: PENDIENTE → EN_COCINA
   └── Items pasan a ENVIADO
   └── Se imprime en cocina automáticamente

3. COCINERO prepara
   └── Ticket dice: "DELIVERY ABC123 - Juan Pérez"
   └── Prepara y empaqueta
   └── Marca LISTO

4. DELIVERY llega a retirar
   └── Muestra código ABC123
   └── Cajero verifica en sistema
   └── Marca ENTREGADO al delivery
   └── PEDIDO.hora_entrega: NOW()

5. CLIENTE recibe
   └── Puede calificar
   └── PEDIDO.estado: ENTREGADO → PAGADO (cuando confirma PedidosYa)
```

---

### FLUJO 3: Cambio de Precio (con Histórico)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    FLUJO: Cambio de Precio de Producto                      │
└─────────────────────────────────────────────────────────────────────────────┘

1. ADMIN decide subir precio de "1/2 Pollo"
   └── Precio actual: S/ 45.00
   └── Nuevo precio: S/ 48.00
   └── Motivo: "Aumento costo pollo vivo"

2. SISTEMA ejecuta:
   
   a) Inserta en HISTORICO_PRECIOS_PRODUCTOS:
      ├── producto_id: 1/2-pollo
      ├── precio: 45.00
      ├── fecha_inicio: 2026-01-01
      ├── fecha_fin: 2026-01-29  ← HOY
      └── motivo_cambio: "Aumento costo pollo vivo"
   
   b) Inserta nuevo registro:
      ├── producto_id: 1/2-pollo
      ├── precio: 48.00
      ├── fecha_inicio: 2026-01-30
      ├── fecha_fin: NULL  ← Vigente
      └── motivo_cambio: "Aumento costo pollo vivo"
   
   c) Actualiza PRODUCTOS:
      └── precio_venta: 48.00

3. RESULTADO:
   ├── Pedidos antiguos mantienen precio S/ 45.00 (snapshot en pedido_detalle)
   ├── Nuevos pedidos usan S/ 48.00
   └── Se puede ver histórico de precios del producto
```

---

### FLUJO 4: Consumo de Inventario (Recetas)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    FLUJO: Descontar Stock al Vender                         │
└─────────────────────────────────────────────────────────────────────────────┘

1. Se vende "1/2 Pollo a la Brasa"
   └── Receta indica:
       ├── 0.5 kg de Pollo crudo
       ├── 0.4 kg de Papas
       └── 1 porción de Ensalada

2. AL MARCAR COMO ENTREGADO:
   
   SISTEMA desconta automáticamente:
   
   a) INGREDIENTE "Pollo crudo":
      └── stock_actual -= 0.5 kg
   
   b) INGREDIENTE "Papas":
      └── stock_actual -= 0.4 kg
   
   c) INGREDIENTE "Ensalada":
      └── stock_actual -= 1 unidad

3. ALERTAS:
   ├── Si stock_actual < stock_minimo → Notificación "Stock bajo"
   └── Si stock_actual = 0 → "Producto agotado" en menú

4. AUDITORÍA:
   └── Se registra en AUDITORIA_CAMBIOS:
       ├── tabla: "ingredientes"
       ├── registro_id: pollo-crudo
       ├── accion: UPDATE
       ├── datos_anteriores: {stock_actual: 10.5}
       └── datos_nuevos: {stock_actual: 10.0}
```

---

## 🎯 CONSULTAS ÚTILES

### Pedidos pendientes de cocina (vista de cocina):
```sql
SELECT 
    pd.id,
    p.codigo,
    p.tipo,
    p.mesa_id,
    pd.producto_nombre,
    pd.cantidad,
    pd.notas,
    pd.estado_cocina,
    EXTRACT(EPOCH FROM (NOW() - pd.hora_envio_cocina))/60 as minutos_espera
FROM pedido_detalles pd
JOIN pedidos p ON p.id = pd.pedido_id
WHERE pd.estado_cocina IN ('ENVIADO', 'MARCHANDO')
  AND pd.sede_cocina_id = :sede_cocina_id
  AND pd.anulado = FALSE
ORDER BY pd.hora_envio_cocina;
```

### Ventas del día por sede:
```sql
SELECT 
    s.nombre as sede,
    COUNT(p.id) as total_pedidos,
    SUM(p.total) as total_ventas,
    AVG(p.total) as ticket_promedio
FROM pedidos p
JOIN sedes s ON s.id = p.sede_origen_id
WHERE p.estado = 'PAGADO'
  AND DATE(p.hora_creacion) = CURRENT_DATE
GROUP BY s.id, s.nombre;
```

### Productos más vendidos:
```sql
SELECT 
    pd.producto_nombre,
    SUM(pd.cantidad) as total_vendido,
    SUM(pd.subtotal) as total_ingresos
FROM pedido_detalles pd
JOIN pedidos p ON p.id = pd.pedido_id
WHERE p.estado = 'PAGADO'
  AND DATE(p.hora_creacion) >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY pd.producto_id, pd.producto_nombre
ORDER BY total_vendido DESC
LIMIT 10;
```

---

## 📋 CHECKLIST DE IMPLEMENTACIÓN

### Fase 1: Infraestructura
- [ ] Crear entidades: Sede, Usuario, Mesa
- [ ] Configurar autenticación JWT
- [ ] CRUD de usuarios con roles

### Fase 2: Catálogo
- [ ] Crear entidades: UnidadMedida, Ingrediente, Producto
- [ ] Implementar recetas (producto-ingrediente)
- [ ] Histórico de precios
- [ ] CRUD de menús con drag & drop

### Fase 3: Operación
- [ ] CRUD de pedidos
- [ ] Estados de pedido y detalle
- [ ] Lógica de sede_cocina vs sede_origen
- [ ] Impresión de tickets

### Fase 4: Caja
- [ ] Apertura/cierre de caja
- [ ] Registro de pagos
- [ ] Arqueo
- [ ] Movimientos de caja

### Fase 5: Reportes
- [ ] Ventas por período
- [ ] Costos vs ventas
- [ ] Tiempos de preparación
- [ ] Inventario y mermas
