-- 007_auditoria_2027_01_01.sql — correções da auditoria de 2027-01-01.
-- Idempotente: pode rodar mais de uma vez.

-- Aluguel de álbum insere uma linha por faixa com o mesmo payment_ref:
-- o índice único só em payment_ref (005) quebrava a 2ª faixa.
DROP INDEX IF EXISTS rentals_payment_ref_uidx;
CREATE UNIQUE INDEX IF NOT EXISTS rentals_payment_ref_track_uidx
  ON rentals (payment_ref, track_id) WHERE payment_ref IS NOT NULL;

-- Pedido da loja idempotente por pagamento.
CREATE UNIQUE INDEX IF NOT EXISTS orders_payment_ref_uidx
  ON orders (payment_ref) WHERE payment_ref IS NOT NULL;

-- Capas de playlist/favoritos (código remoto já lê estas colunas/tabela).
ALTER TABLE playlists ADD COLUMN IF NOT EXISTS cover_key text;
ALTER TABLE playlists ADD COLUMN IF NOT EXISTS cover_url text;
ALTER TABLE playlists ADD COLUMN IF NOT EXISTS cover_source text;
CREATE TABLE IF NOT EXISTS favorites_covers (
  user_id      text PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  cover_key    text,
  cover_url    text,
  cover_source text CHECK (cover_source IN ('r2', 'url')) DEFAULT NULL,
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- Álbuns duplicados vazios criados pela sincronização antiga.
DELETE FROM albums a USING albums b
 WHERE lower(a.title) = lower(b.title) AND a.id > b.id
   AND NOT EXISTS (SELECT 1 FROM tracks t WHERE t.album_id = a.id);
