// src/data/mockData.js
// Catálogo completo — Joseph Matthos
// Áudios e capas no Cloudflare R2.

const R2 = 'https://pub-9eaf26fd8c784a62bae2457a45edc7d2.r2.dev';
const audio = (path) => `${R2}/premium/${path}`;
const cover = (file) => `${R2}/assets/img/${file}`;

// Versão do catálogo — usada para invalidar cache/localStorage quando
// o catálogo muda (novas faixas, álbuns, capas, URLs etc.).
export const CATALOG_VERSION = '2026-12-18-v4';

const makeTrack = (id, title, album, order, audioPath, opts = {}) => ({
  id,
  title,
  album,
  plays: opts.plays ?? 0,
  duration: opts.duration ?? 240,
  order,
  featured: opts.featured ?? false,
  published: true,
  audioUrl: audioPath ? audio(audioPath) : '',
  coverUrl: opts.coverUrl ?? '',
});

// ------------------------------------------------------------
// ÁLBUNS
// ------------------------------------------------------------
export const INITIAL_ALBUMS = [
  { id: 1,  title: 'A Lógica da Consciência',        year: 2026, cover: cover('alogicadaconsciencia.webp'),  featured: false, published: true },
  { id: 2,  title: 'Abismo do Coração',              year: 2026, cover: cover('abismodocoracao.webp'),        featured: false, published: true },
  { id: 3,  title: 'Ainda Dá Tempo',                 year: 2026, cover: cover('aindadatempo.webp'),           featured: false, published: true },
  { id: 4,  title: 'Apocalipse da Emoção',           year: 2026, cover: cover('apocalipsedaemocao.webp'),     featured: false, published: true },
  { id: 5,  title: 'Boom, Boom, Bap',                year: 2026, cover: cover('boomboombap.webp'),            featured: false, published: true },
  { id: 6,  title: 'Caminho, Direção',               year: 2026, cover: cover('caminhodirecao.webp'),         featured: false, published: true },
  { id: 7,  title: 'Contraditório',                  year: 2026, cover: cover('contraditorio.webp'),          featured: false, published: true },
  { id: 8,  title: 'Dilemas',                        year: 2026, cover: cover('dilemas.webp'),                featured: false, published: true },
  { id: 9,  title: 'Espelho da Alma',                year: 2026, cover: cover('espelhodaalma.webp'),          featured: false, published: true },
  { id: 10, title: 'Eu Comigo',                      year: 2026, cover: cover('eucomigo.webp'),               featured: false, published: true },
  { id: 11, title: 'História Infinita',              year: 2026, cover: cover('historiainfinita.webp'),       featured: false, published: true },
  { id: 12, title: 'Jardim do Coração',              year: 2026, cover: cover('jardimdocoracao.webp'),        featured: false, published: true },
  { id: 13, title: 'Mar de Inquirições',             year: 2026, cover: cover('mardeinquiricoes.webp'),       featured: false, published: true },
  { id: 14, title: 'Mentalidade de Ouro Vol. 1',     year: 2026, cover: cover('mentalidadedeourov1.webp'),     featured: false, published: true },
  { id: 15, title: 'Mentalidade de Ouro Vol. 2',     year: 2026, cover: cover('mentalidadedeourov2.webp'),     featured: false, published: true },
  { id: 16, title: 'Mentalidade de Ouro Vol. 3',     year: 2026, cover: cover('mentalidadedeourov3.webp'),     featured: false, published: true },
  { id: 17, title: 'Mentalidade de Ouro Vol. 4',     year: 2026, cover: cover('mentalidadedeourov4.webp'),     featured: false, published: true },
  { id: 18, title: 'Mentalidade de Ouro Vol. 5',     year: 2026, cover: cover('mentalidadedeourov5.webp'),     featured: false, published: true },
  { id: 19, title: 'Mentalidade de Ouro The Best',   year: 2026, cover: cover('mentalidadedeourothebest.webp'), featured: true,  published: true },
  { id: 20, title: 'Mundo Atual',                    year: 2026, cover: cover('mundoatual.webp'),              featured: false, published: true },
  { id: 21, title: 'Máquina do Tempo',               year: 2026, cover: cover('maquinadotempo.webp'),           featured: false, published: true },
  { id: 22, title: 'Nada Acabou',                    year: 2026, cover: cover('nadaacabou.webp'),              featured: false, published: true },
  { id: 23, title: 'O Despertar',                    year: 2026, cover: cover('odespertar.webp'),              featured: false, published: true },
  { id: 24, title: 'O Instante',                     year: 2026, cover: cover('oinstante.webp'),               featured: false, published: true },
  { id: 25, title: 'Ocultos da Alma',                year: 2026, cover: cover('ocultosdaalma.webp'),           featured: false, published: true },
  { id: 26, title: 'Peso da Caneta',                 year: 2026, cover: cover('pesodacaneta.webp'),            featured: false, published: true },
  { id: 27, title: 'Poesia Viva',                    year: 2026, cover: cover('poesiaviva.webp'),              featured: false, published: true },
  { id: 28, title: 'Prisões Invisíveis',             year: 2026, cover: cover('prisoesinvisiveis.webp'),       featured: false, published: true },
  { id: 29, title: 'Razão do Coração',               year: 2026, cover: cover('razaodocoracao.webp'),          featured: false, published: true },
  { id: 30, title: 'Ressignifique!',                 year: 2026, cover: cover('ressignifique.webp'),           featured: false, published: true },
  { id: 31, title: 'Tempo Indomável',                year: 2026, cover: cover('tempoindomavel.webp'),          featured: false, published: true },
  { id: 32, title: 'Tornado da Arte',                year: 2026, cover: cover('tornadodaarte.webp'),           featured: false, published: true },
  { id: 33, title: 'Íntima Relação',                 year: 2026, cover: cover('intimarelacao.webp'),           featured: false, published: true },
  { id: 34, title: 'O Tempo é Tempo',                year: 2026, cover: cover('otempoetempo.webp'),            featured: true,  published: true },
  { id: 35, title: 'Conexão Perdida',                year: 2026, cover: cover('conexaoperdida.webp'),           featured: false, published: true },
  { id: 36, title: 'O Elo da Trajetória',            year: 2026, cover: cover('oelodatrajetoria.webp'),        featured: false, published: true },
  { id: 37, title: 'Ou Não Será?',                   year: 2026, cover: cover('ounaosera.webp'),               featured: false, published: true },
];

