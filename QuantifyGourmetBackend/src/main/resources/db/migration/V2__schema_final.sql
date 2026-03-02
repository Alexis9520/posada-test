-- ═══════════════════════════════════════════════════════════════════════════
-- V2: SCHEMA FINAL - QuantifyGourmet v2.1
-- ═══════════════════════════════════════════════════════════════════════════
-- Fecha: 2026-01-29
-- Descripción: Esquema simplificado para restaurante multi-sede
--              Sin inventario de insumos, con histórico de precios
-- ═══════════════════════════════════════════════════════════════════════════

-- Habilitar extensión para UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ═══════════════════════════════════════════════════════════════════════════
-- A. INFRAESTRUCTURA
-- ═══════════════════════════════════════════════════════════════════════════

-- 1. SEDES
CREATE TABLE sedes (
    id UUID PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL,
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('POLLERIA', 'RESTAURANTE', 'BAR', 'DELIVERY_HUB')),
    direccion VARCHAR(255),
    telefono VARCHAR(20),
    config_impresoras JSONB NOT NULL DEFAULT '{
        "cocina": {"ip": null, "puerto": 9100, "activa": false},
        "bar": {"ip": null, "puerto": 9100, "activa": false},
        "caja": {"ip": null, "puerto": 9100, "activa": false}
    }',
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE sedes IS 'Unidades físicas del negocio (Pollería, Restaurante)';

