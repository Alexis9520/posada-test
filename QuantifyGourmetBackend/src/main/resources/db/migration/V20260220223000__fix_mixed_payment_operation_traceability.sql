-- Alinea trazabilidad de cobro parcial/mixo por operacion de pago

ALTER TABLE pagos
    ADD COLUMN IF NOT EXISTS operacion_pago_id UUID;

UPDATE pagos
SET operacion_pago_id = id
WHERE operacion_pago_id IS NULL;

ALTER TABLE pagos
    ALTER COLUMN operacion_pago_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_pagos_operacion_pago_id ON pagos(operacion_pago_id);

ALTER TABLE pago_detalle_items
    ADD COLUMN IF NOT EXISTS operacion_pago_id UUID;

UPDATE pago_detalle_items pdi
SET operacion_pago_id = (
    SELECT p.operacion_pago_id
    FROM pagos p
    WHERE p.id = pdi.pago_id
)
WHERE operacion_pago_id IS NULL;

ALTER TABLE pago_detalle_items
    ALTER COLUMN operacion_pago_id SET NOT NULL;

ALTER TABLE pago_detalle_items
    ALTER COLUMN pago_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_pago_detalle_items_operacion_pago ON pago_detalle_items(operacion_pago_id);
