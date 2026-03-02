# Modelado de Base de Datos — QuantifyGourmet (Backend)

> Fuente: entidades JPA en `src/main/kotlin/com/example/quantifygourmet/entity`.

## 0) Convenciones globales

### `BaseEntity` (heredado por casi todas las tablas)
- **id**: `UUID` (UUID v7 time-ordered) — PK
- **created_at**: `timestamp` (auto)
- **updated_at**: `timestamp` (auto)

> Todas las entidades listadas abajo **extienden** `BaseEntity`, así que esas 3 columnas existen en cada tabla.

### Notas de tipos
- `BigDecimal(precision=10, scale=2)` ⇒ `numeric(10,2)`
- `@Enumerated(EnumType.STRING)` ⇒ `varchar` con valores del enum
- `@JdbcTypeCode(SqlTypes.JSON)` ⇒ columna `json/jsonb` (según DB)
- Relaciones `@ManyToOne/@OneToOne` ⇒ FK en la columna `*_id`

---

## 1) Organización y Seguridad

### 1.1 `sedes`
**Propósito:** unidades físicas del negocio (pollería/restaurante/etc.).

**Columnas (además de BaseEntity):**
- **nombre** `varchar(50)` NOT NULL
- **tipo** `varchar(20)` NOT NULL  
  - Enum `TipoSede`: `POLLERIA | RESTAURANTE | BAR | DELIVERY_HUB`
- **direccion** `varchar(255)` NULL
- **telefono** `varchar(20)` NULL
- **config_impresoras** `json` NULL (default lógico con estructura `cocina/bar/caja`)
- **activo** `boolean` NOT NULL

**Relaciones (inversas, por FK en otras tablas):**
- 1 → N con `usuarios.sede_id`
- 1 → N con `mesas.sede_id`
- 1 → N con `productos.sede_cocina_id` (opcional)
- 1 → N con `pedidos.sede_origen_id`
- 1 → N con `pedidos.sede_cocina_id` (opcional)
- 1 → N con `pedido_detalles.sede_cocina_id` (opcional)
- 1 → N con `menus.sede_id`
- 1 → N con `caja_sesiones.sede_id`

---

### 1.2 `usuarios`
**Propósito:** personal del sistema.

**Columnas (además de BaseEntity):**
- **dni** `varchar(8)` NULL, UNIQUE
- **username** `varchar(50)` NOT NULL, UNIQUE
- **password_hash** `varchar(255)` NOT NULL
- **nombre_completo** `varchar(100)` NOT NULL
- **rol** `varchar(20)` NOT NULL  
  - Enum `RolUsuario`: `ADMIN_SISTEMA | ADMIN_SEDE | CAJA | MOZO | COCINERO | DELIVERY_COORD`
- **sede_id** `uuid` NULL (FK → `sedes.id`)  
  - `null` cuando es `ADMIN_SISTEMA`
- **permisos_extra** `json` NULL (lista de strings, ej. `ANULAR_PEDIDOS`)
- **ultimo_acceso** `timestamp` NULL
- **activo** `boolean` NOT NULL

**Relaciones (inversas, por FK en otras tablas):**
- 1 → N con `pedidos.mozo_id`
- 1 → N con `pedidos.anulado_por`
- 1 → N con `pedido_detalles.anulado_por`
- 1 → N con `historico_precios_productos.usuario_id`
- 1 → N con `menus.creado_por`
- 1 → N con `menu_plantillas.creado_por`
- 1 → N con `pagos.registrado_por`
- 1 → N con `caja_sesiones.usuario_id`
- 1 → N con `movimientos_caja.realizado_por`
- 1 → N con `movimientos_caja.autorizado_por`
- 1 → N con `auditoria_cambios.usuario_id`

---

## 2) Catálogo (Productos y Precios)

### 2.1 `productos`
**Propósito:** lo que se vende (plato/bebida/combo).

**Columnas (además de BaseEntity):**
- **nombre** `varchar(100)` NOT NULL
- **descripcion** `text` NULL
- **codigo** `varchar(20)` NULL, UNIQUE (código corto)
- **sede_cocina_id** `uuid` NULL (FK → `sedes.id`)  
  - `null` ⇒ “se cocina en la sede donde se pide”
- **categoria** `varchar(30)` NOT NULL  
  - Enum `CategoriaProducto`: `SEGUNDOS | SOPAS | LICORES | REFRESCOS | COMBOS | POLLOS | PARRILLAS | CHAUFAS | GASEOSAS | MATES`
