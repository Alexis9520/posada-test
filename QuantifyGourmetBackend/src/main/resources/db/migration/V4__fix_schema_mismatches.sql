-- ═══════════════════════════════════════════════════════
-- V4: CORRECCIÓN DE DESAJUSTES ENTRE ENTIDADES Y ESQUEMA
-- ═══════════════════════════════════════════════════════

-- 1. Auditoría y logs: agregar updated_at
ALTER TABLE auditoria_cambios ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE historico_precios_productos ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- 2. Mesas: Campos para layout visual (Canvas)
ALTER TABLE mesas ADD COLUMN IF NOT EXISTS pos_x DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE mesas ADD COLUMN IF NOT EXISTS pos_y DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE mesas ADD COLUMN IF NOT EXISTS rotation DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE mesas ADD COLUMN IF NOT EXISTS width DOUBLE PRECISION NOT NULL DEFAULT 100;
ALTER TABLE mesas ADD COLUMN IF NOT EXISTS height DOUBLE PRECISION NOT NULL DEFAULT 100;
ALTER TABLE mesas ADD COLUMN IF NOT EXISTS forma VARCHAR(20) NOT NULL DEFAULT 'CUADRADA';

-- 3. Usuarios: Ajuste de nombres y eliminación de campos redundantes
-- Eliminamos nombre_completo y username (usamos DNI)
ALTER TABLE usuarios DROP COLUMN IF EXISTS username;
ALTER TABLE usuarios DROP COLUMN IF EXISTS nombre_completo;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS nombres VARCHAR(100) NOT NULL DEFAULT '';
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS apellidos VARCHAR(100) NOT NULL DEFAULT '';
ALTER TABLE usuarios DROP COLUMN IF EXISTS permisos_extra;

-- 4. Productos: Actualizar constraint de categorías
ALTER TABLE productos DROP CONSTRAINT IF EXISTS productos_categoria_check;
ALTER TABLE productos ADD CONSTRAINT productos_categoria_check 
    CHECK (categoria IN ('SEGUNDOS', 'SOPAS', 'LICORES', 'REFRESCOS', 'COMBOS', 'POLLOS', 'PARRILLAS', 'CHAUFAS', 'GASEOSAS', 'MATES', 'ENTRADAS', 'BEBIDAS', 'POSTRES'));

-- 5. Pedido Detalles: Agregar tipo de consumo
ALTER TABLE pedido_detalles ADD COLUMN IF NOT EXISTS tipo VARCHAR(20) NOT NULL DEFAULT 'MESA' CHECK (tipo IN ('MESA', 'LLEVAR', 'DELIVERY'));

-- 6. Triggers: Asegurar que las nuevas columnas updated_at funcionen
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_auditoria_cambios_updated_at') THEN
        CREATE TRIGGER update_auditoria_cambios_updated_at BEFORE UPDATE ON auditoria_cambios
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_hpp_updated_at') THEN
        CREATE TRIGGER update_hpp_updated_at BEFORE UPDATE ON historico_precios_productos
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;
