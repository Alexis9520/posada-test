-- Limpia configuraciones invalidas existentes
UPDATE productos
SET es_extra_sugerible = FALSE
WHERE es_extra_sugerible = TRUE
  AND categoria <> 'EXTRAS';

-- Garantiza consistencia a futuro
ALTER TABLE productos
    DROP CONSTRAINT IF EXISTS productos_extra_sugerible_categoria_check;

ALTER TABLE productos
    ADD CONSTRAINT productos_extra_sugerible_categoria_check
    CHECK (NOT es_extra_sugerible OR categoria = 'EXTRAS');