// ------------------------------------------------------------
// FAIXAS
// ------------------------------------------------------------
export const INITIAL_TRACKS = [
  // A Lógica da Consciência
  makeTrack(1,  'A Lógica da Consciência',      'A Lógica da Consciência', 1,  'alogicadaconsciencia/a-logicada-consciencia.mp3'),
  makeTrack(2,  'Cadê a Razão?',                'A Lógica da Consciência', 2,  'alogicadaconsciencia/cade-a-razao.mp3'),
  makeTrack(3,  'Eu Posso?',                    'A Lógica da Consciência', 3,  'alogicadaconsciencia/eu-posso.mp3'),
  makeTrack(4,  'Favela Viva',                  'A Lógica da Consciência', 4,  'alogicadaconsciencia/favela-viva.mp3'),
  makeTrack(5,  'Fé Indestrutível',             'A Lógica da Consciência', 5,  'alogicadaconsciencia/fe-indestrutivel.mp3'),
  makeTrack(6,  'Saber Dosar',                  'A Lógica da Consciência', 6,  'alogicadaconsciencia/saber-dosar.mp3'),
  makeTrack(7,  'Sociedade Vazia',              'A Lógica da Consciência', 7,  'alogicadaconsciencia/sociedade-vazia.mp3'),
  makeTrack(8,  'Tempestade Humana',            'A Lógica da Consciência', 8,  'alogicadaconsciencia/tempestade-humana.mp3'),
  makeTrack(9,  'Tudo Suporta',                 'A Lógica da Consciência', 9,  'alogicadaconsciencia/tudo-suporta.mp3'),
  makeTrack(10, 'Viver na Verdade',             'A Lógica da Consciência', 10, 'alogicadaconsciencia/viver-na-verdade.mp3'),

  // Abismo do Coração
  makeTrack(11, 'Abismo do Coração',            'Abismo do Coração', 1,  'abismodocoracao/coracao.mp3'),
  makeTrack(12, 'Acordado No Escuro',           'Abismo do Coração', 2,  'abismodocoracao/acordado-no-escuro.mp3'),
  makeTrack(13, 'Circunstanciado',              'Abismo do Coração', 3,  'abismodocoracao/circunstanciado.mp3'),
  makeTrack(14, 'Cotejo',                       'Abismo do Coração', 4,  'abismodocoracao/cotejo.mp3'),
  makeTrack(15, 'Encarcerado',                  'Abismo do Coração', 5,  'abismodocoracao/encarcerado.mp3'),
  makeTrack(16, 'Modo de Viver',                'Abismo do Coração', 6,  'abismodocoracao/viver.mp3'),
  makeTrack(17, 'Onde Estou?',                  'Abismo do Coração', 7,  'abismodocoracao/onde.mp3'),
  makeTrack(18, 'Prisão da Razão',              'Abismo do Coração', 8,  'abismodocoracao/prisao-da-razao.mp3'),
  makeTrack(19, 'Saber Viver',                  'Abismo do Coração', 9,  'abismodocoracao/saber-viver.mp3'),
  makeTrack(20, 'Sentimento Sepultado',         'Abismo do Coração', 10, 'abismodocoracao/sentimento-sepultado.mp3'),

  // Ainda Dá Tempo
  makeTrack(21, 'Ainda Dá Tempo',               'Ainda Dá Tempo', 1,  'aindadatempo/ainda-da-tempo.mp3'),
  makeTrack(22, 'Apreensivo',                   'Ainda Dá Tempo', 2,  'aindadatempo/apreensivo.mp3'),
  makeTrack(23, 'Aqui Jaz Um Sentimento',       'Ainda Dá Tempo', 3,  'aindadatempo/Aqui jaz um Sentimento.mp3'),
  makeTrack(24, 'Ciclo',                        'Ainda Dá Tempo', 4,  'aindadatempo/ciclo.mp3'),
  makeTrack(25, 'Eu Lamento',                   'Ainda Dá Tempo', 5,  'aindadatempo/lamento.mp3'),
  makeTrack(26, 'Loucura Sana',                 'Ainda Dá Tempo', 6,  'aindadatempo/loucura-sana.mp3'),
  makeTrack(27, 'O Fechar Das Cortinas',        'Ainda Dá Tempo', 7,  'aindadatempo/ofechardascortinas.mp3'),
  makeTrack(28, 'Pra Amar',                     'Ainda Dá Tempo', 8,  'aindadatempo/mar.mp3'),
  makeTrack(29, 'Psiquê Insana',                'Ainda Dá Tempo', 9,  'aindadatempo/psiqueinsana.mp3'),
  makeTrack(30, 'Saudade De Você',              'Ainda Dá Tempo', 10, 'aindadatempo/saudade.mp3'),
  makeTrack(31, 'Servo',                        'Ainda Dá Tempo', 11, 'aindadatempo/servo.mp3'),

  // Apocalipse da Emoção
  makeTrack(32, 'A Velha',                      'Apocalipse da Emoção', 1,  'apocalipsedaemocao/a-velha.mp3'),
  makeTrack(33, 'Apocalipse da Emoção',         'Apocalipse da Emoção', 2,  'apocalipsedaemocao/apocalipse-da-emocao.mp3'),
  makeTrack(34, 'Começo, Meio e Fim',           'Apocalipse da Emoção', 3,  'apocalipsedaemocao/comeco-meio-e-fim.mp3'),
  makeTrack(35, 'Comigo Mesmo',                 'Apocalipse da Emoção', 4,  'apocalipsedaemocao/comigo-mesmo.mp3'),
  makeTrack(36, 'Final',                        'Apocalipse da Emoção', 5,  'apocalipsedaemocao/final.mp3'),
  makeTrack(37, 'Idílio',                       'Apocalipse da Emoção', 6,  'apocalipsedaemocao/idilio.mp3'),
  makeTrack(38, 'Mar',                          'Apocalipse da Emoção', 7,  'aindadatempo/mar.mp3'),
  makeTrack(39, 'Morrer Vivendo',               'Apocalipse da Emoção', 8,  'apocalipsedaemocao/morrer-vivendo.mp3'),
  makeTrack(40, 'Quem Ama Vive',                'Apocalipse da Emoção', 9,  'apocalipsedaemocao/quem.mp3'),
  makeTrack(41, 'Quem Vai Responder',           'Apocalipse da Emoção', 10, 'apocalipsedaemocao/quem-vai-responder.mp3'),
  makeTrack(42, 'Tormenta',                     'Apocalipse da Emoção', 11, 'apocalipsedaemocao/tormenta.mp3'),
  makeTrack(43, 'Viver Morrendo',               'Apocalipse da Emoção', 12, 'apocalipsedaemocao/viver-morrendo.mp3'),

  // Boom, Boom, Bap
  makeTrack(44, 'Barulho do Silêncio',          'Boom, Boom, Bap', 1,  'boomboombap/barulho-do-silencio.mp3'),
  makeTrack(45, 'Ego',                          'Boom, Boom, Bap', 2,  'boomboombap/ego.mp3'),
  makeTrack(46, 'Manual de Sobrevivência',      'Boom, Boom, Bap', 3,  'boomboombap/manual-de-sobrevivencia.mp3'),
  makeTrack(47, 'Mesma Matéria',                'Boom, Boom, Bap', 4,  'boomboombap/mesma-materia.mp3'),
  makeTrack(48, 'Outro Nível',                  'Boom, Boom, Bap', 5,  'boomboombap/outro-nivel.mp3'),
  makeTrack(49, 'Paradoxo',                     'Boom, Boom, Bap', 6,  'boomboombap/paradoxo.mp3'),
  makeTrack(50, 'Predestinado',                 'Boom, Boom, Bap', 7,  'boomboombap/predestinado.mp3'),
  makeTrack(51, 'Trono da Vontade',             'Boom, Boom, Bap', 8,  'boomboombap/trono-da-vontade.mp3'),
  makeTrack(52, 'Vaidade da Vaidade',           'Boom, Boom, Bap', 9,  'boomboombap/vaidade-da-vaidade.mp3'),
  makeTrack(53, 'Velho Homem',                  'Boom, Boom, Bap', 10, 'boomboombap/homem.mp3'),

  // Caminho, Direção
  makeTrack(54, 'A Vida Me Ensina',             'Caminho, Direção', 1,  'caminhodirecao/a-vida-me-ensina.mp3'),
  makeTrack(55, 'Caminho, Direção',             'Caminho, Direção', 2,  'caminhodirecao/caminho-direcao.mp3'),
  makeTrack(56, 'Encontrei a Luz',              'Caminho, Direção', 3,  'caminhodirecao/encontrei-a-luz.mp3'),
  makeTrack(57, 'Entre Luz e Sombra',           'Caminho, Direção', 4,  'caminhodirecao/entre-luz-e-sombra.mp3'),
  makeTrack(58, 'Eu Tenho Solução',             'Caminho, Direção', 5,  'caminhodirecao/eu-tenho-solucao.mp3'),
  makeTrack(59, 'Limite da Imaginação',         'Caminho, Direção', 6,  'caminhodirecao/imaginacao.mp3'),
  makeTrack(60, 'Quem Esclarece?',              'Caminho, Direção', 7,  'caminhodirecao/quem-esclarece.mp3'),
  makeTrack(61, 'Sou Superestimado',            'Caminho, Direção', 8,  'caminhodirecao/sou-superestimado.mp3'),
  makeTrack(62, 'Só Ame',                       'Caminho, Direção', 9,  'caminhodirecao/so-ame.mp3'),
  makeTrack(63, 'Tempos Antigos',               'Caminho, Direção', 10, 'caminhodirecao/tempos-antigos.mp3'),

  // Contraditório
  makeTrack(64, 'Anonimato Fama',               'Contraditório', 1,  'contraditorio/anonimato-fama.mp3'),
  makeTrack(65, 'Carpindo',                     'Contraditório', 2,  'contraditorio/carpindo.mp3'),
  makeTrack(66, 'Confuso',                      'Contraditório', 3,  'contraditorio/confuso.mp3'),
  makeTrack(67, 'Contraditório',                'Contraditório', 4,  'contraditorio/contraditorio.mp3'),
  makeTrack(68, 'Família Ingrata',              'Contraditório', 5,  'contraditorio/familia-ingrata.mp3'),
  makeTrack(69, 'Gírias',                       'Contraditório', 6,  'contraditorio/girias.mp3'),
  makeTrack(70, 'Indefinível',                  'Contraditório', 7,  'contraditorio/indefinivel.mp3'),
  makeTrack(71, 'Ironia',                       'Contraditório', 8,  'contraditorio/ironia.mp3'),
  makeTrack(72, 'Liberdade Presa',              'Contraditório', 9,  'contraditorio/liberdade-presa.mp3'),
  makeTrack(73, 'Luxo, Lixo',                   'Contraditório', 10, 'contraditorio/luxo-lixo.mp3'),
  makeTrack(74, 'Não Me Importo',               'Contraditório', 11, 'contraditorio/nao-me-importo.mp3'),
  makeTrack(75, 'Policiar',                     'Contraditório', 12, 'contraditorio/policiar.mp3'),
  makeTrack(76, 'Reflexo da Alma',              'Contraditório', 13, 'contraditorio/reflexo-da-alma.mp3'),
  makeTrack(77, 'Saudoso',                      'Contraditório', 14, 'contraditorio/saudoso.mp3'),
  makeTrack(78, 'Só Observo',                   'Contraditório', 15, 'contraditorio/so-observo.mp3'),

  // Dilemas
  makeTrack(79,  'Amor Importante',             'Dilemas', 1,  'dilemas/amor-importante.mp3'),
  makeTrack(80,  'Assim',                       'Dilemas', 2,  'dilemas/assim.mp3'),
  makeTrack(81,  'De Súbito',                   'Dilemas', 3,  'dilemas/de-subito.mp3'),
  makeTrack(82,  'Dilema do Ser',               'Dilemas', 4,  'dilemas/dilema-do-ser.mp3'),
  makeTrack(83,  'Dilemas',                     'Dilemas', 5,  'dilemas/dilemas.mp3'),
  makeTrack(84,  'O Amanhã',                    'Dilemas', 6,  'dilemas/o-amanha.mp3'),
  makeTrack(85,  'O Ofício',                    'Dilemas', 7,  'dilemas/o-oficio.mp3'),
  makeTrack(86,  'Prisioneiro em Liberdade',    'Dilemas', 8,  'dilemas/prisioneiro-em-liberdade.mp3'),
  makeTrack(87,  'Quiçá',                       'Dilemas', 9,  'dilemas/quica.mp3'),
  makeTrack(88,  'Se Estou com Você',           'Dilemas', 10, 'dilemas/se-estou-com-voce.mp3'),
  makeTrack(89,  'Será',                        'Dilemas', 11, 'dilemas/Será.mp3'),
  makeTrack(90,  'Verdadeiro Amor',             'Dilemas', 12, 'dilemas/verdadeiro-amor.mp3'),

  // Espelho da Alma
  makeTrack(91,  'Acredite',                    'Espelho da Alma', 1,  'espelhodaalma/acredite.mp3'),
  makeTrack(92,  'Afeição',                     'Espelho da Alma', 2,  'espelhodaalma/afeicao.mp3'),
  makeTrack(93,  'Amor Revolto',                'Espelho da Alma', 3,  'espelhodaalma/amor-revolto.mp3'),
  makeTrack(94,  'Auto-Afirmar',                'Espelho da Alma', 4,  'espelhodaalma/auto-afirmar.mp3'),
  makeTrack(95,  'Aventurar',                   'Espelho da Alma', 5,  'espelhodaalma/aventurar.mp3'),
  makeTrack(96,  'Chave',                       'Espelho da Alma', 6,  'espelhodaalma/chave.mp3'),
  makeTrack(97,  'Espelho da Alma',             'Espelho da Alma', 7,  'espelhodaalma/espelho-da-alma.mp3'),
  makeTrack(98,  'Falar ou Não',                'Espelho da Alma', 8,  'espelhodaalma/falar-ou-nao.mp3'),
  makeTrack(99,  'Muito Prazer',                'Espelho da Alma', 9,  'espelhodaalma/muito-prazer.mp3'),
  makeTrack(100, 'Olhos de Prazer',             'Espelho da Alma', 10, 'espelhodaalma/olhos.mp3'),
  makeTrack(101, 'Onde',                        'Espelho da Alma', 11, 'abismodocoracao/onde.mp3'),
  makeTrack(102, 'Só o Amor',                   'Espelho da Alma', 12, 'espelhodaalma/so-o-amor.mp3'),
  makeTrack(103, 'Tudo Muda',                   'Espelho da Alma', 13, 'espelhodaalma/tudo-muda.mp3'),
  makeTrack(104, 'Viva',                        'Espelho da Alma', 14, 'alogicadaconsciencia/viva.mp3'),

  // Eu Comigo
  makeTrack(105, 'Conclusão',                   'Eu Comigo', 1,  'eucomigo/conclusao.mp3'),
  makeTrack(106, 'Crack! Shhh!',                'Eu Comigo', 2,  'eucomigo/crack-shhh.mp3'),
  makeTrack(107, 'Eu Comigo',                   'Eu Comigo', 3,  'eucomigo/eu-comigo.mp3'),
  makeTrack(108, 'Instante do Momento',         'Eu Comigo', 4,  'eucomigo/momento.mp3'),
  makeTrack(109, 'Molhada de Céu',              'Eu Comigo', 5,  'eucomigo/molhada-de-ceu.mp3'),
  makeTrack(110, 'O Ciclo',                    
