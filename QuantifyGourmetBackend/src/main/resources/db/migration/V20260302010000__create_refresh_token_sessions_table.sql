CREATE TABLE IF NOT EXISTS refresh_token_sessions (
    id UUID PRIMARY KEY,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    usuario_id UUID NOT NULL,
    token_jti UUID NOT NULL,
    token_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    revoked_at TIMESTAMP NULL,
    replaced_by_token_jti UUID NULL,
    last_used_at TIMESTAMP NULL,
    created_by_ip VARCHAR(64) NULL,
    user_agent VARCHAR(512) NULL,
    CONSTRAINT fk_refresh_token_sessions_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE,
    CONSTRAINT uk_refresh_token_sessions_token_jti UNIQUE (token_jti)
);

CREATE INDEX IF NOT EXISTS idx_refresh_token_sessions_usuario_id
    ON refresh_token_sessions (usuario_id);

CREATE INDEX IF NOT EXISTS idx_refresh_token_sessions_expires_at
    ON refresh_token_sessions (expires_at);

CREATE INDEX IF NOT EXISTS idx_refresh_token_sessions_revoked_at
    ON refresh_token_sessions (revoked_at);