- **tipo** `varchar(20)` NOT NULL  
  - Enum `TipoProducto`: `ELABORADO | BEBIDA | COMBO`
- **precio_venta** `numeric(10,2)` NULL
- **imagen_url** `varchar(500)` NULL
- **activo** `boolean` NOT NULL

**Relaciones:**
- N → 1 `productos.sede_cocina_id` → `sedes.id` (opcional)

---

### 2.2 `historico_precios_productos`
**Propósito:** histórico de precios de productos (integridad para pedidos antiguos).

**Columnas (además de BaseEntity):**
- **producto_id** `uuid` NOT NULL (FK → `productos.id`)
- **precio** `numeric(10,2)` NOT NULL
- **fecha_inicio** `date` NOT NULL
- **fecha_fin** `date` NULL (`null` = vigente)
- **motivo_cambio** `varchar(255)` NULL
- **usuario_id** `uuid` NULL (FK → `usuarios.id`) (quién cambió)

**Relaciones:**
- N → 1 `producto_id` → `productos.id`
- N → 1 `usuario_id` → `usuarios.id` (opcional)

---

## 3) Menús (Menú activo + plantillas)

### 3.1 `menu_plantillas`
**Propósito:** plantillas reutilizables para armar menús.

**Columnas (además de BaseEntity):**
- **nombre** `varchar(100)` NOT NULL
- **descripcion** `text` NULL
- **creado_por** `uuid` NOT NULL (FK → `usuarios.id`)

---

### 3.2 `menu_plantilla_items`
**Propósito:** productos dentro de una plantilla.

**Columnas (además de BaseEntity):**
- **plantilla_id** `uuid` NOT NULL (FK → `menu_plantillas.id`)
- **producto_id** `uuid` NOT NULL (FK → `productos.id`)
- **seccion** `varchar(50)` NULL (ej. Entradas/Fondos/Bebidas)
- **orden_visual** `int` NOT NULL (orden para UI)

---

### 3.3 `menus`
**Propósito:** menú activo por período/hora para una sede (puede venir de plantilla).

**Columnas (además de BaseEntity):**
- **sede_id** `uuid` NOT NULL (FK → `sedes.id`)
- **plantilla_id** `uuid` NULL (FK → `menu_plantillas.id`)
- **nombre** `varchar(100)` NULL
- **fecha_inicio** `date` NOT NULL
- **fecha_fin** `date` NULL
- **hora_inicio** `time` NOT NULL
- **hora_fin** `time` NOT NULL
- **tipo** `varchar(20)` NOT NULL  
  - Enum `TipoMenu`: `DIARIO  | ESPECIAL `
- **estado** `varchar(20)` NOT NULL  
  - Enum `EstadoMenu`: `BORRADOR | ACTIVO | FINALIZADO`
- **es_default** `boolean` NOT NULL
- **creado_por** `uuid` NOT NULL (FK → `usuarios.id`)

---

### 3.4 `menu_items`
**Propósito:** productos disponibles dentro de un menú específico.

**Columnas (además de BaseEntity):**
- **menu_id** `uuid` NOT NULL (FK → `menus.id`)
- **producto_id** `uuid` NOT NULL (FK → `productos.id`)
- **precio_especial** `numeric(10,2)` NULL (si `null`, usa `productos.precio_venta`)
- **disponible** `boolean` NOT NULL (manejo de agotados)
- **orden_visual** `int` NOT NULL
- **seccion** `varchar(50)` NULL

---

## 4) Operación (Mesas y Pedidos)

### 4.1 `mesas`
**Propósito:** mesas físicas por sede.

**Columnas (además de BaseEntity):**
- **sede_id** `uuid` NOT NULL (FK → `sedes.id`)
- **numero** `varchar(10)` NOT NULL (ej. `M1`, `VIP-1`)
- **capacidad** `int` NULL (default 4)
- **ubicacion** `varchar(50)` NULL
- **estado** `varchar(20)` NOT NULL  
  - Enum `EstadoMesa`: `LIBRE | OCUPADA | RESERVADA | INACTIVA`
- **pedido_actual_id** `uuid` NULL (FK → `pedidos.id`) — relación 1:1 (pedido activo)
- **qr_code** `varchar(255)` NULL

---

### 4.2 `pedidos`
**Propósito:** cabecera de la orden.

**Columnas (además de BaseEntity):**
- **codigo** `varchar(20)` NOT NULL, UNIQUE (ej. `P-001`, `D-A3F2`)
- **tipo** `varchar(20)` NOT NULL  
  - Enum `TipoPedido`: `MESA | LLEVAR | DELIVERY`
