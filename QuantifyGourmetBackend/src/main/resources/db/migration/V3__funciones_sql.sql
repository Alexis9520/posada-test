-- ═══════════════════════════════════════════════════════════════════════════
-- V3: FUNCIONES SQL ESPECIALES - QuantifyGourmet
-- ═══════════════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════════════
-- 1. GENERAR CÓDIGO DE PEDIDO
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION generar_codigo_pedido(p_tipo VARCHAR)
RETURNS VARCHAR AS $$
DECLARE
    v_prefijo VARCHAR;
    v_fecha VARCHAR;
    v_numero INT;
    v_codigo VARCHAR;
BEGIN
    -- Determinar prefijo según tipo
    v_prefijo := CASE p_tipo
        WHEN 'MESA' THEN 'M'
        WHEN 'LLEVAR' THEN 'L'
        WHEN 'DELIVERY' THEN 'D'
        ELSE 'P'
    END;
    
    -- Fecha actual en formato YYMMDD
    v_fecha := TO_CHAR(CURRENT_DATE, 'YYMMDD');
    
    -- Obtener número secuencial del día
    SELECT COALESCE(MAX(CAST(SUBSTRING(codigo FROM '[0-9]+$') AS INTEGER)), 0) + 1
    INTO v_numero
    FROM pedidos
    WHERE codigo LIKE v_prefijo || v_fecha || '%'
      AND DATE(hora_creacion) = CURRENT_DATE;
    
    -- Formatear código: M-250129-001
    v_codigo := v_prefijo || '-' || v_fecha || '-' || LPAD(v_numero::TEXT, 3, '0');
    
    RETURN v_codigo;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION generar_codigo_pedido IS 'Genera código único para pedidos (M-YYMMDD-NNN)';

-- ═══════════════════════════════════════════════════════════════════════════
-- 2. OBTENER PRECIO VIGENTE DE PRODUCTO
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION obtener_precio_producto(p_producto_id UUID, p_fecha DATE DEFAULT CURRENT_DATE)
RETURNS DECIMAL AS $$
DECLARE
    v_precio DECIMAL;
BEGIN
    -- Buscar precio vigente en histórico
    SELECT precio INTO v_precio
    FROM historico_precios_productos
    WHERE producto_id = p_producto_id
      AND fecha_inicio <= p_fecha
      AND (fecha_fin IS NULL OR fecha_fin >= p_fecha)
    ORDER BY fecha_inicio DESC
    LIMIT 1;
    
    -- Si no hay histórico, usar precio actual del producto
    IF v_precio IS NULL THEN
        SELECT precio_venta INTO v_precio
        FROM productos
        WHERE id = p_producto_id;
    END IF;
    
    RETURN COALESCE(v_precio, 0);
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION obtener_precio_producto IS 'Obtiene el precio vigente de un producto para una fecha dada';

