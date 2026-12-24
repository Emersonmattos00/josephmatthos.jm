-- 004_verify.sql — conferência após a migração do catálogo (rodar no Neon).
-- Valores esperados (catálogo v2026-12-24-v10, revalidação R2 de 2026-12-24):
-- 38 álbuns · 433 faixas · 433 com áudio · 0 sem áudio · 404 chaves
-- distintas · 0 órfãos · 0 ids duplicados. Se o relatório de conferência
-- (docs/relatorio-conferencia-catalogo.md) mostrar números diferentes — ele
-- é gerado do mockData corrente — use os números do relatório.

-- 1. Contagens gerais (devem bater linha a linha com o relatório de conferência)
SELECT
    (SELECT COUNT(*) FROM albums)                                  AS albums,
    (SELECT COUNT(*) FROM tracks)                                  AS tracks,
    (SELECT COUNT(*) FROM tracks WHERE audio_key IS NOT NULL)      AS com_audio,
    (SELECT COUNT(*) FROM tracks WHERE audio_key IS NULL)          AS sem_audio,
    (SELECT COUNT(*) FROM tracks WHERE album_id IS NULL)           AS orfas,          -- esperado 0 (FK NOT NULL)
    (SELECT COUNT(DISTINCT audio_key) FROM tracks)                 AS audio_distintos,
    (SELECT COUNT(*) FROM tracks WHERE duration_seconds = 30)      AS duracao_30s;

-- 2. Sequências identity continuam depois do maior id preservado
SELECT pg_get_serial_sequence('albums','id') AS seq_albums,
       last_value FROM albums_id_seq;
SELECT pg_get_serial_sequence('tracks','id') AS seq_tracks,
       last_value FROM tracks_id_seq;

-- 3. Faixas por álbum (conferir com a seção 3 do relatório de conferência)
SELECT a.id, a.title, COUNT(t.id) AS faixas,
       COUNT(t.id) FILTER (WHERE t.audio_key IS NULL) AS sem_audio
FROM albums a LEFT JOIN tracks t ON t.album_id = a.id
GROUP BY a.id, a.title ORDER BY a.id;

-- 4. Integridade referencial implícita: qualquer violação aparecerá como
--    erro de FK no INSERT — esta consulta dupla-confere posições únicas.
SELECT album_id, track_order, COUNT(*)
FROM tracks GROUP BY album_id, track_order HAVING COUNT(*) > 1;   -- esperado: 0 linhas
