-- ============================================================================
-- JOSEPH MATTHOS MUSIC — Schema PostgreSQL v1 (referência para a Fase 2)
-- ----------------------------------------------------------------------------
-- Portável: roda no Neon e no Supabase (PostgreSQL puro, sem extensões).
-- Convenções:
--   * Valores monetários em centavos (INTEGER) para evitar erros de ponto flutuante.
--   * Todo timestamp é timestamptz (UTC). O fuso é aplicado apenas na exibição.
--   * A validade de aluguéis e assinaturas é SEMPRE calculada no servidor,
--     nunca pelo relógio do navegador (regra da seção 22 da auditoria).
--   * `legacy_id` preserva os IDs atuais do mockData.js para a migração.
--   * Áudio permanece no Cloudflare R2 (chave do objeto em `audio_key`);
--     o banco nunca guarda o arquivo, apenas a referência e as permissões.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Usuários e sessões
--    "Visitante" não é registrado (navega sem conta). "Assinante" é qualquer
--    users.role = 'user' com assinatura ativa em `subscriptions`. Admin é role.
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email         TEXT NOT NULL,
    password_hash TEXT,                      -- NULL enquanto o login for OAuth/demo
    display_name  TEXT,
    role          TEXT NOT NULL DEFAULT 'user'
                  CHECK (role IN ('user', 'admin')),
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_lower_idx ON users (lower(email));

CREATE TABLE sessions (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,          -- hash SHA-256 do token; token puro nunca é salvo
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    ip         TEXT,
    user_agent TEXT
);
CREATE INDEX sessions_user_idx ON sessions (user_id);
CREATE INDEX sessions_expires_idx ON sessions (expires_at);