-- 2. USUARIOS
CREATE TABLE usuarios (
    id UUID PRIMARY KEY,
    dni VARCHAR(8) UNIQUE,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nombre_completo VARCHAR(100) NOT NULL,
    rol VARCHAR(20) NOT NULL CHECK (rol IN ('ADMIN_SISTEMA', 'ADMIN_SEDE', 'CAJA', 'MOZO', 'COCINERO', 'DELIVERY_COORD')),
    sede_id UUID REFERENCES sedes(id),
    permisos_extra JSONB NOT NULL DEFAULT '[]',
    ultimo_acceso TIMESTAMP,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE usuarios IS 'Personal del sistema';
COMMENT ON COLUMN usuarios.rol IS 'MOZO puede trabajar en ambas sedes y manejar pagos ciertos días';

CREATE INDEX idx_usuarios_sede ON usuarios(sede_id);
CREATE INDEX idx_usuarios_rol ON usuarios(rol);
CREATE INDEX idx_usuarios_activo ON usuarios(activo);

-- 3. MESAS
CREATE TABLE mesas (
    id UUID PRIMARY KEY,
    sede_id UUID NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
    numero VARCHAR(10) NOT NULL,
    capacidad INT DEFAULT 4,
    ubicacion VARCHAR(50),
    estado VARCHAR(20) NOT NULL DEFAULT 'LIBRE' CHECK (estado IN ('LIBRE', 'OCUPADA', 'SUCIA', 'RESERVADA', 'INACTIVA')),
    pedido_actual_id UUID,
    qr_code VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(sede_id, numero)
);

COMMENT ON TABLE mesas IS 'Mesas físicas de cada sede';

CREATE INDEX idx_mesas_sede ON mesas(sede_id);
CREATE INDEX idx_mesas_estado ON mesas(estado);

-- ═══════════════════════════════════════════════════════════════════════════
-- B. CATÁLOGO Y PRECIOS
-- ═══════════════════════════════════════════════════════════════════════════

-- 4. PRODUCTOS
CREATE TABLE productos (
    id UUID PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    codigo VARCHAR(20) UNIQUE,
    sede_cocina_id UUID REFERENCES sedes(id), -- NULL = se cocina donde se pide
    categoria VARCHAR(30) NOT NULL CHECK (categoria IN ('ENTRADAS', 'BEBIDAS', 'POSTRES', 'COMBOS')),
    tipo VARCHAR(20) NOT NULL DEFAULT 'ELABORADO' CHECK (tipo IN ('ELABORADO', 'BEBIDA', 'COMBO')),
    precio_venta DECIMAL(10,2) NOT NULL,
    imagen_url VARCHAR(500),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE productos IS 'Lo que se vende al cliente';
COMMENT ON COLUMN productos.sede_cocina_id IS '¿Dónde se cocina? NULL = en la sede donde se pide';

CREATE INDEX idx_productos_sede_cocina ON productos(sede_cocina_id);
CREATE INDEX idx_productos_categoria ON productos(categoria);
CREATE INDEX idx_productos_activo ON productos(activo);

-- 5. HISTORICO_PRECIOS_PRODUCTOS
CREATE TABLE historico_precios_productos (
    id UUID PRIMARY KEY,
    producto_id UUID NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    precio DECIMAL(10,2) NOT NULL,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE,
    motivo_cambio VARCHAR(255),
    usuario_id UUID REFERENCES usuarios(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE historico_precios_productos IS 'Histórico de precios para mantener integridad en pedidos antiguos';

CREATE INDEX idx_hpp_producto ON historico_precios_productos(producto_id);
CREATE INDEX idx_hpp_fechas ON historico_precios_productos(fecha_inicio, fecha_fin);

-- ═══════════════════════════════════════════════════════════════════════════
-- C. MENÚS
-- ═══════════════════════════════════════════════════════════════════════════

-- 6. MENU_PLANTILLAS
CREATE TABLE menu_plantillas (
    id UUID PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    creado_por UUID NOT NULL REFERENCES usuarios(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE menu_plantillas IS 'Plantillas reutilizables para menús';

-- 7. MENU_PLANTILLA_ITEMS
CREATE TABLE menu_plantilla_items (
    id UUID PRIMARY KEY,
    plantilla_id UUID NOT NULL REFERENCES menu_plantillas(id) ON DELETE CASCADE,
    producto_id UUID NOT NULL REFERENCES productos(id),
    seccion VARCHAR(50),
    orden_visual INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(plantilla_id, producto_id)
);

COMMENT ON TABLE menu_plantilla_items IS 'Productos dentro de una plantilla';

CREATE INDEX idx_mpi_plantilla ON menu_plantilla_items(plantilla_id);
CREATE INDEX idx_mpi_producto ON menu_plantilla_items(producto_id);

-- 8. MENUS
CREATE TABLE menus (
    id UUID PRIMARY KEY,
    sede_id UUID NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
    plantilla_id UUID REFERENCES menu_plantillas(id),
    nombre VARCHAR(100),
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE,
    hora_inicio TIME NOT NULL DEFAULT '00:00',
    hora_fin TIME NOT NULL DEFAULT '23:59',
    tipo VARCHAR(20) NOT NULL DEFAULT 'DIARIO' CHECK (tipo IN ('DIARIO', 'SEMANAL', 'ESPECIAL', 'PERMANENTE')),
    estado VARCHAR(20) NOT NULL DEFAULT 'BORRADOR' CHECK (estado IN ('BORRADOR', 'ACTIVO', 'FINALIZADO')),
    es_default BOOLEAN NOT NULL DEFAULT FALSE,
    creado_por UUID NOT NULL REFERENCES usuarios(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE menus IS 'Menú activo para un período específico';

CREATE INDEX idx_menus_sede ON menus(sede_id);
CREATE INDEX idx_menus_estado ON menus(estado);
CREATE INDEX idx_menus_fechas ON menus(fecha_inicio, fecha_fin);

-- 9. MENU_ITEMS
CREATE TABLE menu_items (
    id UUID PRIMARY KEY,
    menu_id UUID NOT NULL REFERENCES menus(id) ON DELETE CASCADE,
    producto_id UUID NOT NULL REFERENCES productos(id),
    precio_especial DECIMAL(10,2),
    disponible BOOLEAN NOT NULL DEFAULT TRUE,
    orden_visual INT NOT NULL DEFAULT 0,
    seccion VARCHAR(50),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(menu_id, producto_id)
);

COMMENT ON TABLE menu_items IS 'Productos disponibles en un menú específico';

CREATE INDEX idx_mi_menu ON menu_items(menu_id);
CREATE INDEX idx_mi_producto ON menu_items(producto_id);

-- ═══════════════════════════════════════════════════════════════════════════
-- D. OPERACIÓN - PEDIDOS
-- ═══════════════════════════════════════════════════════════════════════════

-- 10. PEDIDOS
CREATE TABLE pedidos (
    id UUID PRIMARY KEY,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('MESA', 'LLEVAR', 'DELIVERY')),
    sede_origen_id UUID NOT NULL REFERENCES sedes(id),
    sede_cocina_id UUID REFERENCES sedes(id),
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'EN_COCINA', 'LISTO', 'ENTREGADO', 'PAGADO', 'ANULADO')),
    mesa_id UUID REFERENCES mesas(id),
    mozo_id UUID NOT NULL REFERENCES usuarios(id),
    cliente_nombre VARCHAR(100),
    cliente_telefono VARCHAR(20),
    cliente_direccion TEXT,
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
    descuento DECIMAL(10,2) NOT NULL DEFAULT 0,
    impuestos DECIMAL(10,2) NOT NULL DEFAULT 0,
    total DECIMAL(10,2) NOT NULL DEFAULT 0,
    notas TEXT,
    hora_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    hora_envio_cocina TIMESTAMP,
    hora_listo TIMESTAMP,
    hora_entrega TIMESTAMP,
    hora_cierre TIMESTAMP,
    anulado_por UUID REFERENCES usuarios(id),
    anulado_en TIMESTAMP,
    motivo_anulacion TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE pedidos IS 'Cabecera de la orden';
COMMENT ON COLUMN pedidos.sede_origen_id IS 'Dónde se tomó el pedido';
COMMENT ON COLUMN pedidos.sede_cocina_id IS 'Dónde se cocina (puede ser diferente)';

CREATE INDEX idx_pedidos_codigo ON pedidos(codigo);
CREATE INDEX idx_pedidos_sede_origen ON pedidos(sede_origen_id);
CREATE INDEX idx_pedidos_sede_cocina ON pedidos(sede_cocina_id);
CREATE INDEX idx_pedidos_estado ON pedidos(estado);
CREATE INDEX idx_pedidos_mesa ON pedidos(mesa_id) WHERE mesa_id IS NOT NULL;
CREATE INDEX idx_pedidos_mozo ON pedidos(mozo_id);
CREATE INDEX idx_pedidos_hora ON pedidos(hora_creacion);

-- 11. PEDIDO_DETALLES
CREATE TABLE pedido_detalles (
    id UUID PRIMARY KEY,
    pedido_id UUID NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    producto_id UUID NOT NULL REFERENCES productos(id),
    producto_nombre VARCHAR(100) NOT NULL,
    producto_precio DECIMAL(10,2) NOT NULL,
    cantidad INT NOT NULL DEFAULT 1,
    subtotal DECIMAL(10,2) NOT NULL,
    notas TEXT,
    estado_cocina VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado_cocina IN ('PENDIENTE', 'ENVIADO', 'MARCHANDO', 'LISTO', 'ENTREGADO')),
    sede_cocina_id UUID REFERENCES sedes(id),
    hora_envio_cocina TIMESTAMP,
    hora_listo TIMESTAMP,
    hora_entrega TIMESTAMP,
    impreso_cocina BOOLEAN NOT NULL DEFAULT FALSE,
    hora_impresion TIMESTAMP,
    anulado BOOLEAN NOT NULL DEFAULT FALSE,
    anulado_por UUID REFERENCES usuarios(id),
    anulado_en TIMESTAMP,
    motivo_anulacion TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE pedido_detalles IS 'Items de cada pedido';
COMMENT ON COLUMN pedido_detalles.producto_nombre IS 'SNAPSHOT - por si cambia el nombre después';
COMMENT ON COLUMN pedido_detalles.producto_precio IS 'SNAPSHOT - precio histórico';

CREATE INDEX idx_pd_pedido ON pedido_detalles(pedido_id);
CREATE INDEX idx_pd_producto ON pedido_detalles(producto_id);
CREATE INDEX idx_pd_estado_cocina ON pedido_detalles(estado_cocina);
CREATE INDEX idx_pd_sede_cocina ON pedido_detalles(sede_cocina_id);
CREATE INDEX idx_pd_anulado ON pedido_detalles(anulado);

-- ═══════════════════════════════════════════════════════════════════════════
-- E. CAJA Y PAGOS
-- ═══════════════════════════════════════════════════════════════════════════

-- 12. CAJA_SESIONES
CREATE TABLE caja_sesiones (
    id UUID PRIMARY KEY,
    sede_id UUID NOT NULL REFERENCES sedes(id),
    usuario_id UUID NOT NULL REFERENCES usuarios(id),
    monto_apertura DECIMAL(10,2) NOT NULL,
    monto_cierre DECIMAL(10,2),
    monto_sistema DECIMAL(10,2),
    diferencia DECIMAL(10,2),
    fecha_apertura TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_cierre TIMESTAMP,
    estado VARCHAR(20) NOT NULL DEFAULT 'ABIERTA' CHECK (estado IN ('ABIERTA', 'CERRADA', 'ARQUEADA')),
    arqueo_efectivo JSONB,
    arqueo_notas TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE caja_sesiones IS 'Turnos de caja';

CREATE INDEX idx_cs_sede ON caja_sesiones(sede_id);
CREATE INDEX idx_cs_usuario ON caja_sesiones(usuario_id);
CREATE INDEX idx_cs_estado ON caja_sesiones(estado);

-- 13. PAGOS
CREATE TABLE pagos (
    id UUID PRIMARY KEY,
    pedido_id UUID NOT NULL REFERENCES pedidos(id),
    caja_sesion_id UUID NOT NULL REFERENCES caja_sesiones(id),
    monto DECIMAL(10,2) NOT NULL,
    propina DECIMAL(10,2) NOT NULL DEFAULT 0,
    metodo_pago VARCHAR(30) NOT NULL CHECK (metodo_pago IN ('EFECTIVO', 'TARJETA_CREDITO', 'TARJETA_DEBITO', 'YAPE', 'PLIN', 'TRANSFERENCIA', 'PAGO_CONTRA_ENTREGA')),
    referencia VARCHAR(50),
    estado VARCHAR(20) NOT NULL DEFAULT 'COMPLETADO' CHECK (estado IN ('PENDIENTE', 'COMPLETADO', 'RECHAZADO', 'DEVUELTO')),
    monto_recibido DECIMAL(10,2),
    vuelto DECIMAL(10,2),
    registrado_por UUID NOT NULL REFERENCES usuarios(id),
    fecha_pago TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE pagos IS 'Transacciones de pago';

CREATE INDEX idx_pagos_pedido ON pagos(pedido_id);
CREATE INDEX idx_pagos_caja ON pagos(caja_sesion_id);
CREATE INDEX idx_pagos_metodo ON pagos(metodo_pago);
CREATE INDEX idx_pagos_fecha ON pagos(fecha_pago);

-- 14. MOVIMIENTOS_CAJA
CREATE TABLE movimientos_caja (
    id UUID PRIMARY KEY,
    caja_sesion_id UUID NOT NULL REFERENCES caja_sesiones(id) ON DELETE CASCADE,
    tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('ENTRADA', 'SALIDA')),
    concepto VARCHAR(100) NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    categoria VARCHAR(30) NOT NULL CHECK (categoria IN ('RETIRO_PROVEEDOR', 'GASTO_OPERATIVO', 'COMPRA_URGENTE', 'DEPOSITO_BANCO', 'AJUSTE', 'OTRO')),
    realizado_por UUID NOT NULL REFERENCES usuarios(id),
    autorizado_por UUID REFERENCES usuarios(id),
    notas TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE movimientos_caja IS 'Entradas/salidas de caja (retiros, gastos, etc.)';

CREATE INDEX idx_mc_caja ON movimientos_caja(caja_sesion_id);
CREATE INDEX idx_mc_tipo ON movimientos_caja(tipo);

-- ═══════════════════════════════════════════════════════════════════════════
-- F. AUDITORÍA Y LOGS
-- ═══════════════════════════════════════════════════════════════════════════

-- 15. AUDITORIA_CAMBIOS
CREATE TABLE auditoria_cambios (
    id UUID PRIMARY KEY,
    tabla VARCHAR(50) NOT NULL,
    registro_id UUID NOT NULL,
    accion VARCHAR(10) NOT NULL CHECK (accion IN ('INSERT', 'UPDATE', 'DELETE')),
    datos_anteriores JSONB,
    datos_nuevos JSONB,
    usuario_id UUID REFERENCES usuarios(id),
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE auditoria_cambios IS 'Log de cambios importantes';

CREATE INDEX idx_ac_tabla ON auditoria_cambios(tabla);
CREATE INDEX idx_ac_registro ON auditoria_cambios(registro_id);
CREATE INDEX idx_ac_usuario ON auditoria_cambios(usuario_id);
CREATE INDEX idx_ac_created ON auditoria_cambios(created_at);

-- ═══════════════════════════════════════════════════════════════════════════
-- FUNCIONES Y TRIGGERS
-- ═══════════════════════════════════════════════════════════════════════════

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Crear triggers para todas las tablas con updated_at
CREATE TRIGGER update_sedes_updated_at BEFORE UPDATE ON sedes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_usuarios_updated_at BEFORE UPDATE ON usuarios
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_mesas_updated_at BEFORE UPDATE ON mesas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_productos_updated_at BEFORE UPDATE ON productos
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_menu_plantillas_updated_at BEFORE UPDATE ON menu_plantillas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_menu_plantilla_items_updated_at BEFORE UPDATE ON menu_plantilla_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_menus_updated_at BEFORE UPDATE ON menus
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_menu_items_updated_at BEFORE UPDATE ON menu_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pedidos_updated_at BEFORE UPDATE ON pedidos
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pedido_detalles_updated_at BEFORE UPDATE ON pedido_detalles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_caja_sesiones_updated_at BEFORE UPDATE ON caja_sesiones
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pagos_updated_at BEFORE UPDATE ON pagos
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_movimientos_caja_updated_at BEFORE UPDATE ON movimientos_caja
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ═══════════════════════════════════════════════════════════════════════════
-- DATOS INICIALES
-- ═══════════════════════════════════════════════════════════════════════════

-- Insertar sedes de ejemplo (después se configuran por admin)
-- Estos son placeholders, el admin del sistema debe configurar las reales
