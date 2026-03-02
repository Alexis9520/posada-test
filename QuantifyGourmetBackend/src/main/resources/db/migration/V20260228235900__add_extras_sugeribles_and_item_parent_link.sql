-- Soporte de extras sugeribles para pedidos LLEVAR/DELIVERY

ALTER TABLE productos
    ADD COLUMN IF NOT EXISTS es_extra_sugerible BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE pedido_detalles
    ADD COLUMN IF NOT EXISTS item_padre_id UUID;

ALTER TABLE pedido_detalles
    DROP CONSTRAINT IF EXISTS fk_pedido_detalles_item_padre;

ALTER TABLE pedido_detalles
    ADD CONSTRAINT fk_pedido_detalles_item_padre
    FOREIGN KEY (item_padre_id) REFERENCES pedido_detalles(id);

CREATE INDEX IF NOT EXISTS idx_pedido_detalles_item_padre_id
    ON pedido_detalles(item_padre_id);
