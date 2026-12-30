-- 006_album_covers_2026_12_30.sql — MSC-02: preenche o cover_key dos álbuns
-- que estão NULL no banco de produção (a API /api/albums devolvia
-- coverUrl: null para TODOS os álbuns). Os valores seguem o catálogo v13
-- (src/data/mockData.js) — a mesma chave "assets/img/<arquivo>.webp" que
-- existe no bucket público do R2 e agora também embarca no build do site
-- (public/assets/img/).
--
-- Idempotente: só toca em linhas com cover_key NULL ou vazio — nunca
-- sobrescreve uma capa já definida pelo painel.
-- Gerado a partir do catálogo (títulos exatos) — não editar à mão.

UPDATE albums SET cover_key = 'assets/img/mentalidadedeourov1.webp'
  WHERE title = 'Mentalidade de Ouro Vol. 1' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/mentalidadedeourov2.webp'
  WHERE title = 'Mentalidade de Ouro Vol. 2' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/mentalidadedeourov3.webp'
  WHERE title = 'Mentalidade de Ouro Vol. 3' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/mentalidadedeourov4.webp'
  WHERE title = 'Mentalidade de Ouro Vol. 4' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/mentalidadedeourov5.webp'
  WHERE title = 'Mentalidade de Ouro Vol. 5' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/poesiaviva.webp'
  WHERE title = 'Poesia Viva' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/jardimdocoracao.webp'
  WHERE title = 'Jardim do Coração' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/caminhodirecao.webp'
  WHERE title = 'Caminho, Direção' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/ressignifique.webp'
  WHERE title = 'Ressignifique!' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/abismodocoracao.webp'
  WHERE title = 'Abismo do Coração' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/ocultosdaalma.webp'
  WHERE title = 'Ocultos da Alma' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/aindadatempo.webp'
  WHERE title = 'Ainda Dá Tempo' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/oinstante.webp'
  WHERE title = 'O Instante' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/espelhodaalma.webp'
  WHERE title = 'Espelho da Alma' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/prisoesinvisiveis.webp'
  WHERE title = 'Prisões Invisíveis' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/apocalipsedaemocao.webp'
  WHERE title = 'Apocalipse da Emoção' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/historiainfinita.webp'
  WHERE title = 'História Infinita' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/intimarelacao.webp'
  WHERE title = 'Íntima Relação' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/dilemas.webp'
  WHERE title = 'Dilemas' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/razaodocoracao.webp'
  WHERE title = 'Razão do Coração' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/nadaacabou.webp'
  WHERE title = 'Nada Acabou' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/pesodacaneta.webp'
  WHERE title = 'Peso da Caneta' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/maquinadotempo.webp'
  WHERE title = 'Máquina do Tempo' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/boomboombap.webp'
  WHERE title = 'Boom, Boom, Bap' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/odespertar.webp'
  WHERE title = 'O Despertar' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/eucomigo.webp'
  WHERE title = 'Eu Comigo' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/mardeinquiricoes.webp'
  WHERE title = 'Mar de Inquirições' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/contraditorio.webp'
  WHERE title = 'Contraditório' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/mundoatual.webp'
  WHERE title = 'Mundo Atual' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/tornadodaarte.webp'
  WHERE title = 'Tornado da Arte' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/tempoindomavel.webp'
  WHERE title = 'Tempo Indomável' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/alogicadaconsciencia.webp'
  WHERE title = 'A Lógica da Consciência' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/oelodatrajetoria.webp'
  WHERE title = 'O Elo da Trajetória' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/mentalidadedeourothebest.webp'
  WHERE title = 'Mentalidade de Ouro (The Best)' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/conexaoperdida.webp'
  WHERE title = 'Conexão Perdida' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/ounaosera.webp'
  WHERE title = 'Ou Não Será?' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/otempoetempo.webp'
  WHERE title = 'O Tempo é Tempo' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/thebestofjosephmatthos.webp'
  WHERE title = 'The Best Of Joseph Matthos' AND (cover_key IS NULL OR cover_key = '');
UPDATE albums SET cover_key = 'assets/img/geracaodevidro.webp'
  WHERE title = 'Geração de Vidro' AND (cover_key IS NULL OR cover_key = '');
-- Conferência: deve listar apenas álbuns que continuam sem capa (esperado:
-- nenhum, ou só títulos novos ainda sem arte).
SELECT id, title, cover_key FROM albums
  WHERE (cover_key IS NULL OR cover_key = '') ORDER BY id;