-- ═══════════════════════════════════════════════════════════════════════════
-- 3. ACTUALIZAR HISTÓRICO DE PRECIOS
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION actualizar_historico_precio(
    p_producto_id UUID,
    p_nuevo_precio DECIMAL,
    p_motivo VARCHAR DEFAULT NULL,
    p_usuario_id UUID DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
    -- Cerrar precio anterior
    UPDATE historico_precios_productos
    SET fecha_fin = CURRENT_DATE - INTERVAL '1 day'
    WHERE producto_id = p_producto_id
      AND fecha_fin IS NULL;
    
    -- Insertar nuevo precio
    INSERT INTO historico_precios_productos (
        id, producto_id, precio, fecha_inicio, fecha_fin, motivo_cambio, usuario_id
    ) VALUES (
        uuid_generate_v4(),
        p_producto_id,
        p_nuevo_precio,
        CURRENT_DATE,
        NULL,
        p_motivo,
        p_usuario_id
    );
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION actualizar_historico_precio IS 'Cierra precio anterior y crea nuevo registro histórico';

-- ═══════════════════════════════════════════════════════════════════════════
-- 4. CALCULAR TOTALES DE PEDIDO
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION calcular_totales_pedido(p_pedido_id UUID)
RETURNS TABLE (
    subtotal DECIMAL,
    descuento DECIMAL,
    impuestos DECIMAL,
    total DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COALESCE(SUM(pd.subtotal), 0) as subtotal,
        0::DECIMAL as descuento, -- Por implementar lógica de descuentos
        0::DECIMAL as impuestos, -- IGV si aplica
        COALESCE(SUM(pd.subtotal), 0) as total
    FROM pedido_detalles pd
    WHERE pd.pedido_id = p_pedido_id
      AND pd.anulado = FALSE;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION calcular_totales_pedido IS 'Calcula subtotal, descuento, impuestos y total de un pedido';

-- ═══════════════════════════════════════════════════════════════════════════
-- 5. OBTENER MENÚ ACTIVO PARA SEDE
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION obtener_menu_activo(p_sede_id UUID, p_fecha DATE DEFAULT CURRENT_DATE)
RETURNS TABLE (
    menu_id UUID,
    menu_nombre VARCHAR,
    producto_id UUID,
    producto_nombre VARCHAR,
    precio_final DECIMAL,
    seccion VARCHAR,
    orden_visual INT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        m.id as menu_id,
        COALESCE(m.nombre, 'Menú del Día') as menu_nombre,
        p.id as producto_id,
        p.nombre as producto_nombre,
        COALESCE(mi.precio_especial, p.precio_venta) as precio_final,
        mi.seccion,
        mi.orden_visual
    FROM menus m
    JOIN menu_items mi ON mi.menu_id = m.id
    JOIN productos p ON p.id = mi.producto_id
    WHERE m.sede_id = p_sede_id
      AND m.estado = 'ACTIVO'
      AND p_fecha BETWEEN m.fecha_inicio AND COALESCE(m.fecha_fin, p_fecha)
      AND CURRENT_TIME BETWEEN m.hora_inicio AND m.hora_fin
      AND mi.disponible = TRUE
      AND p.activo = TRUE
    ORDER BY mi.orden_visual, p.nombre;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION obtener_menu_activo IS 'Retorna el menú activo para una sede en fecha/hora actual';

-- ═══════════════════════════════════════════════════════════════════════════
-- 6. REPORTE DE VENTAS POR PERÍODO
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION reporte_ventas_periodo(
    p_fecha_inicio DATE,
    p_fecha_fin DATE,
    p_sede_id UUID DEFAULT NULL
)
RETURNS TABLE (
    fecha DATE,
    sede_nombre VARCHAR,
    total_pedidos BIGINT,
    total_ventas DECIMAL,
    ticket_promedio DECIMAL,
    efectivo DECIMAL,
    tarjetas DECIMAL,
    digitales DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        DATE(p.hora_creacion) as fecha,
        s.nombre as sede_nombre,
        COUNT(*) as total_pedidos,
        COALESCE(SUM(p.total), 0) as total_ventas,
        COALESCE(AVG(p.total), 0) as ticket_promedio,
        COALESCE(SUM(CASE WHEN pa.metodo_pago = 'EFECTIVO' THEN pa.monto ELSE 0 END), 0) as efectivo,
        COALESCE(SUM(CASE WHEN pa.metodo_pago IN ('TARJETA_CREDITO', 'TARJETA_DEBITO') THEN pa.monto ELSE 0 END), 0) as tarjetas,
        COALESCE(SUM(CASE WHEN pa.metodo_pago IN ('YAPE', 'PLIN') THEN pa.monto ELSE 0 END), 0) as digitales
    FROM pedidos p
    JOIN sedes s ON s.id = p.sede_origen_id
    LEFT JOIN pagos pa ON pa.pedido_id = p.id AND pa.estado = 'COMPLETADO'
    WHERE p.estado = 'PAGADO'
      AND DATE(p.hora_creacion) BETWEEN p_fecha_inicio AND p_fecha_fin
      AND (p_sede_id IS NULL OR p.sede_origen_id = p_sede_id)
    GROUP BY DATE(p.hora_creacion), s.id, s.nombre
    ORDER BY fecha DESC, sede_nombre;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION reporte_ventas_periodo IS 'Reporte de ventas diarias por sede con desglose por método de pago';

-- ═══════════════════════════════════════════════════════════════════════════
-- 7. REPORTE DE VENTAS POR MOZO
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION reporte_ventas_mozo(
    p_fecha_inicio DATE,
    p_fecha_fin DATE,
    p_sede_id UUID DEFAULT NULL
)
RETURNS TABLE (
    mozo_nombre VARCHAR,
    sede_nombre VARCHAR,
    pedidos_atendidos BIGINT,
    total_vendido DECIMAL,
    ticket_promedio DECIMAL,
    propinas DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.nombre_completo as mozo_nombre,
        s.nombre as sede_nombre,
        COUNT(*) as pedidos_atendidos,
        COALESCE(SUM(p.total), 0) as total_vendido,
        COALESCE(AVG(p.total), 0) as ticket_promedio,
        COALESCE(SUM(pa.propina), 0) as propinas
    FROM pedidos p
    JOIN usuarios u ON u.id = p.mozo_id
    JOIN sedes s ON s.id = u.sede_id
    LEFT JOIN pagos pa ON pa.pedido_id = p.id AND pa.estado = 'COMPLETADO'
    WHERE p.estado = 'PAGADO'
      AND DATE(p.hora_creacion) BETWEEN p_fecha_inicio AND p_fecha_fin
      AND (p_sede_id IS NULL OR p.sede_origen_id = p_sede_id)
    GROUP BY u.id, u.nombre_completo, s.nombre
    ORDER BY total_vendido DESC;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION reporte_ventas_mozo IS 'Ranking de ventas por mozo';

-- ═══════════════════════════════════════════════════════════════════════════
-- 8. PLATOS MÁS VENDIDOS
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION platos_mas_vendidos(
    p_fecha_inicio DATE,
    p_fecha_fin DATE,
    p_limite INT DEFAULT 20
)
RETURNS TABLE (
    producto_nombre VARCHAR,
    categoria VARCHAR,
    cantidad_vendida BIGINT,
    total_ingresos DECIMAL,
    veces_pedido BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        pd.producto_nombre,
        p.categoria::VARCHAR,
        SUM(pd.cantidad) as cantidad_vendida,
        SUM(pd.subtotal) as total_ingresos,
        COUNT(DISTINCT pd.pedido_id) as veces_pedido
    FROM pedido_detalles pd
    JOIN pedidos p2 ON p2.id = pd.pedido_id
    JOIN productos p ON p.id = pd.producto_id
    WHERE p2.estado = 'PAGADO'
      AND pd.anulado = FALSE
      AND DATE(p2.hora_creacion) BETWEEN p_fecha_inicio AND p_fecha_fin
    GROUP BY pd.producto_id, pd.producto_nombre, p.categoria
    ORDER BY cantidad_vendida DESC
    LIMIT p_limite;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION platos_mas_vendidos IS 'Top productos más vendidos en un período';

-- ═══════════════════════════════════════════════════════════════════════════
-- 9. ANÁLISIS POR DÍA DE SEMANA
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION analisis_dias_semana(
    p_fecha_inicio DATE,
    p_fecha_fin DATE
)
RETURNS TABLE (
    dia_semana INT,
    nombre_dia VARCHAR,
    total_pedidos BIGINT,
    total_ventas DECIMAL,
    ticket_promedio DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        EXTRACT(DOW FROM p.hora_creacion)::INT as dia_semana,
        CASE EXTRACT(DOW FROM p.hora_creacion)::INT
            WHEN 0 THEN 'Domingo'
            WHEN 1 THEN 'Lunes'
            WHEN 2 THEN 'Martes'
            WHEN 3 THEN 'Miércoles'
            WHEN 4 THEN 'Jueves'
            WHEN 5 THEN 'Viernes'
            WHEN 6 THEN 'Sábado'
        END::VARCHAR as nombre_dia,
        COUNT(*) as total_pedidos,
        COALESCE(SUM(p.total), 0) as total_ventas,
        COALESCE(AVG(p.total), 0) as ticket_promedio
    FROM pedidos p
    WHERE p.estado = 'PAGADO'
      AND DATE(p.hora_creacion) BETWEEN p_fecha_inicio AND p_fecha_fin
    GROUP BY EXTRACT(DOW FROM p.hora_creacion)
    ORDER BY total_ventas DESC;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION analisis_dias_semana IS 'Análisis de ventas por día de semana';

-- ═══════════════════════════════════════════════════════════════════════════
-- 10. KARDEX DE VENTAS (MOVIMIENTO DETALLADO)
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION kardex_ventas(
    p_fecha_inicio DATE,
    p_fecha_fin DATE,
    p_sede_id UUID DEFAULT NULL
)
RETURNS TABLE (
    codigo VARCHAR,
    hora_creacion TIMESTAMP,
    sede_nombre VARCHAR,
    mozo_nombre VARCHAR,
    tipo_pedido VARCHAR,
    estado VARCHAR,
    subtotal DECIMAL,
    descuento DECIMAL,
    total DECIMAL,
    metodo_pago VARCHAR,
    detalle_items TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.codigo,
        p.hora_creacion,
        s.nombre as sede_nombre,
        u.nombre_completo as mozo_nombre,
        p.tipo::VARCHAR as tipo_pedido,
        p.estado::VARCHAR,
        p.subtotal,
        p.descuento,
        p.total,
        STRING_AGG(DISTINCT pa.metodo_pago::VARCHAR, ', ') as metodo_pago,
        STRING_AGG(
            pd.cantidad || 'x ' || pd.producto_nombre,
            ', '
            ORDER BY pd.producto_nombre
        ) as detalle_items
    FROM pedidos p
    JOIN sedes s ON s.id = p.sede_origen_id
    JOIN usuarios u ON u.id = p.mozo_id
    JOIN pedido_detalles pd ON pd.pedido_id = p.id AND pd.anulado = FALSE
    LEFT JOIN pagos pa ON pa.pedido_id = p.id AND pa.estado = 'COMPLETADO'
    WHERE DATE(p.hora_creacion) BETWEEN p_fecha_inicio AND p_fecha_fin
      AND (p_sede_id IS NULL OR p.sede_origen_id = p_sede_id)
    GROUP BY p.id, s.nombre, u.nombre_completo
    ORDER BY p.hora_creacion DESC;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION kardex_ventas IS 'Movimiento detallado de todos los pedidos';

-- ═══════════════════════════════════════════════════════════════════════════
-- 11. ESTADO DE CAJA
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION estado_caja(p_caja_sesion_id UUID)
RETURNS TABLE (
    total_ventas DECIMAL,
    total_efectivo DECIMAL,
    total_tarjetas DECIMAL,
    total_digitales DECIMAL,
    total_entradas DECIMAL,
    total_salidas DECIMAL,
    saldo_esperado DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COALESCE(SUM(pa.monto), 0) as total_ventas,
        COALESCE(SUM(CASE WHEN pa.metodo_pago = 'EFECTIVO' THEN pa.monto ELSE 0 END), 0) as total_efectivo,
        COALESCE(SUM(CASE WHEN pa.metodo_pago IN ('TARJETA_CREDITO', 'TARJETA_DEBITO') THEN pa.monto ELSE 0 END), 0) as total_tarjetas,
        COALESCE(SUM(CASE WHEN pa.metodo_pago IN ('YAPE', 'PLIN') THEN pa.monto ELSE 0 END), 0) as total_digitales,
        COALESCE(SUM(CASE WHEN mc.tipo = 'ENTRADA' THEN mc.monto ELSE 0 END), 0) as total_entradas,
        COALESCE(SUM(CASE WHEN mc.tipo = 'SALIDA' THEN mc.monto ELSE 0 END), 0) as total_salidas,
        cs.monto_apertura + 
            COALESCE(SUM(CASE WHEN pa.metodo_pago = 'EFECTIVO' THEN pa.monto ELSE 0 END), 0) +
            COALESCE(SUM(CASE WHEN mc.tipo = 'ENTRADA' THEN mc.monto ELSE 0 END), 0) -
            COALESCE(SUM(CASE WHEN mc.tipo = 'SALIDA' THEN mc.monto ELSE 0 END), 0) as saldo_esperado
    FROM caja_sesiones cs
    LEFT JOIN pagos pa ON pa.caja_sesion_id = cs.id AND pa.estado = 'COMPLETADO'
    LEFT JOIN movimientos_caja mc ON mc.caja_sesion_id = cs.id
    WHERE cs.id = p_caja_sesion_id
    GROUP BY cs.id, cs.monto_apertura;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION estado_caja IS 'Calcula el estado actual de una caja (ventas, entradas, salidas)';

-- ═══════════════════════════════════════════════════════════════════════════
-- 12. ITEMS PENDIENTES DE COCINA
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION items_pendientes_cocina(p_sede_cocina_id UUID)
RETURNS TABLE (
    detalle_id UUID,
    pedido_codigo VARCHAR,
    pedido_tipo VARCHAR,
    mesa_numero VARCHAR,
    producto_nombre VARCHAR,
    cantidad INT,
    notas TEXT,
    estado_cocina VARCHAR,
    minutos_espera NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        pd.id as detalle_id,
        p.codigo as pedido_codigo,
        p.tipo::VARCHAR as pedido_tipo,
        m.numero as mesa_numero,
        pd.producto_nombre,
        pd.cantidad,
        pd.notas,
        pd.estado_cocina::VARCHAR,
        EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - pd.hora_envio_cocina))/60 as minutos_espera
    FROM pedido_detalles pd
    JOIN pedidos p ON p.id = pd.pedido_id
    LEFT JOIN mesas m ON m.id = p.mesa_id
    WHERE pd.sede_cocina_id = p_sede_cocina_id
      AND pd.estado_cocina IN ('ENVIADO', 'MARCHANDO')
      AND pd.anulado = FALSE
    ORDER BY pd.hora_envio_cocina;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION items_pendientes_cocina IS 'Items que están en cola de preparación para una sede cocina';

-- ═══════════════════════════════════════════════════════════════════════════
-- 13. CLONAR PLANTILLA A MENÚ
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION clonar_plantilla_a_menu(
    p_plantilla_id UUID,
    p_sede_id UUID,
    p_fecha_inicio DATE,
    p_fecha_fin DATE,
    p_creado_por UUID
)
RETURNS UUID AS $$
DECLARE
    v_menu_id UUID;
    v_plantilla_nombre VARCHAR;
BEGIN
    -- Obtener nombre de la plantilla
    SELECT nombre INTO v_plantilla_nombre
    FROM menu_plantillas WHERE id = p_plantilla_id;
    
    -- Crear el menú
    INSERT INTO menus (
        id, sede_id, plantilla_id, nombre, fecha_inicio, fecha_fin,
        hora_inicio, hora_fin, tipo, estado, es_default, creado_por
    ) VALUES (
        uuid_generate_v4(),
        p_sede_id,
        p_plantilla_id,
        v_plantilla_nombre || ' ' || TO_CHAR(p_fecha_inicio, 'DD/MM'),
        p_fecha_inicio,
        p_fecha_fin,
        '00:00',
        '23:59',
        'DIARIO',
        'ACTIVO',
        FALSE,
        p_creado_por
    ) RETURNING id INTO v_menu_id;
    
    -- Copiar items de la plantilla
    INSERT INTO menu_items (
        id, menu_id, producto_id, precio_especial, disponible, orden_visual, seccion
    )
    SELECT 
        uuid_generate_v4(),
        v_menu_id,
        mpi.producto_id,
        NULL, -- Usar precio base por defecto
        TRUE,
        mpi.orden_visual,
        mpi.seccion
    FROM menu_plantilla_items mpi
    WHERE mpi.plantilla_id = p_plantilla_id;
    
    RETURN v_menu_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION clonar_plantilla_a_menu IS 'Crea un menú a partir de una plantilla';