- **sede_origen_id** `uuid` NOT NULL (FK → `sedes.id`) (dónde se tomó)
- **sede_cocina_id** `uuid` NULL (FK → `sedes.id`) (puede diferir)
- **estado** `varchar(20)` NOT NULL  
  - Enum `EstadoPedido`: `PENDIENTE | ENTREGADO | PAGADO | ANULADO`
- **mesa_id** `uuid` NULL (FK → `mesas.id`) (null para llevar/delivery)
- **mozo_id** `uuid` NOT NULL (FK → `usuarios.id`)
- **cliente_nombre** `varchar(100)` NULL
- **cliente_telefono** `varchar(20)` NULL
- **cliente_direccion** `text` NULL
- **subtotal** `numeric(10,2)` NOT NULL
- **descuento** `numeric(10,2)` NOT NULL
- **impuestos** `numeric(10,2)` NOT NULL
- **total** `numeric(10,2)` NOT NULL
- **notas** `text` NULL
- **hora_creacion** `timestamp` NOT NULL
- **hora_envio_cocina** `timestamp` NULL
- **hora_listo** `timestamp` NULL
- **hora_entrega** `timestamp` NULL
- **hora_cierre** `timestamp` NULL
- **anulado_por** `uuid` NULL (FK → `usuarios.id`)
- **anulado_en** `timestamp` NULL
- **motivo_anulacion** `text` NULL

---

### 4.3 `pedido_detalles`
**Propósito:** items/lineas de cada pedido.

**Columnas (además de BaseEntity):**
- **pedido_id** `uuid` NOT NULL (FK → `pedidos.id`)
- **producto_id** `uuid` NOT NULL (FK → `productos.id`)
- **producto_nombre** `varchar(100)` NOT NULL (**snapshot** del nombre)
- **producto_precio** `numeric(10,2)` NOT NULL (**snapshot** del precio)
- **cantidad** `int` NOT NULL
- **subtotal** `numeric(10,2)` NOT NULL
- **notas** `text` NULL
- **estado_cocina** `varchar(20)` NOT NULL  
  - Enum `EstadoCocina`: `PENDIENTE | LISTO | ENTREGADO`
- **tipo** `varchar(20)` NOT NULL  
  - Enum `TipoConsumo`: `MESA | LLEVAR | DELIVERY`
- **sede_cocina_id** `uuid` NULL (FK → `sedes.id`) (cocina por item)

**Tiempos del item:**
- **hora_envio_cocina** `timestamp` NULL
- **hora_listo** `timestamp` NULL
- **hora_entrega** `timestamp` NULL

**Impresión:**
- **impreso_cocina** `boolean` NOT NULL
- **hora_impresion** `timestamp` NULL

**Anulación (por item):**
- **anulado** `boolean` NOT NULL
- **anulado_por** `uuid` NULL (FK → `usuarios.id`)
- **anulado_en** `timestamp` NULL
- **motivo_anulacion** `text` NULL

---

## 5) Caja y Pagos

### 5.1 `caja_sesiones`
**Propósito:** turnos de caja (apertura/cierre/arqueo).

**Columnas (además de BaseEntity):**
- **sede_id** `uuid` NOT NULL (FK → `sedes.id`)
- **usuario_id** `uuid` NOT NULL (FK → `usuarios.id`) (cajero)
- **monto_apertura** `numeric(10,2)` NOT NULL
- **monto_cierre** `numeric(10,2)` NULL
- **monto_sistema** `numeric(10,2)` NULL
- **diferencia** `numeric(10,2)` NULL
- **fecha_apertura** `timestamp` NOT NULL
- **fecha_cierre** `timestamp` NULL
- **estado** `varchar(20)` NOT NULL  
  - Enum `EstadoCaja`: `ABIERTA | CERRADA | ARQUEADA`
- **arqueo_efectivo** `json` NULL (detalle billetes/monedas)
- **arqueo_notas** `text` NULL

---

### 5.2 `pagos`
**Propósito:** transacciones de pago de pedidos.

**Columnas (además de BaseEntity):**
- **pedido_id** `uuid` NOT NULL (FK → `pedidos.id`)
- **caja_sesion_id** `uuid` NOT NULL (FK → `caja_sesiones.id`)
- **monto** `numeric(10,2)` NOT NULL
- **propina** `numeric(10,2)` NOT NULL
- **metodo_pago** `varchar(30)` NOT NULL  
  - Enum `MetodoPago`: `EFECTIVO | YAPE | PLIN  | PAGO_CONTRA_ENTREGA`
