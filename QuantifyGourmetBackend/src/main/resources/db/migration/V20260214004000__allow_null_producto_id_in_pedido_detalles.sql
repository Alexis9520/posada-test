-- Permite items improvisados en pedidos sin referencia directa a productos
-- El backend ya soporta es_improvisado=true con producto_id NULL

ALTER TABLE pedido_detalles
    ALTER COLUMN producto_id DROP NOT NULL;
