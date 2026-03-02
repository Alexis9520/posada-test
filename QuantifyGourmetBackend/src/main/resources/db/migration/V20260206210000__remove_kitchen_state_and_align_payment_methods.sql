-- Ajusta estados/metodos al flujo simplificado y elimina estado de cocina por item

-- 1) pedidos.estado: solo PENDIENTE, ENTREGADO, PAGADO, ANULADO
DO $$
DECLARE
    constraint_name TEXT;
BEGIN
    SELECT c.conname
    INTO constraint_name
    FROM pg_constraint c
    WHERE c.conrelid = 'pedidos'::regclass
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%estado%';

    IF constraint_name IS NOT NULL THEN
        EXECUTE format('ALTER TABLE pedidos DROP CONSTRAINT %I', constraint_name);
    END IF;
END $$;

ALTER TABLE pedidos
    ADD CONSTRAINT pedidos_estado_check
    CHECK (estado IN ('PENDIENTE', 'ENTREGADO', 'PAGADO', 'ANULADO'));

-- 2) pagos.metodo_pago: solo EFECTIVO, YAPE, PLIN, PAGO_CONTRA_ENTREGA
DO $$
DECLARE
    constraint_name TEXT;
BEGIN
    SELECT c.conname
    INTO constraint_name
    FROM pg_constraint c
    WHERE c.conrelid = 'pagos'::regclass
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%metodo_pago%';

    IF constraint_name IS NOT NULL THEN
        EXECUTE format('ALTER TABLE pagos DROP CONSTRAINT %I', constraint_name);
    END IF;
END $$;

ALTER TABLE pagos
    ADD CONSTRAINT pagos_metodo_pago_check
    CHECK (metodo_pago IN ('EFECTIVO', 'YAPE', 'PLIN', 'PAGO_CONTRA_ENTREGA'));

-- 3) quitar estado de cocina por item
DROP INDEX IF EXISTS idx_pd_estado_cocina;
ALTER TABLE pedido_detalles DROP COLUMN IF EXISTS estado_cocina;

-- 4) eliminar funcion SQL que dependia de estado_cocina
DROP FUNCTION IF EXISTS items_pendientes_cocina(UUID);
