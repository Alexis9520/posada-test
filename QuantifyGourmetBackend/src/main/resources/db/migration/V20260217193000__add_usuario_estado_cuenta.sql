ALTER TABLE usuarios
    ADD COLUMN estado_cuenta VARCHAR(20);

ALTER TABLE usuarios
    ADD COLUMN estado_motivo VARCHAR(255);

ALTER TABLE usuarios
    ADD COLUMN estado_actualizado_at TIMESTAMP;

ALTER TABLE usuarios
    ADD COLUMN estado_actualizado_por UUID REFERENCES usuarios(id);

UPDATE usuarios
SET estado_cuenta = CASE
    WHEN activo = TRUE THEN 'ACTIVO'
    ELSE 'INACTIVO'
END;

ALTER TABLE usuarios
    ALTER COLUMN estado_cuenta SET NOT NULL;

ALTER TABLE usuarios
    ALTER COLUMN estado_cuenta SET DEFAULT 'ACTIVO';

ALTER TABLE usuarios
    ADD CONSTRAINT chk_usuarios_estado_cuenta
        CHECK (estado_cuenta IN ('ACTIVO', 'SUSPENDIDO', 'INACTIVO'));

CREATE INDEX idx_usuarios_estado_cuenta ON usuarios(estado_cuenta);
