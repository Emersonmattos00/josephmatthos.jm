-- server/db/migrations/00X_favorites_cover.sql
-- Capa da coleção "Favoritos" — uma por usuário.
-- upload no R2 (cover_key, cover_source='r2') ou URL externa
-- (cover_url, cover_source='url'). Remover = zerar tudo.
CREATE TABLE IF NOT EXISTS favorites_covers (
  user_id      text PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  cover_key    text,
  cover_url    text,
  cover_source text CHECK (cover_source IN ('r2', 'url')) DEFAULT NULL,
  updated_at   timestamptz NOT NULL DEFAULT now()
);