-- ----------------------------------------------------------------------------
-- 2. Catálogo (espelho do mockData.js atual)
-- ----------------------------------------------------------------------------
CREATE TABLE albums (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    legacy_id  BIGINT UNIQUE,                 -- id atual do mockData (ex.: 14, 15, 27...)
    slug       TEXT NOT NULL UNIQUE,
    title      TEXT NOT NULL,
    year       INTEGER,
    cover_key  TEXT,                          -- chave do objeto no R2 (assets/img/...)
    featured   BOOLEAN NOT NULL DEFAULT false,
    published  BOOLEAN NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tracks (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    legacy_id   BIGINT UNIQUE,
    album_id    BIGINT REFERENCES albums(id) ON DELETE SET NULL,
    title       TEXT NOT NULL,
    position    INTEGER NOT NULL DEFAULT 0,
    duration_s  INTEGER NOT NULL DEFAULT 0 CHECK (duration_s >= 0),
    plays       BIGINT NOT NULL DEFAULT 0,    -- contador consolidado; eventos em play_events
    featured    BOOLEAN NOT NULL DEFAULT false,
    published   BOOLEAN NOT NULL DEFAULT true,
    audio_key   TEXT,                         -- NULL = sem MP3 (a faixa fica em modo simulado)
    preview_key TEXT,                         -- opcional: trecho de prévia para visitantes
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tracks_album_idx ON tracks (album_id);
CREATE INDEX tracks_published_idx ON tracks (published) WHERE published;

-- ----------------------------------------------------------------------------
-- 3. Assinaturas (acesso contínuo, renovável)
-- ----------------------------------------------------------------------------
CREATE TABLE subscriptions (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id               BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan                  TEXT NOT NULL,     -- ex.: 'mensal', 'anual'
    status                TEXT NOT NULL DEFAULT 'active'
                          CHECK (status IN ('active', 'past_due', 'canceled', 'expired')),
    provider              TEXT,              -- ex.: 'stripe', 'mercadopago'
    provider_ref          TEXT UNIQUE,       -- id da assinatura no gateway
    current_period_start  timestamptz NOT NULL DEFAULT now(),
    current_period_end    timestamptz NOT NULL,
    cancel_at_period_end  BOOLEAN NOT NULL DEFAULT false,
    created_at            timestamptz NOT NULL DEFAULT now(),
    updated_at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX subscriptions_user_idx ON subscriptions (user_id);
CREATE INDEX subscriptions_active_idx ON subscriptions (status, current_period_end);

-- ----------------------------------------------------------------------------
-- 4. Pedidos (pagos via webhook; cobrem assinatura, aluguel, licença e produto)
-- ----------------------------------------------------------------------------
CREATE TABLE orders (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          BIGINT REFERENCES users(id) ON DELETE SET NULL,
    type             TEXT NOT NULL
                     CHECK (type IN ('subscription', 'rental', 'license', 'product')),
    status           TEXT NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending', 'paid', 'failed', 'refunded', 'canceled')),
    amount_cents     INTEGER NOT NULL CHECK (amount_cents >= 0),
    currency         TEXT NOT NULL DEFAULT 'BRL',
    provider         TEXT,
    provider_ref     TEXT UNIQUE,           -- id do pagamento no gateway
    created_at       timestamptz NOT NULL DEFAULT now(),
    updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_user_idx ON orders (user_id);
CREATE INDEX orders_status_idx ON orders (status);

-- ----------------------------------------------------------------------------
-- 5. Aluguéis (tabela PRÓPRIA, independente das assinaturas — seção 22)
--    Modalidades: 24h / 48h / 72h (3 dias) / 120h (5 dias) / 240h (10 dias) / 360h (15 dias)
--    `expires_at` é gravado pelo SERVIDOR na confirmação do pagamento:
--      UPDATE orders SET status='paid' ...
--      INSERT INTO rentals (..., expires_at = now() + make_interval(hours => duration_hours));
--    O bloqueio é feito comparando expires_at com now() do banco, nunca do navegador.
-- ----------------------------------------------------------------------------
CREATE TABLE rentals (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    track_id        BIGINT REFERENCES tracks(id) ON DELETE CASCADE,
    album_id        BIGINT REFERENCES albums(id) ON DELETE CASCADE,
    order_id        UUID REFERENCES orders(id) ON DELETE SET NULL,
    duration_hours  INTEGER NOT NULL
                    CHECK (duration_hours IN (24, 48, 72, 120, 240, 360)),
    starts_at       timestamptz NOT NULL DEFAULT now(),
    expires_at      timestamptz NOT NULL,
    created_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT rental_target_required CHECK (track_id IS NOT NULL OR album_id IS NOT NULL),
    CONSTRAINT rental_expiry_coherent CHECK (expires_at > starts_at)
);
CREATE INDEX rentals_user_active_idx ON rentals (user_id, expires_at);

-- ----------------------------------------------------------------------------
-- 6. Biblioteca e histórico do usuário
-- ----------------------------------------------------------------------------
CREATE TABLE favorites (
    user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    track_id   BIGINT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, track_id)
);

CREATE TABLE play_events (
    id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    track_id  BIGINT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
    user_id   BIGINT REFERENCES users(id) ON DELETE SET NULL,
    played_at timestamptz NOT NULL DEFAULT now(),
    counted   BOOLEAN NOT NULL DEFAULT false   -- true somente após 10 s contínuos (regra da Fase 1)
);
CREATE INDEX play_events_track_idx ON play_events (track_id, played_at);

-- ----------------------------------------------------------------------------
-- 7. Webhooks do gateway (idempotência + trilha de auditoria)
-- ----------------------------------------------------------------------------
CREATE TABLE webhook_events (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider          TEXT NOT NULL,
    provider_event_id TEXT NOT NULL,        -- id do evento no gateway
    event_type        TEXT NOT NULL,        -- ex.: 'payment.succeeded'
    payload           JSONB NOT NULL,
    received_at       timestamptz NOT NULL DEFAULT now(),
    processed_at      timestamptz,
    status            TEXT NOT NULL DEFAULT 'received'
                      CHECK (status IN ('received', 'processed', 'ignored', 'error')),
    UNIQUE (provider, provider_event_id)    -- reentrega do webhook não duplica efeito
);

CREATE TABLE admin_audit (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action     TEXT NOT NULL,               -- ex.: 'track.update', 'album.delete'
    entity     TEXT NOT NULL,
    entity_id  BIGINT,
    payload    JSONB,
    created_at timestamptz NOT NULL DEFAULT now()
);

COMMIT;

-- ============================================================================
-- Consulta de referência — autorização de streaming (usada pela API antes de
-- emitir qualquer URL assinada; regra da seção 21: sem verificação, sem URL):
--
--   -- O usuário $1 pode ouvir a faixa $2?
--   SELECT 1
--     FROM tracks t
--     LEFT JOIN rentals r
--            ON r.track_id = t.id AND r.user_id = $1 AND r.expires_at > now()
--     LEFT JOIN albums a ON a.id = t.album_id
--     LEFT JOIN rentals ra
--            ON ra.album_id = a.id AND ra.user_id = $1 AND ra.expires_at > now()
--     LEFT JOIN subscriptions s
--            ON s.user_id = $1 AND s.status = 'active' AND s.current_period_end > now()
--    WHERE t.id = $2
--      AND t.published
--      AND (   s.id IS NOT NULL      -- assinante ativo
--           OR r.id IS NOT NULL      -- aluguel de faixa válido
--           OR ra.id IS NOT NULL     -- aluguel de álbum válido
--           OR EXISTS (SELECT 1 FROM users u
--                       WHERE u.id = $1 AND u.role = 'admin'));
-- ============================================================================
