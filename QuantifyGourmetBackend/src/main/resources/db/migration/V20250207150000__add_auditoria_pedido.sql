-- V20250207150000__add_auditoria_pedido.sql
-- Agrega campos de auditoría para tracking de creación y modificación de pedidos

ALTER TABLE pedidos 
    ADD COLUMN creado_por UUID REFERENCES usuarios(id),
    ADD COLUMN modificado_por UUID REFERENCES usuarios(id),
    ADD COLUMN modificado_en TIMESTAMP;

-- Crear índices para optimizar consultas de auditoría
CREATE INDEX idx_pedidos_creado_por ON pedidos(creado_por);
CREATE INDEX idx_pedidos_modificado_por ON pedidos(modificado_por);
