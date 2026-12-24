-- 005_auditoria_2026_12_24.sql — endurecimento do schema (auditoria 2026-12-24).
-- Migração ADITIVA e idempotente: pode rodar em banco novo (após a 001) ou
-- já existente. Não editar a 001 depois de aplicada — o run-migrations.mjs
-- confere checksum e aborta se o arquivo mudar.
-- Sem BEGIN/COMMIT próprios: o runner já envolve cada arquivo em transação.

-- ---------------------------------------------------------------------------
-- CHECKs de sanidade (valores negativos/absurdos barrados no banco)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'albums_release_year_chk') THEN
    ALTER TABLE albums ADD CONSTRAINT albums_release_year_chk
      CHECK (release_year IS NULL OR release_year BETWEEN 1900 AND 2100);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tracks_track_order_chk') THEN
    ALTER TABLE tracks ADD CONSTRAINT tracks_track_order_chk CHECK (track_order > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tracks_duration_chk') THEN
    ALTER TABLE tracks ADD CONSTRAINT tracks_duration_chk CHECK (duration_seconds >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tracks_plays_chk') THEN
    ALTER TABLE tracks ADD CONSTRAINT tracks_plays_chk CHECK (plays >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'playlist_tracks_position_chk') THEN
    ALTER TABLE playlist_tracks ADD CONSTRAINT playlist_tracks_position_chk CHECK (position > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_period_chk') THEN
    ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_period_chk
      CHECK (expires_at IS NULL OR starts_at IS NULL OR expires_at > starts_at);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_total_cents_chk') THEN
    ALTER TABLE orders ADD CONSTRAINT orders_total_cents_chk CHECK (total_cents >= 0);
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Índices de FK que faltavam (joins/cascatas sem varredura completa)
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_session_user          ON "session"("userId");
CREATE INDEX IF NOT EXISTS idx_account_user          ON "account"("userId");
CREATE INDEX IF NOT EXISTS idx_verification_ident    ON "verification"(identifier);
CREATE INDEX IF NOT EXISTS idx_rentals_track         ON rentals(track_id);
CREATE INDEX IF NOT EXISTS idx_playlist_tracks_track ON playlist_tracks(track_id);

-- ---------------------------------------------------------------------------
-- Idempotência de pagamento no banco (defesa em profundidade do webhook):
-- um payment_ref só pode gerar UMA assinatura/aluguel/pedido. O código já
-- usa advisory locks; o índice único é a última linha de defesa.
-- Se já existirem duplicados históricos, o índice NÃO é criado e um WARNING
-- é emitido — limpe os duplicados e rode esta migração de novo (--reset
-- reexecuta tudo; ou crie o índice manualmente com o comando abaixo).
-- Conferir duplicados:
--   SELECT payment_ref, COUNT(*) FROM subscriptions
--    WHERE payment_ref IS NOT NULL GROUP BY 1 HAVING COUNT(*) > 1;
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM subscriptions WHERE payment_ref IS NOT NULL
             GROUP BY payment_ref HAVING COUNT(*) > 1) THEN
    RAISE WARNING 'subscriptions: payment_ref duplicado existe — índice único NÃO criado. Limpe e recrie.';
  ELSE
    CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_payment_ref_uidx
      ON subscriptions(payment_ref) WHERE payment_ref IS NOT NULL;
  END IF;

  IF EXISTS (SELECT 1 FROM rentals WHERE payment_ref IS NOT NULL
             GROUP BY payment_ref HAVING COUNT(*) > 1) THEN
    RAISE WARNING 'rentals: payment_ref duplicado existe — índice único NÃO criado. Limpe e recrie.';
  ELSE
    CREATE UNIQUE INDEX IF NOT EXISTS rentals_payment_ref_uidx
      ON rentals(payment_ref) WHERE payment_ref IS NOT NULL;
  END IF;

  IF EXISTS (SELECT 1 FROM orders WHERE payment_ref IS NOT NULL
             GROUP BY payment_ref HAVING COUNT(*) > 1) THEN
    RAISE WARNING 'orders: payment_ref duplicado existe — índice único NÃO criado. Limpe e recrie.';
  ELSE
    CREATE UNIQUE INDEX IF NOT EXISTS orders_payment_ref_uidx
      ON orders(payment_ref) WHERE payment_ref IS NOT NULL;
  END IF;
END $$;
