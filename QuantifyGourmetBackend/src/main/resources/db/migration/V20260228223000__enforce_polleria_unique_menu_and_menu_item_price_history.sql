-- Reglas POLLERIA:
-- 1) Un solo menu por sede POLLERIA.
-- 2) Siempre ACTIVO (sin ciclos de publicar/finalizar/eliminar).
-- 3) Auditoria de cambios de precio especial en menu_items.

-- =====================================================
-- A. Auditoria de precios especiales por item de menu
-- =====================================================

CREATE TABLE IF NOT EXISTS historico_precios_menu_items (
    id UUID PRIMARY KEY,
    menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    precio_especial_anterior DECIMAL(10, 2),
    precio_especial_nuevo DECIMAL(10, 2),
    motivo_cambio VARCHAR(255),
    usuario_id UUID REFERENCES usuarios(id),
    fecha_cambio TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_hpmi_menu_item ON historico_precios_menu_items(menu_item_id);
CREATE INDEX IF NOT EXISTS idx_hpmi_fecha ON historico_precios_menu_items(fecha_cambio);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_hpmi_updated_at') THEN
        CREATE TRIGGER update_hpmi_updated_at
            BEFORE UPDATE ON historico_precios_menu_items
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

-- =====================================================
-- B. Normalizacion de menús POLLERIA (solo entorno dev)
-- =====================================================

WITH ranked AS (
    SELECT
        m.id,
        ROW_NUMBER() OVER (
            PARTITION BY m.sede_id
            ORDER BY
                CASE WHEN m.estado = 'ACTIVO' THEN 0 ELSE 1 END,
                m.updated_at DESC,
                m.created_at DESC,
                m.id DESC
        ) AS rn
    FROM menus m
    INNER JOIN sedes s ON s.id = m.sede_id
    WHERE s.tipo = 'POLLERIA'
),
to_delete AS (
    SELECT id FROM ranked WHERE rn > 1
)
DELETE FROM menus m
USING to_delete d
WHERE m.id = d.id;

UPDATE menus m
SET
    estado = 'ACTIVO',
    fecha_fin = NULL,
    hora_inicio = TIME '00:00',
    hora_fin = TIME '23:59',
    tipo = 'PERMANENTE',
    es_default = TRUE
FROM sedes s
WHERE m.sede_id = s.id
  AND s.tipo = 'POLLERIA';

-- =====================================================
-- C. Trigger de enforcement para POLLERIA
-- =====================================================

CREATE OR REPLACE FUNCTION enforce_polleria_menu_rules()
RETURNS TRIGGER AS $$
DECLARE
    v_tipo_sede VARCHAR(20);
BEGIN
    IF TG_OP = 'DELETE' THEN
        SELECT tipo INTO v_tipo_sede FROM sedes WHERE id = OLD.sede_id;

        IF v_tipo_sede = 'POLLERIA' THEN
            RAISE EXCEPTION 'No se puede eliminar el menu unico de una sede POLLERIA';
        END IF;

        RETURN OLD;
    END IF;

    SELECT tipo INTO v_tipo_sede FROM sedes WHERE id = NEW.sede_id;

    IF v_tipo_sede = 'POLLERIA' THEN
        IF NEW.estado <> 'ACTIVO' THEN
            RAISE EXCEPTION 'El menu de una sede POLLERIA debe permanecer siempre ACTIVO';
        END IF;

        IF EXISTS (
            SELECT 1
            FROM menus m
            WHERE m.sede_id = NEW.sede_id
              AND m.id <> NEW.id
        ) THEN
            RAISE EXCEPTION 'La sede POLLERIA solo puede tener un menu';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_polleria_menu_rules ON menus;

CREATE TRIGGER trg_enforce_polleria_menu_rules
    BEFORE INSERT OR UPDATE OR DELETE ON menus
    FOR EACH ROW
    EXECUTE FUNCTION enforce_polleria_menu_rules();
