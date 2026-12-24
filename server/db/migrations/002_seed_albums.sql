-- 002_seed_albums.sql — sincronizado na auditoria de 2026-12-24
-- Catálogo v2026-12-24-v10 — 38 álbuns com IDs preservados.
-- Idempotente: INSERT … ON CONFLICT (id) DO UPDATE (reexecutar atualiza as
-- linhas do catálogo; nunca apaga dados). ATENÇÃO: reexecutar sobrescreve
-- edições feitas direto no banco nestas colunas.
BEGIN;
INSERT INTO albums (id, title, slug, description, cover_key, release_year, featured, published) VALUES
  (14, 'Mentalidade de Ouro Vol. 1', 'mentalidade-de-ouro-vol-1', NULL, 'assets/img/mentalidadedeourov1.webp', 2026, false, true),
  (15, 'Mentalidade de Ouro Vol. 2', 'mentalidade-de-ouro-vol-2', NULL, 'assets/img/mentalidadedeourov2.webp', 2026, false, true),
  (16, 'Mentalidade de Ouro Vol. 3', 'mentalidade-de-ouro-vol-3', NULL, 'assets/img/mentalidadedeourov3.webp', 2026, false, true),
  (17, 'Mentalidade de Ouro Vol. 4', 'mentalidade-de-ouro-vol-4', NULL, 'assets/img/mentalidadedeourov4.webp', 2026, false, true),
  (18, 'Mentalidade de Ouro Vol. 5', 'mentalidade-de-ouro-vol-5', NULL, 'assets/img/mentalidadedeourov5.webp', 2026, false, true),
  (27, 'Poesia Viva', 'poesia-viva', NULL, 'assets/img/poesiaviva.webp', 2026, false, true),
  (12, 'Jardim do Coração', 'jardim-do-coracao', NULL, 'assets/img/jardimdocoracao.webp', 2026, false, true),
  (6, 'Caminho, Direção', 'caminho-direcao', NULL, 'assets/img/caminhodirecao.webp', 2026, false, true),
  (30, 'Ressignifique!', 'ressignifique', NULL, 'assets/img/ressignifique.webp', 2026, false, true),
  (2, 'Abismo do Coração', 'abismo-do-coracao', NULL, 'assets/img/abismodocoracao.webp', 2026, false, true),
  (25, 'Ocultos da Alma', 'ocultos-da-alma', NULL, 'assets/img/ocultosdaalma.webp', 2026, false, true),
  (3, 'Ainda Dá Tempo', 'ainda-da-tempo', NULL, 'assets/img/aindadatempo.webp', 2026, false, true),
  (24, 'O Instante', 'o-instante', NULL, 'assets/img/oinstante.webp', 2026, false, true),
  (9, 'Espelho da Alma', 'espelho-da-alma', NULL, 'assets/img/espelhodaalma.webp', 2026, false, true),
  (28, 'Prisões Invisíveis', 'prisoes-invisiveis', NULL, 'assets/img/prisoesinvisiveis.webp', 2026, false, true),
  (4, 'Apocalipse da Emoção', 'apocalipse-da-emocao', NULL, 'assets/img/apocalipsedaemocao.webp', 2026, false, true),
  (11, 'História Infinita', 'historia-infinita', NULL, 'assets/img/historiainfinita.webp', 2026, false, true),
  (33, 'Íntima Relação', 'intima-relacao', NULL, 'assets/img/intimarelacao.webp', 2026, false, true),
  (8, 'Dilemas', 'dilemas', NULL, 'assets/img/dilemas.webp', 2026, false, true),
  (29, 'Razão do Coração', 'razao-do-coracao', NULL, 'assets/img/razaodocoracao.webp', 2026, false, true),
  (22, 'Nada Acabou', 'nada-acabou', NULL, 'assets/img/nadaacabou.webp', 2026, false, true),
  (26, 'Peso da Caneta', 'peso-da-caneta', NULL, 'assets/img/pesodacaneta.webp', 2026, false, true),
  (21, 'Máquina do Tempo', 'maquina-do-tempo', NULL, 'assets/img/maquinadotempo.webp', 2026, false, true),
  (5, 'Boom, Boom, Bap', 'boom-boom-bap', NULL, 'assets/img/boomboombap.webp', 2026, false, true),
  (23, 'O Despertar', 'o-despertar', NULL, 'assets/img/odespertar.webp', 2026, false, true),
  (10, 'Eu Comigo', 'eu-comigo', NULL, 'assets/img/eucomigo.webp', 2026, false, true),
  (13, 'Mar de Inquirições', 'mar-de-inquiricoes', NULL, 'assets/img/mardeinquiricoes.webp', 2026, false, true),
  (7, 'Contraditório', 'contraditorio', NULL, 'assets/img/contraditorio.webp', 2026, false, true),
  (20, 'Mundo Atual', 'mundo-atual', NULL, 'assets/img/mundoatual.webp', 2026, false, true),
  (32, 'Tornado da Arte', 'tornado-da-arte', NULL, 'assets/img/tornadodaarte.webp', 2026, false, true),
  (31, 'Tempo Indomável', 'tempo-indomavel', NULL, 'assets/img/tempoindomavel.webp', 2026, false, true),
  (1, 'A Lógica da Consciência', 'a-logica-da-consciencia', NULL, 'assets/img/alogicadaconsciencia.webp', 2026, false, true),
  (36, 'O Elo da Trajetória', 'o-elo-da-trajetoria', NULL, 'assets/img/oelodatrajetoria.webp', 2026, false, true),
  (19, 'Mentalidade de Ouro (The Best)', 'mentalidade-de-ouro-the-best', NULL, 'assets/img/mentalidadedeourothebest.webp', 2026, true, true),
  (35, 'Conexão Perdida', 'conexao-perdida', NULL, 'assets/img/conexaoperdida.webp', 2026, false, true),
  (37, 'Ou Não Será?', 'ou-nao-sera', NULL, 'assets/img/ounaosera.webp', 2026, false, true),
  (34, 'O Tempo é Tempo', 'o-tempo-e-tempo', NULL, 'assets/img/otempoetempo.webp', 2026, true, true),
  (38, 'The Best Of Joseph Matthos', 'the-best-of-joseph-matthos', NULL, 'assets/img/thebestofjosephmatthos.webp', 2026, true, true)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  slug = EXCLUDED.slug,
  description = EXCLUDED.description,
  cover_key = EXCLUDED.cover_key,
  release_year = EXCLUDED.release_year,
  featured = EXCLUDED.featured,
  published = EXCLUDED.published;
SELECT setval(pg_get_serial_sequence('albums','id'), (SELECT MAX(id) FROM albums));
COMMIT;
