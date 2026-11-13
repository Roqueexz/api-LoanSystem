-- Migração aditiva: preserva usuários e contagens existentes.
CREATE TABLE IF NOT EXISTS cofre_atividade (
    id BIGSERIAL PRIMARY KEY,
    id_usuario INT NOT NULL REFERENCES usuario(id_usuario) ON DELETE CASCADE,
    tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'saida')),
    itens JSONB NOT NULL,
    total_centavos BIGINT NOT NULL CHECK (total_centavos > 0),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- A API usa conexão PostgreSQL privilegiada e JWT próprio; a Data API não deve expor esta tabela.
ALTER TABLE cofre_atividade ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_cofre_atividade_usuario_data ON cofre_atividade (id_usuario, criado_em DESC, id DESC);
