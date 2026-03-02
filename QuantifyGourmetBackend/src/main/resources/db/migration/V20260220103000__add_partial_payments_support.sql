-- Soporte de pagos parciales por item/cantidad en pedidos

ALTER TABLE pedido_detalles
    ADD COLUMN IF NOT EXISTS cantidad_pagada INTEGER NOT NULL DEFAULT 0;

ALTER TABLE pedido_detalles
    DROP CONSTRAINT IF EXISTS pedido_detalles_cantidad_pagada_check;

ALTER TABLE pedido_detalles
    ADD CONSTRAINT pedido_detalles_cantidad_pagada_check
    CHECK (cantidad_pagada >= 0 AND cantidad_pagada <= cantidad);

CREATE TABLE IF NOT EXISTS pago_detalle_items (
    id UUID PRIMARY KEY,
    pago_id UUID NOT NULL REFERENCES pagos(id),
    pedido_detalle_id UUID NOT NULL REFERENCES pedido_detalles(id),
    cantidad INTEGER NOT NULL CHECK (cantidad > 0),
    monto NUMERIC(10,2) NOT NULL CHECK (monto >= 0),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pago_detalle_items_pago ON pago_detalle_items(pago_id);
CREATE INDEX IF NOT EXISTS idx_pago_detalle_items_pedido_detalle ON pago_detalle_items(pedido_detalle_id);
