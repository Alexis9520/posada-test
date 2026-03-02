CREATE TABLE print_jobs (
    id UUID PRIMARY KEY,
    pedido_id UUID NOT NULL REFERENCES pedidos(id),
    sede_id UUID NOT NULL REFERENCES sedes(id),
    tipo_documento VARCHAR(30) NOT NULL CHECK (tipo_documento IN ('COMANDA_COCINA', 'PRECUENTA', 'TICKET_VENTA')),
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'IMPRESO', 'ERROR')),
    lineas_contenido TEXT NOT NULL,
    item_ids_csv TEXT,
    error_mensaje TEXT,
    confirmado_en TIMESTAMP,
    intentos INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_print_jobs_pedido ON print_jobs(pedido_id);
CREATE INDEX idx_print_jobs_sede ON print_jobs(sede_id);
CREATE INDEX idx_print_jobs_estado ON print_jobs(estado);