- **referencia** `varchar(50)` NULL
- **estado** `varchar(20)` NOT NULL  
  - Enum `EstadoPago`: `PENDIENTE | COMPLETADO | RECHAZADO | DEVUELTO`
- **monto_recibido** `numeric(10,2)` NULL
- **vuelto** `numeric(10,2)` NULL
- **registrado_por** `uuid` NOT NULL (FK → `usuarios.id`)
- **fecha_pago** `timestamp` NOT NULL

---

### 5.3 `movimientos_caja`
**Propósito:** entradas/salidas no necesariamente vinculadas a pagos (retiros, gastos, etc.).

**Columnas (además de BaseEntity):**
- **caja_sesion_id** `uuid` NOT NULL (FK → `caja_sesiones.id`)
- **tipo** `varchar(10)` NOT NULL  
  - Enum `TipoMovimiento`: `ENTRADA | SALIDA`
- **concepto** `varchar(100)` NOT NULL
- **monto** `numeric(10,2)` NOT NULL
- **categoria** `varchar(30)` NOT NULL  
  - Enum `CategoriaMovimiento`: `RETIRO_PROVEEDOR | GASTO_OPERATIVO | COMPRA_URGENTE | DEPOSITO_BANCO | AJUSTE | OTRO`
- **realizado_por** `uuid` NOT NULL (FK → `usuarios.id`)
- **autorizado_por** `uuid` NULL (FK → `usuarios.id`)
- **notas** `text` NULL

---

## 6) Auditoría

### 6.1 `auditoria_cambios`
**Propósito:** log de cambios importantes (tabla + registro afectado + diff).

**Columnas (además de BaseEntity):**
- **tabla** `varchar(50)` NOT NULL (ej. `pedidos`, `productos`)
- **registro_id** `uuid` NOT NULL (id del registro afectado, no FK)
- **accion** `varchar(10)` NOT NULL  
  - Enum `AccionAuditoria`: `INSERT | UPDATE | DELETE`
- **datos_anteriores** `json` NULL
- **datos_nuevos** `json` NULL
- **usuario_id** `uuid` NULL (FK → `usuarios.id`)
- **ip_address** `inet`/`varchar` (según DB) NULL
- **user_agent** `text` NULL

---

## 7) Relaciones clave (resumen rápido)

- `usuarios.sede_id` → `sedes.id` (opcional)
- `productos.sede_cocina_id` → `sedes.id` (opcional)
- `historico_precios_productos.producto_id` → `productos.id`
- `historico_precios_productos.usuario_id` → `usuarios.id` (opcional)
- `menus.sede_id` → `sedes.id`
- `menus.plantilla_id` → `menu_plantillas.id` (opcional)
- `menus.creado_por` → `usuarios.id`
- `menu_items.menu_id` → `menus.id`
- `menu_items.producto_id` → `productos.id`
- `menu_plantilla_items.plantilla_id` → `menu_plantillas.id`
- `menu_plantilla_items.producto_id` → `productos.id`
- `mesas.sede_id` → `sedes.id`
- `mesas.pedido_actual_id` → `pedidos.id` (opcional, 1:1)
- `pedidos.sede_origen_id` → `sedes.id`
- `pedidos.sede_cocina_id` → `sedes.id` (opcional)
- `pedidos.mesa_id` → `mesas.id` (opcional)
- `pedidos.mozo_id` → `usuarios.id`
- `pedidos.anulado_por` → `usuarios.id` (opcional)
- `pedido_detalles.pedido_id` → `pedidos.id`
- `pedido_detalles.producto_id` → `productos.id`
- `pedido_detalles.sede_cocina_id` → `sedes.id` (opcional)
- `pedido_detalles.anulado_por` → `usuarios.id` (opcional)
- `caja_sesiones.sede_id` → `sedes.id`
- `caja_sesiones.usuario_id` → `usuarios.id`
- `pagos.pedido_id` → `pedidos.id`
- `pagos.caja_sesion_id` → `caja_sesiones.id`
- `pagos.registrado_por` → `usuarios.id`
- `movimientos_caja.caja_sesion_id` → `caja_sesiones.id`
- `movimientos_caja.realizado_por` → `usuarios.id`
- `movimientos_caja.autorizado_por` → `usuarios.id` (opcional)
- `auditoria_cambios.usuario_id` → `usuarios.id` (opcional)
