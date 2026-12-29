// src/data/mockData.js
// Catálogo completo — Joseph Matthos
// Áudios e capas no Cloudflare R2.

const R2 = 'https://pub-9eaf26fd8c784a62bae2457a45edc7d2.r2.dev';
const audio = (path) => `${R2}/premium/${path}`;
const cover = (file) => `${R2}/assets/img/${file}`;

// v10 (2026-12-24): as 27 faixas que estavam em modo simulado na v9 ganharam
// endereço de áudio; auditoria arquivo a arquivo revalidou o bucket (HEAD em
// 404 endereços distintos + ffprobe): 6 endereços estavam errados e foram
// corrigidos para os arquivos reais confirmados (ids 131, 187, 261, 265, 337,
// 341) e durações divergentes do arquivo servido foram ajustadas. Resultado:
// 433 faixas com áudio, 0 simuladas, 38 capas OK.
// BUMP obrigatório: sem a nova versão, visitantes com cache antigo não
// receberiam estas correções (o merge preserva as cópias armazenadas).
export const CATALOG_VERSION = '2026-12-24-v10';

const makeTrack = (id, title, album, order, audioPath, opts = {}) => ({
  id,
  title,
  album,
  plays: opts.plays ?? 0,
  duration: opts.duration ?? 0,
  order,
  featured: opts.featured ?? false,
  published: true,
  audioUrl: audioPath ? audio(audioPath) : '',
  coverUrl: opts.coverUrl ?? '',
});

// ------------------------------------------------------------
// ÁLBUNS — ordem exata enviada
// ------------------------------------------------------------
export const INITIAL_ALBUMS = [
  { id: 14, title: 'Mentalidade de Ouro Vol. 1',     year: 2026, cover: cover('mentalidadedeourov1.webp'),     featured: false, published: true },
  { id: 15, title: 'Mentalidade de Ouro Vol. 2',     year: 2026, cover: cover('mentalidadedeourov2.webp'),     featured: false, published: true },
  { id: 16, title: 'Mentalidade de Ouro Vol. 3',     year: 2026, cover: cover('mentalidadedeourov3.webp'),     featured: false, published: true },
  { id: 17, title: 'Mentalidade de Ouro Vol. 4',     year: 2026, cover: cover('mentalidadedeourov4.webp'),     featured: false, published: true },
  { id: 18, title: 'Mentalidade de Ouro Vol. 5',     year: 2026, cover: cover('mentalidadedeourov5.webp'),     featured: false, published: true },
  { id: 27, title: 'Poesia Viva',                    year: 2026, cover: cover('poesiaviva.webp'),              featured: false, published: true },
  { id: 12, title: 'Jardim do Coração',              year: 2026, cover: cover('jardimdocoracao.webp'),        featured: false, published: true },
  { id: 6,  title: 'Caminho, Direção',               year: 2026, cover: cover('caminhodirecao.webp'),         featured: false, published: true },
  { id: 30, title: 'Ressignifique!',                 year: 2026, cover: cover('ressignifique.webp'),           featured: false, published: true },
  { id: 2,  title: 'Abismo do Coração',              year: 2026, cover: cover('abismodocoracao.webp'),        featured: false, published: true },
  { id: 25, title: 'Ocultos da Alma',                year: 2026, cover: cover('ocultosdaalma.webp'),           featured: false, published: true },
  { id: 3,  title: 'Ainda Dá Tempo',                 year: 2026, cover: cover('aindadatempo.webp'),           featured: false, published: true },
  { id: 24, title: 'O Instante',                     year: 2026, cover: cover('oinstante.webp'),               featured: false, published: true },
  { id: 9,  title: 'Espelho da Alma',                year: 2026, cover: cover('espelhodaalma.webp'),          featured: false, published: true },
  { id: 28, title: 'Prisões Invisíveis',             year: 2026, cover: cover('prisoesinvisiveis.webp'),       featured: false, published: true },
  { id: 4,  title: 'Apocalipse da Emoção',           year: 2026, cover: cover('apocalipsedaemocao.webp'),     featured: false, published: true },
  { id: 11, title: 'História Infinita',              year: 2026, cover: cover('historiainfinita.webp'),       featured: false, published: true },
  { id: 33, title: 'Íntima Relação',                 year: 2026, cover: cover('intimarelacao.webp'),           featured: false, published: true },
  { id: 8,  title: 'Dilemas',                        year: 2026, cover: cover('dilemas.webp'),                featured: false, published: true },
  { id: 29, title: 'Razão do Coração',               year: 2026, cover: cover('razaodocoracao.webp'),          featured: false, published: true },
  { id: 22, title: 'Nada Acabou',                    year: 2026, cover: cover('nadaacabou.webp'),              featured: false, published: true },
  { id: 26, title: 'Peso da Caneta',                 year: 2026, cover: cover('pesodacaneta.webp'),            featured: false, published: true },
  { id: 21, title: 'Máquina do Tempo',               year: 2026, cover: cover('maquinadotempo.webp'),           featured: false, published: true },
  { id: 5,  title: 'Boom, Boom, Bap',                year: 2026, cover: cover('boomboombap.webp'),            featured: false, published: true },
  { id: 23, title: 'O Despertar',                    year: 2026, cover: cover('odespertar.webp'),              featured: false, published: true },
  { id: 10, title: 'Eu Comigo',                      year: 2026, cover: cover('eucomigo.webp'),               featured: false, published: true },
  { id: 13, title: 'Mar de Inquirições',             year: 2026, cover: cover('mardeinquiricoes.webp'),       featured: false, published: true },
  { id: 7,  title: 'Contraditório',                  year: 2026, cover: cover('contraditorio.webp'),          featured: false, published: true },
  { id: 20, title: 'Mundo Atual',                    year: 2026, cover: cover('mundoatual.webp'),              featured: false, published: true },
  { id: 32, title: 'Tornado da Arte',                year: 2026, cover: cover('tornadodaarte.webp'),           featured: false, published: true },
  { id: 31, title: 'Tempo Indomável',                year: 2026, cover: cover('tempoindomavel.webp'),          featured: false, published: true },
  { id: 1,  title: 'A Lógica da Consciência',        year: 2026, cover: cover('alogicadaconsciencia.webp'),  featured: false, published: true },
  { id: 36, title: 'O Elo da Trajetória',            year: 2026, cover: cover('oelodatrajetoria.webp'),        featured: false, published: true },
  { id: 19, title: 'Mentalidade de Ouro (The Best)', year: 2026, cover: cover('mentalidadedeourothebest.webp'), featured: true,  published: true },
  { id: 35, title: 'Conexão Perdida',                year: 2026, cover: cover('conexaoperdida.webp'),           featured: false, published: true },
  { id: 37, title: 'Ou Não Será?',                   year: 2026, cover: cover('ounaosera.webp'),               featured: false, published: true },
  { id: 34, title: 'O Tempo é Tempo',                year: 2026, cover: cover('otempoetempo.webp'),            featured: true,  published: true },
  { id: 38, title: 'The Best Of Joseph Matthos',     year: 2026, cover: cover('thebestofjosephmatthos.webp'),  featured: true,  published: true },
  { id: 39, title: 'Geração de Vidro',               year: 2026, cover: cover('geracaodevidro.webp'),          featured: true,  published: true },
];

// ------------------------------------------------------------
// FAIXAS — na ordem dos álbuns acima e dos prints
// ------------------------------------------------------------
export const INITIAL_TRACKS = [
  // Mentalidade de Ouro Vol. 1
  makeTrack(151, 'Ser Não Ser',                 'Mentalidade de Ouro Vol. 1', 1, 'mentalidadedeourov1/ser-nao-ser.mp3', { duration: 157, featured: true, plays: 14 }),
  makeTrack(147, '20 Conquistar',               'Mentalidade de Ouro Vol. 1', 2, 'mentalidadedeourov1/20-conquistar.mp3', { duration: 183, plays: 8 }),
  makeTrack(150, 'Ninguém',                     'Mentalidade de Ouro Vol. 1', 3, 'mentalidadedeourov1/ninguem.mp3', { duration: 73, plays: 5 }),
  makeTrack(148, 'Jornada (Elly Matthos)',      'Mentalidade de Ouro Vol. 1', 4, 'mentalidadedeourov1/jornada.mp3', { duration: 207, plays: 4 }),
  makeTrack(149, 'Minha Preta',                 'Mentalidade de Ouro Vol. 1', 5, 'mentalidadedeourov1/minha-preta.mp3', { duration: 176, plays: 2 }),

    // Mentalidade de Ouro Vol. 2
  makeTrack(155, 'Meio do Tempo',                              'Mentalidade de Ouro Vol. 2', 1,  'mentalidadedeourov2/meio-do-tempo.mp3', { duration: 153 }),
  makeTrack(159, 'Eis a Questão! (feat. Elly Matthos)',        'Mentalidade de Ouro Vol. 2', 2,  'mentalidadedeourov2/eis-a-questao.mp3', { duration: 74 }),
  makeTrack(152, 'Avance',                                     'Mentalidade de Ouro Vol. 2', 3,  'mentalidadedeourov2/avance.mp3', { duration: 89 }),
  makeTrack(160, 'Toque',                                      'Mentalidade de Ouro Vol. 2', 4,  'mentalidadedeourov2/toque.mp3', { duration: 63 }),
  makeTrack(156, 'Passo a Passo',                              'Mentalidade de Ouro Vol. 2', 5,  'mentalidadedeourov2/passo-a-passo.mp3', { duration: 76 }),
  makeTrack(157, 'Razão vs Coração',                           'Mentalidade de Ouro Vol. 2', 6,  'mentalidadedeourov2/razao-vs-coracao.mp3', { duration: 96 }),
  makeTrack(153, 'Identidade?',                                'Mentalidade de Ouro Vol. 2', 7,  'mentalidadedeourov2/identidade.mp3', { duration: 130 }),
  makeTrack(158, 'Relento',                                    'Mentalidade de Ouro Vol. 2', 8,  'mentalidadedeourov2/relento.mp3', { duration: 78 }),
  makeTrack(154, 'Inversão de Valores (feat. Elly Matthos)',   'Mentalidade de Ouro Vol. 2', 9,  'mentalidadedeourov2/inversao-de-valores.mp3', { duration: 151 }),
  makeTrack(161, 'Uma Canção',                                 'Mentalidade de Ouro Vol. 2', 10, 'mentalidadedeourov2/uma-cancao.mp3', { duration: 145 }),

  // Mentalidade de Ouro Vol. 3
  makeTrack(165, 'Mentalidade de Ouro',         'Mentalidade de Ouro Vol. 3', 1, 'mentalidadedeourov3/mentalidade-de-ouro.mp3', { duration: 163 }),
  makeTrack(168, 'Poeta',                       'Mentalidade de Ouro Vol. 3', 2, 'mentalidadedeourov3/poeta.mp3', { duration: 143 }),
  makeTrack(166, 'Ninguém?',                    'Mentalidade de Ouro Vol. 3', 3, 'mentalidadedeourov3/ninguem..mp3', { duration: 133 }),
  makeTrack(171, 'Vida do Tempo',               'Mentalidade de Ouro Vol. 3', 4, 'mentalidadedeourov3/vida-do-tempo.mp3', { duration: 159 }),
  makeTrack(167, 'Normal',                      'Mentalidade de Ouro Vol. 3', 5, 'mentalidadedeourov3/normal.mp3', { duration: 119 }),
  makeTrack(170, 'Traz de Volta (Elly Matthos)', 'Mentalidade de Ouro Vol. 3', 6, 'mentalidadedeourov3/traz-de-volta.mp3', { duration: 76 }),
  makeTrack(162, 'Caos',                        'Mentalidade de Ouro Vol. 3', 7, 'mentalidadedeourov3/caos.mp3', { duration: 102 }),
  makeTrack(169, 'Sei Lá!?',                    'Mentalidade de Ouro Vol. 3', 8, 'mentalidadedeourov3/sei-la.mp3', { duration: 98 }),
  makeTrack(164, 'Lírico',                      'Mentalidade de Ouro Vol. 3', 9, 'mentalidadedeourov3/lirico.mp3', { duration: 119 }),
  makeTrack(163, 'Deserto',                     'Mentalidade de Ouro Vol. 3', 10, 'mentalidadedeourov3/deserto.mp3', { duration: 69 }),

  // Mentalidade de Ouro Vol. 4
  makeTrack(179, 'Saudade (Elly Matthos)',      'Mentalidade de Ouro Vol. 4', 1, 'mentalidadedeourov4/saudade.mp3', { duration: 187 }),
  makeTrack(181, 'Tríade',                      'Mentalidade de Ouro Vol. 4', 2, 'mentalidadedeourov4/triade.mp3', { duration: 73 }),
  makeTrack(174, 'Hoje; Só Hoje',               'Mentalidade de Ouro Vol. 4', 3, 'mentalidadedeourov4/hoje-so-hoje.mp3', { duration: 67 }),
  makeTrack(173, 'Corardia',                    'Mentalidade de Ouro Vol. 4', 4, 'mentalidadedeourov4/corardia.mp3', { duration: 71 }),
  makeTrack(172, 'Ah Deus!',                    'Mentalidade de Ouro Vol. 4', 5, 'mentalidadedeourov4/ah-deus.mp3', { duration: 71 }),
  makeTrack(180, 'Sumidouro Social',            'Mentalidade de Ouro Vol. 4', 6, 'mentalidadedeourov4/sumidouro-social.mp3', { duration: 105 }),
  makeTrack(175, 'Incessante Inspiração',       'Mentalidade de Ouro Vol. 4', 7, 'mentalidadedeourov4/incessante-inspiracao.mp3', { duration: 240 }),
  makeTrack(176, 'Lua Molhada de Céu',          'Mentalidade de Ouro Vol. 4', 8, 'mentalidadedeourov4/lua-molhada-de-ceu.mp3', { duration: 89 }),
  makeTrack(177, 'Pele',                        'Mentalidade de Ouro Vol. 4', 9, 'mentalidadedeourov4/pele.mp3', { duration: 68 }),
  makeTrack(178, 'Sabor',                       'Mentalidade de Ouro Vol. 4', 10, 'mentalidadedeourov4/sabor.mp3', { duration: 87 }),

  // Mentalidade de Ouro Vol. 5
  makeTrack(194, 'Poética',                     'Mentalidade de Ouro Vol. 5', 1, 'mentalidadedeourov5/poetica.mp3', { duration: 147 }),
  makeTrack(186, 'Factual Sonho',               'Mentalidade de Ouro Vol. 5', 2, 'mentalidadedeourov5/factual-sonho.mp3', { duration: 240 }),
  makeTrack(187, 'Fique Perto de Mim (Elly Matthos)', 'Mentalidade de Ouro Vol. 5', 3, 'mentalidadedeourov5/fique-perto-de-mim-elly-matthos.mp3', { duration: 158 }),
  makeTrack(198, 'Um Lindo Momento',            'Mentalidade de Ouro Vol. 5', 4, 'mentalidadedeourov5/um-lindo-momento.mp3', { duration: 184 }),
  makeTrack(188, 'Lugar',                       'Mentalidade de Ouro Vol. 5', 5, 'mentalidadedeourov5/lugar.mp3', { duration: 174 }),
  makeTrack(190, 'Momento',                     'Mentalidade de Ouro Vol. 5', 6, 'mentalidadedeourov5/momento.mp3', { duration: 135 }),
  makeTrack(192, 'Palavra',                     'Mentalidade de Ouro Vol. 5', 7, 'mentalidadedeourov5/palavra.mp3', { duration: 104 }),
  makeTrack(182, 'A Folha',                     'Mentalidade de Ouro Vol. 5', 8, 'mentalidadedeourov5/a-folha.mp3', { duration: 142 }),
  makeTrack(191, 'Olhos',                       'Mentalidade de Ouro Vol. 5', 9, 'mentalidadedeourov5/olhos.mp3', { duration: 126 }),
  makeTrack(189, 'Místico',                     'Mentalidade de Ouro Vol. 5', 10, 'mentalidadedeourov5/mistico.mp3', { duration: 171 }),
  makeTrack(193, 'Pedido',                      'Mentalidade de Ouro Vol. 5', 11, 'mentalidadedeourov5/pedido.mp3', { duration: 89 }),
  makeTrack(197, 'Singular',                    'Mentalidade de Ouro Vol. 5', 12, 'mentalidadedeourov5/singular.mp3', { duration: 153 }),
  makeTrack(184, 'A Vida é Bela',               'Mentalidade de Ouro Vol. 5', 13, 'mentalidadedeourov5/a-vida-e-bela.mp3', { duration: 160 }),
  makeTrack(183, 'A Questão É! Full (feat. Elly Matthos)', 'Mentalidade de Ouro Vol. 5', 14, 'mentalidadedeourov5/a-questao-e-full.mp3', { duration: 211 }),
  makeTrack(185, 'Aquela Janela',               'Mentalidade de Ouro Vol. 5', 15, 'mentalidadedeourov5/aquela-janela.mp3', { duration: 184 }),
  makeTrack(195, 'Pressões da Vida',            'Mentalidade de Ouro Vol. 5', 16, 'mentalidadedeourov5/pressoes-da-vida.mp3', { duration: 176 }),
  makeTrack(196, 'Saudosa Lembrança (feat. Elly Matthos)', 'Mentalidade de Ouro Vol. 5', 17, 'mentalidadedeourov5/saudosa-lembranca-feat.-elly-matthos.mp3', { duration: 144 }),

  // Poesia Viva
  makeTrack(286, 'Rainha da Noite',             'Poesia Viva', 1, 'poesiaviva/rainha-da-noite.mp3', { duration: 198 }),
  makeTrack(289, 'Ser Pedra (Elly Matthos)',    'Poesia Viva', 2, 'poesiaviva/ser-pedra-elly-matthos.mp3', { duration: 124 }),
  makeTrack(285, 'Poesia Viva',                 'Poesia Viva', 3, 'poesiaviva/poesia-viva.mp3', { duration: 184 }),
  makeTrack(283, 'Ilação',                      'Poesia Viva', 4, 'poesiaviva/ilacao.mp3', { duration: 120 }),
  makeTrack(284, 'Pedra Meio Caminho',          'Poesia Viva', 5, 'poesiaviva/pedra-meio-caminho.mp3', { duration: 106 }),
  makeTrack(288, 'Sem Rumo',                    'Poesia Viva', 6, 'poesiaviva/sem-rumo.mp3', { duration: 141 }),
  makeTrack(282, 'Factual Sonho',               'Poesia Viva', 7, 'poesiaviva/factual-sonho.mp3', { duration: 240 }),
  makeTrack(287, 'Raios de Sal',                'Poesia Viva', 8, 'poesiaviva/raios-de-sal.mp3', { duration: 190 }),
  makeTrack(281, 'Coração',                     'Poesia Viva', 9, 'poesiaviva/coracao.mp3', { duration: 213 }),

    // Jardim do Coração
  makeTrack(131, 'Jardim do Coração',         'Jardim do Coração', 1,  'jardimdocoracao/jardim-do-coracao-elly-matthos.mp3', { duration: 198 }),
  makeTrack(136, 'Suplício Aflito',           'Jardim do Coração', 2,  'jardimdocoracao/suplicio-aflito.mp3', { duration: 150 }),
  makeTrack(127, 'Ilação',                    'Jardim do Coração', 3,  'jardimdocoracao/ilacao.mp3', { duration: 120 }),
  makeTrack(133, 'Pedra, Meio, Caminho',      'Jardim do Coração', 4,  'jardimdocoracao/pedra-meio-caminho.mp3', { duration: 106 }),
  makeTrack(130, 'Início',                    'Jardim do Coração', 5,  'jardimdocoracao/inicio.mp3', { duration: 87 }),
  makeTrack(134, 'Pá Lavra',                  'Jardim do Coração', 6,  'jardimdocoracao/palavra.mp3', { duration: 71 }),
  makeTrack(128, 'Imagine',                   'Jardim do Coração', 7,  'jardimdocoracao/imagine.mp3', { duration: 170 }),
  makeTrack(126, 'Apenas',                    'Jardim do Coração', 8,  'jardimdocoracao/apenas.mp3', { duration: 163 }),
  makeTrack(132, 'Jornada Sem Objetivo',      'Jardim do Coração', 9,  'jardimdocoracao/jornada-sem-objetivo.mp3', { duration: 154 }),
  makeTrack(129, 'Intervalo',                 'Jardim do Coração', 10, 'jardimdocoracao/intervalo.mp3', { duration: 184 }),
  makeTrack(135, 'Rainha da Noite',           'Jardim do Coração', 11, 'jardimdocoracao/rainha-da-noite.mp3', { duration: 199 }),

  // Caminho, Direção
  makeTrack(61, 'Sou Superestimado',            'Caminho, Direção', 1,  'caminhodirecao/sou-superestimado.mp3', { duration: 281 }),
  makeTrack(59, 'Limites da Imaginação (Elly Matthos)', 'Caminho, Direção', 2, 'caminhodirecao/imaginacao.mp3', { duration: 327 }),
  makeTrack(63, 'Tempos Antigos',               'Caminho, Direção', 3,  'caminhodirecao/tempos-antigos.mp3', { duration: 383 }),
  makeTrack(54, 'A Vida Me Ensina',             'Caminho, Direção', 4,  'caminhodirecao/a-vida-me-ensina.mp3', { duration: 272 }),
  makeTrack(58, 'Eu Tenho Solução',             'Caminho, Direção', 5,  'caminhodirecao/eu-tenho-solucao.mp3', { duration: 293 }),
  makeTrack(55, 'Caminho, Direção',             'Caminho, Direção', 6,  'caminhodirecao/caminho-direcao.mp3', { duration: 245 }),
  makeTrack(57, 'Entre Luz e Sombra',           'Caminho, Direção', 7,  'caminhodirecao/entre-luz-e-sombra.mp3', { duration: 311 }),
  makeTrack(56, 'Encontrei a Luz',              'Caminho, Direção', 8,  'caminhodirecao/encontrei-a-luz.mp3', { duration: 242 }),
  makeTrack(60, 'Quem Esclarece?',              'Caminho, Direção', 9,  'caminhodirecao/quem-esclarece.mp3', { duration: 351 }),
  makeTrack(62, 'Só Ame',                       'Caminho, Direção', 10, 'caminhodirecao/so-ame.mp3', { duration: 389 }),

  // Ressignifique!
  makeTrack(315, 'Estações do Amor',            'Ressignifique!', 1,  'ressignifique/estacoes-do-amor.mp3', { duration: 197 }),
  makeTrack(316, 'Fenômeno de Mim',             'Ressignifique!', 2,  'ressignifique/fenomeno-de-mim.mp3', { duration: 319 }),
  makeTrack(317, 'Homem',                       'Ressignifique!', 3,  'ressignifique/homem-tb.mp3', { duration: 283 }),
  makeTrack(314, 'Amor Que Decide',             'Ressignifique!', 4,  'ressignifique/amor-que-decide.mp3', { duration: 379 }),
  makeTrack(318, 'O Clima',                     'Ressignifique!', 5,  'ressignifique/o-clima.mp3', { duration: 280 }),
  makeTrack(320, 'Poço Sem Fundo',              'Ressignifique!', 6,  'ressignifique/poco-sem-fundo.mp3', { duration: 332 }),
  makeTrack(319, 'Porque?',                     'Ressignifique!', 7,  'ressignifique/porque.mp3', { duration: 377 }),
  makeTrack(323, 'Ressignifique!',              'Ressignifique!', 8,  'ressignifique/ressignifique.mp3', { duration: 340 }),
  makeTrack(322, 'Que Mundo é Esse?',           'Ressignifique!', 9,  'ressignifique/que-mundo-e-esse.mp3', { duration: 366 }),
  makeTrack(321, 'Qual o Propósito?',           'Ressignifique!', 10, 'ressignifique/qual-o-proposito.mp3', { duration: 377 }),

    // Abismo do Coração
  makeTrack(18, 'Prisão da Razão',         'Abismo do Coração', 1,  'abismodocoracao/prisao-da-razao.mp3', { duration: 202 }),
  makeTrack(11, 'Abismo do Coração',       'Abismo do Coração', 2,  'abismodocoracao/abismo-do-coracao.mp3', { duration: 348 }),
  makeTrack(14, 'Peleja',                  'Abismo do Coração', 3,  'abismodocoracao/peleja.mp3', { duration: 328 }),
  makeTrack(15, 'Cárcere',                 'Abismo do Coração', 4,  'abismodocoracao/carcere.mp3', { duration: 220 }),
  makeTrack(13, 'Circunstanciado',         'Abismo do Coração', 5,  'abismodocoracao/circunstanciado.mp3', { duration: 280 }),
  makeTrack(16, 'Modo de Viver',           'Abismo do Coração', 6,  'abismodocoracao/modo-de-viver.mp3', { duration: 320 }),
  makeTrack(17, 'Onde Estou?',             'Abismo do Coração', 7,  'abismodocoracao/onde-estou.mp3', { duration: 273 }),
  makeTrack(12, 'Desperto no Escuro',      'Abismo do Coração', 8,  'abismodocoracao/desperto-no-escuro.mp3', { duration: 311 }),
  makeTrack(19, 'Saber Viver',             'Abismo do Coração', 9,  'abismodocoracao/saber-viver.mp3', { duration: 182 }),
  makeTrack(20, 'Cortejo',                 'Abismo do Coração', 10, 'abismodocoracao/cortejo.mp3', { duration: 155 }),

    // Ocultos da Alma
  makeTrack(261, 'Amor no Céu (Elly Matthos)',       'Ocultos da Alma', 1,  'ocultosdaalma/amor-no-ceu.mp3', { duration: 297 }),
  makeTrack(263, 'Eclipse (Elly Matthos)',           'Ocultos da Alma', 2,  'ocultosdaalma/eclipse.mp3', { duration: 136 }),
  makeTrack(264, 'Ocultos da Alma',                  'Ocultos da Alma', 3,  'ocultosdaalma/ocultos-da-alma.mp3', { duration: 337 }),
  makeTrack(269, 'Sua Consciência (Elly Matthos)',   'Ocultos da Alma', 4,  'ocultosdaalma/sua-consciencia.mp3', { duration: 253 }),
  makeTrack(268, 'Ser Pai',                          'Ocultos da Alma', 5,  'ocultosdaalma/ser-pai.mp3', { duration: 168 }),
  makeTrack(270, 'Ética do Silêncio',                'Ocultos da Alma', 6,  'ocultosdaalma/etica-do-silencio.mp3', { duration: 250 }),
  makeTrack(262, 'Circo de Terror',                  'Ocultos da Alma', 7,  'ocultosdaalma/circo-de-terror.mp3', { duration: 387 }),
  makeTrack(266, 'O Poder da Palavra',               'Ocultos da Alma', 8,  'ocultosdaalma/o-poder-da-palavra.mp3', { duration: 229 }),
  makeTrack(267, 'Sem Noção, Sem Ética',             'Ocultos da Alma', 9,  'ocultosdaalma/sem-nocao-sem-etica.mp3', { duration: 243 }),
  makeTrack(265, 'Onde Está o Homem? (Elly Matthos)', 'Ocultos da Alma', 10, 'ocultosdaalma/onde-esta-o-homem.mp3', { duration: 266 }),

  // Ainda Dá Tempo
  makeTrack(31, 'Servo',                    'Ainda Dá Tempo', 1,  'aindadatempo/servo.mp3', { duration: 124 }),
  makeTrack(22, 'Apreensivo',               'Ainda Dá Tempo', 2,  'aindadatempo/apreensivo.mp3', { duration: 194 }),
  makeTrack(24, 'Ciclo',                    'Ainda Dá Tempo', 3,  'aindadatempo/ciclo.mp3', { duration: 130 }),
  makeTrack(21, 'Ainda dá Tempo',           'Ainda Dá Tempo', 4,  'aindadatempo/ainda-da-tempo.mp3', { duration: 187 }),
  makeTrack(29, 'Psiquê Insana',            'Ainda Dá Tempo', 5,  'aindadatempo/psique-insana.mp3', { duration: 155 }),
  makeTrack(28, 'Pra Amar',                 'Ainda Dá Tempo', 6,  'aindadatempo/pra-amar.mp3', { duration: 173 }),
  makeTrack(23, 'Aqui Jaz Um Sentimento',   'Ainda Dá Tempo', 7,  'aindadatempo/aqui-jaz-um-sentimento.mp3', { duration: 225 }),
  makeTrack(27, 'O Fechar das Cortinas',    'Ainda Dá Tempo', 8,  'aindadatempo/o-fechar-das-cortinas.mp3', { duration: 152 }),
  makeTrack(26, 'Loucura Sana',             'Ainda Dá Tempo', 9,  'aindadatempo/loucura-sana.mp3', { duration: 127 }),
  makeTrack(25, 'Eu Lamento',               'Ainda Dá Tempo', 10, 'aindadatempo/eu-lamento.mp3', { duration: 238 }),
  makeTrack(30, 'Saudade de Você',          'Ainda Dá Tempo', 11, 'aindadatempo/saudade-de-voce.mp3', { duration: 213 }),

    // O Instante
  makeTrack(260, 'Ânimo',                                'O Instante', 1,  'oinstante/animo.mp3', { duration: 188 }),
  makeTrack(256, 'Ser ou Não',                           'O Instante', 2,  'oinstante/ser-ou-nao.mp3', { duration: 133 }),
  makeTrack(248, 'Cotejo da Vida',                       'O Instante', 3,  'oinstante/cotejo-da-vida.mp3', { duration: 140 }),
  makeTrack(258, 'Vento',                                'O Instante', 4,  'oinstante/vento.mp3', { duration: 136 }),
  makeTrack(254, 'Palmeirar Sabiá (Elly Matthos)',       'O Instante', 5,  'oinstante/palmeirar-sabia.mp3', { duration: 96 }),
  makeTrack(253, 'O Sentido',                            'O Instante', 6,  'oinstante/o-sentido.mp3', { duration: 172 }),
  makeTrack(257, 'Sonhar',                               'O Instante', 7,  'oinstante/sonhar.mp3', { duration: 168 }),
  makeTrack(249, 'Maior',                                'O Instante', 8,  'oinstante/maior.mp3', { duration: 120 }),
  makeTrack(246, 'A Lua Me Disse (feat. Elly Matthos)',  'O Instante', 9,  'oinstante/a-lua-me-disse.mp3', { duration: 164 }),
  makeTrack(250, 'O Exórdio',                            'O Instante', 10, 'oinstante/o-exordio.mp3', { duration: 173 }),
  makeTrack(255, 'Queria Sonhar',                        'O Instante', 11, 'oinstante/queria-sonhar.mp3', { duration: 192 }),
  makeTrack(247, 'Brunas Vozes',                         'O Instante', 12, 'oinstante/brunas-vozes.mp3', { duration: 150 }),
  makeTrack(259, 'Vou Amar',                             'O Instante', 13, 'oinstante/vou-amar.mp3', { duration: 222 }),
  makeTrack(251, 'O Instante',                           'O Instante', 14, 'oinstante/o-instante.mp3', { duration: 213 }),
  makeTrack(252, 'O Momento',                            'O Instante', 15, 'oinstante/o-momento.mp3', { duration: 132 }),

    // Espelho da Alma
  makeTrack(93,  'Amor Revolto',                'Espelho da Alma', 1,  'espelhodaalma/amor-revolto.mp3', { duration: 200 }),
  makeTrack(103, 'Tudo Muda',                   'Espelho da Alma', 2,  'espelhodaalma/tudo-muda.mp3', { duration: 198 }),
  makeTrack(94,  'Auto-Afirmar',                'Espelho da Alma', 3,  'espelhodaalma/auto-afirmar.mp3', { duration: 150 }),
  makeTrack(98,  'Falar ou Não',                'Espelho da Alma', 4,  'espelhodaalma/falar-ou-nao.mp3', { duration: 121 }),
  makeTrack(91,  'Acredite',                    'Espelho da Alma', 5,  'espelhodaalma/acredite.mp3', { duration: 142 }),
  makeTrack(97,  'Espelho da Alma',             'Espelho da Alma', 6,  'espelhodaalma/espelho-da-alma.mp3', { duration: 160 }),
  makeTrack(99,  'Muito Prazer (feat. Elly Matthos)', 'Espelho da Alma', 7, 'espelhodaalma/muito-prazer.mp3', { duration: 178 }),
  makeTrack(101, 'Onde',                        'Espelho da Alma', 8,  'espelhodaalma/onde.mp3', { duration: 125 }),
  makeTrack(96,  'Chave',                       'Espelho da Alma', 9,  'espelhodaalma/chave.mp3', { duration: 173 }),
  makeTrack(95,  'Aventurar',                   'Espelho da Alma', 10, 'espelhodaalma/aventurar.mp3', { duration: 133 }),
  makeTrack(92,  'Afeição (Elly Matthos)',      'Espelho da Alma', 11, 'espelhodaalma/afeicao.mp3', { duration: 192 }),
  makeTrack(104, 'Viva (Elly Matthos)',         'Espelho da Alma', 12, 'espelhodaalma/viva.mp3', { duration: 111 }),
  makeTrack(100, 'Olhos de Prazer',             'Espelho da Alma', 13, 'mentalidadedeourov5/olhos.mp3', { duration: 126 }),
  makeTrack(102, 'Só o Amor',                   'Espelho da Alma', 14, 'espelhodaalma/so-o-amor.mp3', { duration: 207 }),

  // Prisões Invisíveis
  makeTrack(290, 'Ainda há Sonhos',             'Prisões Invisíveis', 1,  'prisoesinvisiveis/ainda-ha-sonhos.mp3', { duration: 183 }),
  makeTrack(301, 'É Difícil Voar',              'Prisões Invisíveis', 2,  'prisoesinvisiveis/e-dificil-voar.mp3', { duration: 203 }),
  makeTrack(299, 'Ser Consciente',              'Prisões Invisíveis', 3,  'prisoesinvisiveis/ser-consciente.mp3', { duration: 124 }),
  makeTrack(298, 'Prisões Invisíveis',          'Prisões Invisíveis', 4,  'prisoesinvisiveis/prisoes-invisiveis.mp3', { duration: 179 }),
  makeTrack(294, 'Gritos do Silêncio',          'Prisões Invisíveis', 5,  'prisoesinvisiveis/gritos-do-silencio.mp3', { duration: 226 }),
  makeTrack(296, 'Morrer Pra Viver',            'Prisões Invisíveis', 6,  'prisoesinvisiveis/morrer-pra-viver.mp3', { duration: 137 }),
  makeTrack(300, 'Tomada de Decisão',           'Prisões Invisíveis', 7,  'prisoesinvisiveis/tomada-de-decisao.mp3', { duration: 240 }),
  makeTrack(293, 'Consciência Refletida',       'Prisões Invisíveis', 8,  'prisoesinvisiveis/consciencia-refletida.mp3', { duration: 325 }),
  makeTrack(292, 'Celebrar a Inconsciência',    'Prisões Invisíveis', 9,  'prisoesinvisiveis/celebrar-a-inconsciencia.mp3', { duration: 128 }),
  makeTrack(291, 'Branca Escuridão',            'Prisões Invisíveis', 10, 'prisoesinvisiveis/branca-escuridao.mp3', { duration: 157 }),
  makeTrack(295, 'Introspecção',                'Prisões Invisíveis', 11, 'prisoesinvisiveis/introspeccao.mp3', { duration: 253 }),
  makeTrack(297, 'O Porão da Alma',             'Prisões Invisíveis', 12, 'prisoesinvisiveis/o-porao-da-alma.mp3', { duration: 218 }),

  // Apocalipse da Emoção
  makeTrack(41, 'Quem Vai Responder',           'Apocalipse da Emoção', 1,  'apocalipsedaemocao/quem-vai-responder.mp3', { duration: 163 }),
  makeTrack(34, 'Começo, Meio e Fim (feat. Elly Matthos)', 'Apocalipse da Emoção', 2, 'apocalipsedaemocao/começo-meio-e-fim.mp3', { duration: 213 }),
  makeTrack(42, 'Tormenta',                     'Apocalipse da Emoção', 3,  'apocalipsedaemocao/tormenta.mp3', { duration: 195 }),
  makeTrack(33, 'Apocalipse da Emoção',         'Apocalipse da Emoção', 4,  'apocalipsedaemocao/apocalipse-da-emocao.mp3', { duration: 253 }),
  makeTrack(39, 'Morrer Vivendo',               'Apocalipse da Emoção', 5,  'apocalipsedaemocao/morrer-vivendo.mp3', { duration: 205 }),
  makeTrack(43, 'Viver Morrendo',               'Apocalipse da Emoção', 6,  'apocalipsedaemocao/viver-morrendo.mp3', { duration: 156 }),
  makeTrack(32, 'A Velha (Elly Matthos)',       'Apocalipse da Emoção', 7,  'apocalipsedaemocao/a-velha.mp3', { duration: 175 }),
  makeTrack(40, 'Quem Ama Vive',                'Apocalipse da Emoção', 8,  'apocalipsedaemocao/quem-ama-vive.mp3', { duration: 219 }),
  makeTrack(35, 'Comigo Mesmo (feat. Elly Matthos)', 'Apocalipse da Emoção', 9, 'apocalipsedaemocao/comigo-mesmo.mp3', { duration: 121 }),
  makeTrack(37, 'Idílio',                       'Apocalipse da Emoção', 10, 'apocalipsedaemocao/idilio.mp3', { duration: 162 }),
  makeTrack(36, 'Final',                        'Apocalipse da Emoção', 11, 'apocalipsedaemocao/final.mp3', { duration: 162 }),
  makeTrack(38, 'Mar',                          'Apocalipse da Emoção', 12, 'apocalipsedaemocao/mar.mp3', { duration: 194 }),

  // História Infinita
  makeTrack(121, 'O Universo (feat. Elly Matthos)', 'História Infinita', 1,  'historiainfinita/o-universo.mp3', { duration: 191 }),
  makeTrack(124, 'Será!',                       'História Infinita', 2,  'dilemas/sera.mp3', { duration: 285 }),
  makeTrack(123, 'Planto e Colho',              'História Infinita', 3,  'historiainfinita/planto-e-colho.mp3', { duration: 115 }),
  makeTrack(115, 'Arquitetura do Ser',          'História Infinita', 4,  'historiainfinita/arquitetura-do-ser.mp3', { duration: 203 }),
  makeTrack(118, 'Existência Coesa',            'História Infinita', 5,  'historiainfinita/existencia-coesa.mp3', { duration: 221 }),
  makeTrack(122, 'Paradoxo da Consciência',     'História Infinita', 6,  'historiainfinita/paradoxo-da-consciencia.mp3', { duration: 190 }),
  makeTrack(125, 'Vegetar',                     'História Infinita', 7,  'historiainfinita/vegetar.mp3', { duration: 152 }),
  makeTrack(116, 'Debate do Ser',               'História Infinita', 8,  'historiainfinita/debate-do-ser.mp3', { duration: 277 }),
  makeTrack(117, 'Em Três Atos',                'História Infinita', 9,  'historiainfinita/em-tres-atos.mp3', { duration: 242 }),
  makeTrack(120, 'História Infinita',           'História Infinita', 10, 'tornadodaarte/historia.mp3', { duration: 232 }),
  makeTrack(119, 'Fortaleza',                   'História Infinita', 11, 'historiainfinita/fortaleza.mp3', { duration: 193 }),

  // Íntima Relação
  makeTrack(351, 'Viver',                       'Íntima Relação', 1,  'intimarelacao/viver.mp3', { duration: 204 }),
  makeTrack(349, 'Sentinela (feat. Elly Matthos)', 'Íntima Relação', 2, 'intimarelacao/sentinela-feat.-elly-matthos.mp3', { duration: 215 }),
  makeTrack(345, 'Imaginação',                  'Íntima Relação', 3,  'intimarelacao/imaginacao.mp3', { duration: 193 }),
  makeTrack(343, 'Crepúsculo',                  'Íntima Relação', 4,  'intimarelacao/crepusculo.mp3', { duration: 203 }),
  makeTrack(347, 'Parcial',                     'Íntima Relação', 5,  'intimarelacao/parcial.mp3', { duration: 199 }),
  makeTrack(350, 'Ser ou Não Ser',              'Íntima Relação', 6,  'intimarelacao/ser-ou-nao-ser.mp3', { duration: 112 }),
  makeTrack(344, 'Desprezar a Sabedoria',       'Íntima Relação', 7,  'intimarelacao/desprezar-a-sabedoria.mp3', { duration: 212 }),
  makeTrack(348, 'Paronímia',                   'Íntima Relação', 8,  'intimarelacao/paronimia.mp3', { duration: 180 }),
  makeTrack(342, 'Até Quando? (feat. Elly Matthos)', 'Íntima Relação', 9, 'intimarelacao/ate-quando-feat.-elly-matthos.mp3', { duration: 244 }),
  makeTrack(352, 'Íntima Relação',              'Íntima Relação', 10, 'intimarelacao/intima-relacao.mp3', { duration: 192 }),
  makeTrack(346, 'O Olhar',                     'Íntima Relação', 11, 'intimarelacao/o-olhar.mp3', { duration: 183 }),

  // Dilemas
  makeTrack(79,  'Amor Importante',             'Dilemas', 1,  'dilemas/amor-importante.mp3', { duration: 421 }),
  makeTrack(88,  'Se Estou com Você',           'Dilemas', 2,  'dilemas/se-estou-com-voce.mp3', { duration: 246 }),
  makeTrack(89,  'Será',                        'Dilemas', 3,  'dilemas/sera.mp3', { duration: 285 }),
  makeTrack(83,  'Dilemas',                     'Dilemas', 4,  'dilemas/dilemas.mp3', { duration: 330 }),
  makeTrack(85,  'O Ofício',                    'Dilemas', 5,  'dilemas/o-oficio.mp3', { duration: 297 }),
  makeTrack(86,  'Prisioneiro em Liberdade',    'Dilemas', 6,  'dilemas/prisioneiro-em-liberdade.mp3', { duration: 314 }),
  makeTrack(87,  'Quiçá',                       'Dilemas', 7,  'dilemas/quica.mp3', { duration: 255 }),
  makeTrack(81,  'De Súbito',                   'Dilemas', 8,  'dilemas/de-subito.mp3', { duration: 212 }),
  makeTrack(80,  'Assim',                       'Dilemas', 9,  'dilemas/assim.mp3', { duration: 236 }),
  makeTrack(82,  'Dilema do Ser',               'Dilemas', 10, 'dilemas/dilema-do-ser.mp3', { duration: 312 }),
  makeTrack(84,  'O Amanhã',                    'Dilemas', 11, 'dilemas/o-amanha.mp3', { duration: 355 }),
  makeTrack(90,  'Verdadeiro Amor',             'Dilemas', 12, 'dilemas/verdadeiro-amor.mp3', { duration: 294 }),

  // Razão do Coração
  makeTrack(304, 'Benefício do Amor',           'Razão do Coração', 1,  'razaodocoracao/beneficio-do-amor.mp3', { duration: 376 }),
  makeTrack(303, 'Apressado (Elly Matthos)',    'Razão do Coração', 2,  'razaodocoracao/apressado-elly-matthos.mp3', { duration: 261 }),
  makeTrack(309, 'O Mundo Virou',               'Razão do Coração', 3,  'razaodocoracao/o-mundo-virou.mp3', { duration: 191 }),
  makeTrack(307, 'Labirinto do Meu Ser',        'Razão do Coração', 4,  'razaodocoracao/labirinto-do-meu-ser.mp3', { duration: 195 }),
  makeTrack(306, 'Interrogações',               'Razão do Coração', 5,  'razaodocoracao/interrogacoes.mp3', { duration: 320 }),
  makeTrack(302, 'A Fatura Chegou',             'Razão do Coração', 6,  'razaodocoracao/a-fatura-chegou.mp3', { duration: 349 }),
  makeTrack(312, 'Razão do Coração',            'Razão do Coração', 7,  'razaodocoracao/razao-do-oracao.mp3', { duration: 269 }),
  makeTrack(308, 'O Encontro',                  'Razão do Coração', 8,  'razaodocoracao/o-encontro.mp3', { duration: 246 }),
  makeTrack(310, 'Pareço o Mesmo',              'Razão do Coração', 9,  'razaodocoracao/pareco-o-mesmo.mp3', { duration: 209 }),
  makeTrack(305, 'Ilógico',                     'Razão do Coração', 10, 'razaodocoracao/ilogico.mp3', { duration: 312 }),
  makeTrack(311, 'Queria Sossego',              'Razão do Coração', 11, 'razaodocoracao/queria-sossego.mp3', { duration: 305 }),
  makeTrack(313, 'Tac, Clique (Elly Matthos)',  'Razão do Coração', 12, 'razaodocoracao/tac-clique-elly-matthos.mp3', { duration: 214 }),

  // Nada Acabou
  makeTrack(226, 'Meu Lugar No Mundo (Elly Matthos)',          'Nada Acabou', 1, 'nadaacabou/meu-lugar-no-mundo-elly-matthos.mp3', { duration: 311 }),
  makeTrack(233, 'Ânsia do Prazer',             'Nada Acabou', 2, 'nadaacabou/ansia-do-prazer.mp3', { duration: 160 }),
  makeTrack(223, 'Isolado',                     'Nada Acabou', 3, 'nadaacabou/isolado.mp3', { duration: 198 }),
  makeTrack(229, 'Não à Ilusão',                'Nada Acabou', 4, 'nadaacabou/nao-a-ilusao.mp3', { duration: 330 }),
  makeTrack(222, 'Coeso',                       'Nada Acabou', 5, 'nadaacabou/coeso.mp3', { duration: 105 }),
  makeTrack(232, 'Subjetivo',                   'Nada Acabou', 6, 'nadaacabou/subjetivo.mp3', { duration: 96 }),
  makeTrack(225, 'Memorial',                    'Nada Acabou', 7, 'nadaacabou/memorial.mp3', { duration: 184 }),
  makeTrack(230, 'Pena Capital',                'Nada Acabou', 8, 'nadaacabou/pena-capital.mp3', { duration: 347 }),
  makeTrack(227, 'Movimentos',                  'Nada Acabou', 9, 'nadaacabou/movimentos.mp3', { duration: 137 }),
  makeTrack(228, 'Nada Acabou',                 'Nada Acabou', 10, 'nadaacabou/nada-acabou.mp3', { duration: 237 }),
  makeTrack(224, 'Jardim Paraíso',              'Nada Acabou', 11, 'nadaacabou/jardim-paraiso.mp3', { duration: 365 }),
  makeTrack(231, 'Queria Voar',                 'Nada Acabou', 12, 'nadaacabou/queria-voar.mp3', { duration: 196 }),

  // Peso da Caneta
  makeTrack(278, 'O Tempo Passa',               'Peso da Caneta', 1, 'pesodacaneta/o-tempo-passa.mp3', { duration: 262 }),
  makeTrack(273, 'Areia, Lua e Mar',            'Peso da Caneta', 2, 'pesodacaneta/areia-lua-e-mar.mp3', { duration: 250 }),
  makeTrack(275, 'Meu Legado',                  'Peso da Caneta', 3, 'pesodacaneta/meu-legado.mp3', { duration: 326 }),
  makeTrack(277, 'O Tempo Não Para',            'Peso da Caneta', 4, 'pesodacaneta/o-tempo-nao-para.mp3', { duration: 315 }),
  makeTrack(274, 'História Viva',               'Peso da Caneta', 5, 'pesodacaneta/historia-viva.mp3', { duration: 265 }),
  makeTrack(271, 'A Mente é Livre',             'Peso da Caneta', 6, 'pesodacaneta/a-mente-e-livre.mp3', { duration: 224 }),
  makeTrack(280, 'Sangra Poesia',               'Peso da Caneta', 7, 'pesodacaneta/sangra-poesia.mp3', { duration: 285 }),
  makeTrack(279, 'Peso da Caneta',              'Peso da Caneta', 8, 'pesodacaneta/peso-da-caneta.mp3', { duration: 309 }),
  makeTrack(272, 'A Prisão do Silêncio',        'Peso da Caneta', 9, 'pesodacaneta/a-prisao-do-silencio.mp3', { duration: 288 }),
  makeTrack(276, 'O Legado da Tinta',           'Peso da Caneta', 10, 'pesodacaneta/o-legado-da-tinta.mp3', { duration: 183 }),

  // Máquina do Tempo
  makeTrack(214, 'Ciclo da Entrega',            'Máquina do Tempo', 1, 'maquinadotempo/ciclo-da-entrega.mp3', { duration: 152 }),
  makeTrack(212, 'A Natureza Ensina',           'Máquina do Tempo', 2, 'maquinadotempo/natureza.mp3', { duration: 298 }),
  makeTrack(219, 'Máquina do Tempo',            'Máquina do Tempo', 3, 'maquinadotempo/maquina-do-tempo.mp3', { duration: 363 }),
  makeTrack(213, 'Ainda dá Tempo?',             'Máquina do Tempo', 4, 'maquinadotempo/ainda-da-tempo..mp3', { duration: 346 }),
  makeTrack(221, 'Viver Naquele Tempo',         'Máquina do Tempo', 5, 'maquinadotempo/viver-naquele-tempo.mp3', { duration: 303 }),
  makeTrack(215, 'Em Extinção',                 'Máquina do Tempo', 6, 'maquinadotempo/em-extincao.mp3', { duration: 340 }),
  makeTrack(216, 'Em Que Curva',                'Máquina do Tempo', 7, 'maquinadotempo/em-que-curva.mp3', { duration: 301 }),
  makeTrack(220, 'Valores Sem Valor',           'Máquina do Tempo', 8, 'maquinadotempo/valores-sem-valor.mp3', { duration: 347 }),
  makeTrack(218, 'Entregar',                    'Máquina do Tempo', 9, 'maquinadotempo/entregar.mp3', { duration: 314 }),
  makeTrack(217, 'Energia Desnecessária',       'Máquina do Tempo', 10, 'maquinadotempo/energia-desnecessaria.mp3', { duration: 286 }),

  // Boom, Boom, Bap
  makeTrack(50, 'Predestinado',                 'Boom, Boom, Bap', 1, 'boomboombap/predestinado.mp3', { duration: 316 }),
  makeTrack(51, 'Trono da Vontade',             'Boom, Boom, Bap', 2, 'boomboombap/trono-da-vontade.mp3', { duration: 311 }),
  makeTrack(49, 'Paradoxo',                     'Boom, Boom, Bap', 3, 'boomboombap/paradoxo.mp3', { duration: 304 }),
  makeTrack(52, 'Vaidade da Vaidade',           'Boom, Boom, Bap', 4, 'boomboombap/vaidade-da-vaidade.mp3', { duration: 287 }),
  makeTrack(44, 'Barulho do Silêncio',          'Boom, Boom, Bap', 5, 'boomboombap/o-barulho-do-silencio.mp3', { duration: 216 }),
  makeTrack(48, 'Outro Nível',                  'Boom, Boom, Bap', 6, 'boomboombap/outro-nivel.mp3', { duration: 328 }),
  makeTrack(53, 'Velho Homem',                  'Boom, Boom, Bap', 7, 'boomboombap/velho-homem.mp3', { duration: 343 }),
  makeTrack(46, 'Manual de Sobrevivência',      'Boom, Boom, Bap', 8, 'boomboombap/manual-de-sobrevivencia.mp3', { duration: 300 }),
  makeTrack(47, 'Mesma Matéria',                'Boom, Boom, Bap', 9, 'boomboombap/mesma-materia.mp3', { duration: 317 }),
  makeTrack(45, 'Ego',                          'Boom, Boom, Bap', 10, 'boomboombap/ego.mp3', { duration: 224 }),

  // O Despertar
  makeTrack(234, 'Aparente Normalidade',        'O Despertar', 1, 'odespertar/aparente-normalidade.mp3', { duration: 173 }),
  makeTrack(235, 'Cubículo',                    'O Despertar', 2, 'odespertar/cubiculo.mp3', { duration: 184 }),
  makeTrack(236, 'Fique Fora da Vitrine (feat. Elly Matthos)',       'O Despertar', 3, 'odespertar/fique-fora-da-vitrine-feat.-elly-matthos.mp3', { duration: 312 }),
  makeTrack(237, 'Interação (Elly Matthos)',                   'O Despertar', 4, 'odespertar/interacao-elly-matthos.mp3', { duration: 246 }),
  makeTrack(238, 'O Despertar',                 'O Despertar', 5, 'odespertar/o-despertar.mp3', { duration: 195 }),
  makeTrack(239, 'Outra Versão (Elly Matthos)',                'O Despertar', 6, 'odespertar/outra-versao-elly-matthos.mp3', { duration: 287 }),
  makeTrack(240, 'Pense',                       'O Despertar', 7, 'odespertar/pense.mp3', { duration: 191 }),
  makeTrack(241, 'Presta Atenção',              'O Despertar', 8, 'odespertar/presta-atencao.mp3', { duration: 300 }),
  makeTrack(242, 'Quem?',                       'O Despertar', 9, 'odespertar/quem.mp3', { duration: 235 }),
  makeTrack(243, 'Queria Ser Alguém (Elly Matthos)',           'O Despertar', 10, 'odespertar/queria-ser-alguem-elly-matthos.mp3', { duration: 180 }),
  makeTrack(244, 'Reflexão',                    'O Despertar', 11, 'odespertar/reflexao.mp3', { duration: 188 }),
  makeTrack(245, 'Vivendo a Reflexão',          'O Despertar', 12, 'odespertar/vivendo-a-reflexao.mp3', { duration: 335 }),

  // Eu Comigo
  makeTrack(111, 'O Despertar da Consciência',  'Eu Comigo', 1, 'eucomigo/o-despertar-da-consciencia.mp3', { duration: 146 }),
  makeTrack(107, 'Eu Comigo',                   'Eu Comigo', 2, 'eucomigo/eu-comigo.mp3', { duration: 71 }),
  makeTrack(105, 'Conclusão',                   'Eu Comigo', 3, 'eucomigo/conclusao.mp3', { duration: 158 }),
  makeTrack(106, 'Crack! Shhh!',                'Eu Comigo', 4, 'eucomigo/crack-shhh.mp3', { duration: 117 }),
  makeTrack(114, 'Ímpar',                       'Eu Comigo', 5, 'eucomigo/impar.mp3', { duration: 231 }),
  makeTrack(108, 'Instante do Momento',         'Eu Comigo', 6, 'mentalidadedeourov5/momento.mp3', { duration: 135 }),
  makeTrack(109, 'Molhada de Céu',              'Eu Comigo', 7, 'eucomigo/molhada-de-ceu.mp3', { duration: 183 }),
  makeTrack(110, 'O Ciclo',                     'Eu Comigo', 8, 'eucomigo/o-ciclo.mp3', { duration: 182 }),
  makeTrack(112, 'O Que Sou?',                  'Eu Comigo', 9, 'eucomigo/o-que-sou.mp3', { duration: 127 }),
  makeTrack(113, 'Trovador',                    'Eu Comigo', 10, 'eucomigo/trovador.mp3', { duration: 176 }),

  // Mar de Inquirições
  makeTrack(137, 'Arquitetura da Ausência',     'Mar de Inquirições', 1, 'mardeinquiricoes/arquitetura-da-ausencia.mp3', { duration: 262 }),
  makeTrack(138, 'Cadê Você?',                  'Mar de Inquirições', 2, 'mardeinquiricoes/cade-voce.mp3', { duration: 187 }),
  makeTrack(139, 'Dimensão da Psiquê',          'Mar de Inquirições', 3, 'mardeinquiricoes/dimensao-da-psique.mp3', { duration: 226 }),
  makeTrack(140, 'Fenômenos da Mente',          'Mar de Inquirições', 4, 'mardeinquiricoes/fenomenos-da-mente.mp3', { duration: 212 }),
  makeTrack(141, 'Gritos Gritados',             'Mar de Inquirições', 5, 'mardeinquiricoes/gritos-gritados.mp3', { duration: 174 }),
  makeTrack(142, 'Mar de Inquirições (feat. Elly Matthos)',          'Mar de Inquirições', 6, 'mardeinquiricoes/mar-de-inquiricoes-feat.-elly-matthos.mp3', { duration: 137 }),
  makeTrack(143, 'Onde Está o Brilho?',         'Mar de Inquirições', 7, 'mardeinquiricoes/onde-esta-o-brilho.mp3', { duration: 195 }),
  makeTrack(144, 'Preto e Branco',              'Mar de Inquirições', 8, 'mardeinquiricoes/preto-e-branco.mp3', { duration: 356 }),
  makeTrack(145, 'Ser Criança',                 'Mar de Inquirições', 9, 'mardeinquiricoes/ser-crianca.mp3', { duration: 147 }),
  makeTrack(146, 'Único, Singular',             'Mar de Inquirições', 10, 'mardeinquiricoes/singular.mp3', { duration: 210 }),

  // Contraditório
  makeTrack(64, 'Anonimato e Fama',             'Contraditório', 1, 'contraditorio/anonimato-e-fama.mp3', { duration: 157 }),
  makeTrack(65, 'Carpindo',                     'Contraditório', 2, 'contraditorio/carpindo.mp3', { duration: 183 }),
  makeTrack(66, 'Confuso',                      'Contraditório', 3, 'contraditorio/confuso.mp3', { duration: 178 }),
  makeTrack(67, 'Contraditório',                'Contraditório', 4, 'contraditorio/contraditorio.mp3', { duration: 175 }),
  makeTrack(68, 'Família Ingrata',              'Contraditório', 5, 'contraditorio/familia-ingrata.mp3', { duration: 169 }),
  makeTrack(69, 'Gírias',                       'Contraditório', 6, 'contraditorio/girias.mp3', { duration: 156 }),
  makeTrack(70, 'Indefinível',                  'Contraditório', 7, 'contraditorio/indefinivel.mp3', { duration: 161 }),
  makeTrack(71, 'Ironia',                       'Contraditório', 8, 'contraditorio/ironia.mp3', { duration: 176 }),
  makeTrack(72, 'Liberdade Presa',              'Contraditório', 9, 'contraditorio/liberdade-presa.mp3', { duration: 170 }),
  makeTrack(73, 'Luxo, Lixo',                   'Contraditório', 10, 'contraditorio/luxo-lixo.mp3', { duration: 166 }),
  makeTrack(74, 'Não Me Importo',               'Contraditório', 11, 'contraditorio/nao-me-importo.mp3', { duration: 159 }),
  makeTrack(75, 'Policiar',                     'Contraditório', 12, 'contraditorio/policiar.mp3', { duration: 163 }),
  makeTrack(76, 'Reflexo da Alma',              'Contraditório', 13, 'contraditorio/reflexo-da-alma.mp3', { duration: 182 }),
  makeTrack(77, 'Saudoso',                      'Contraditório', 14, 'contraditorio/saudoso.mp3', { duration: 215 }),
  makeTrack(78, 'Só Observo',                   'Contraditório', 15, 'contraditorio/so-observo.mp3', { duration: 198 }),

  // Mundo Atual
  makeTrack(211, 'Sonhar Insano',               'Mundo Atual', 1, 'mundoatual/sonhar.mp3', { duration: 206 }),
  makeTrack(202, 'Aprendizado (feat. Elly Matthos)',                 'Mundo Atual', 2, 'mundoatual/aprendizado-feat.-elly-matthos.mp3', { duration: 211 }),
  makeTrack(204, 'Mundo Atual',                 'Mundo Atual', 3, 'mundoatual/mundo-atual.mp3', { duration: 243 }),
  makeTrack(205, 'Natureza',                    'Mundo Atual', 4, 'mundoatual/natureza.mp3', { duration: 288 }),
  makeTrack(206, 'Não Sei',                     'Mundo Atual', 5, 'mundoatual/nao-sei.mp3', { duration: 212 }),
  makeTrack(210, 'Se Perdeu!',                  'Mundo Atual', 6, 'mundoatual/se-perdeu.mp3', { duration: 225 }),
  makeTrack(207, 'O Que É Normal?',             'Mundo Atual', 7, 'mundoatual/o-que-e-normal.mp3', { duration: 185 }),
  makeTrack(203, 'Banalizaram',                 'Mundo Atual', 8, 'mundoatual/banalizaram.mp3', { duration: 184 }),
  makeTrack(208, 'Quem Matou?',                 'Mundo Atual', 9, 'mundoatual/quem-matou.mp3', { duration: 189 }),
  makeTrack(209, 'Saber Morrer',                'Mundo Atual', 10, 'mundoatual/saber-morrer.mp3', { duration: 187 }),

  // Tornado da Arte
  makeTrack(334, 'Arte Não Dorme',              'Tornado da Arte', 1, 'tornadodaarte/arte-nao-dorme.mp3', { duration: 239 }),
  makeTrack(333, 'Arte Frenética',              'Tornado da Arte', 2, 'tornadodaarte/arte-frenetica.mp3', { duration: 262 }),
  makeTrack(337, 'Incoerente (Elly Matthos)',   'Tornado da Arte', 3, 'tornadodaarte/incoerente-elly-matthos.mp3', { duration: 220 }),
  makeTrack(341, 'Tornado da Arte (Elly Matthos)',             'Tornado da Arte', 4, 'tornadodaarte/tornado-da-arte-feat.-elly-matthos.mp3', { duration: 197 }),
  makeTrack(338, 'Passado',                     'Tornado da Arte', 5, 'tornadodaarte/passado.mp3', { duration: 228 }),
  makeTrack(339, 'Por Entre os Dedos',          'Tornado da Arte', 6, 'tornadodaarte/por-entre-os-dedos.mp3', { duration: 227 }),
  makeTrack(340, 'Presente',                    'Tornado da Arte', 7, 'tornadodaarte/presente.mp3', { duration: 241 }),
  makeTrack(335, 'Futuro',                      'Tornado da Arte', 8, 'tornadodaarte/futuro.mp3', { duration: 242 }),
  makeTrack(336, 'História',                    'Tornado da Arte', 9, 'tornadodaarte/historia.mp3', { duration: 232 }),

    // Tempo Indomável
  makeTrack(326, 'Preciso Convencer?',          'Tempo Indomável', 1, 'tempoindomavel/preciso-convencer.mp3', { duration: 250 }),
  makeTrack(329, 'Simplesmente',                'Tempo Indomável', 2, 'tempoindomavel/simplesmente.mp3', { duration: 324 }),
  makeTrack(332, 'Tempo Indomável',             'Tempo Indomável', 3, 'tempoindomavel/tempo-indomavel.mp3', { duration: 242 }),
  makeTrack(327, 'Quem Pode?',                  'Tempo Indomável', 4, 'tempoindomavel/quem-pode.mp3', { duration: 272 }),
  makeTrack(328, 'Quem Sou Eu',                 'Tempo Indomável', 5, 'tempoindomavel/quem-sou-eu.mp3', { duration: 317 }),
  makeTrack(325, 'Analfabeto do Afeto',         'Tempo Indomável', 6, 'tempoindomavel/analfabeto-do-afeto.mp3', { duration: 242 }),
  makeTrack(331, 'Solidão em Paz',              'Tempo Indomável', 7, 'tempoindomavel/solidao-em-paz.mp3', { duration: 351 }),
  makeTrack(324, 'Analfabeto Emocional',        'Tempo Indomável', 8, 'tempoindomavel/analfabeto-emocional.mp3', { duration: 341 }),
  makeTrack(330, 'Sociedade Melindrosa',        'Tempo Indomável', 9, 'tempoindomavel/sociedade-melindrosa.mp3', { duration: 261 }),

    // A Lógica da Consciência
  makeTrack(3,  'Eu Posso?',                    'A Lógica da Consciência', 1,  'alogicadaconsciencia/eu-posso.mp3', { duration: 216 }),
  makeTrack(2,  'Cadê a Razão?',                'A Lógica da Consciência', 2,  'alogicadaconsciencia/cade-a-razao.mp3', { duration: 212 }),
  makeTrack(6,  'Saber Dosar',                  'A Lógica da Consciência', 3,  'alogicadaconsciencia/saber-dosar.mp3', { duration: 220 }),
  makeTrack(8,  'Tempestade Humana',            'A Lógica da Consciência', 4,  'alogicadaconsciencia/tempestade-humana.mp3', { duration: 240 }),
  makeTrack(9,  'Tudo Suporta',                 'A Lógica da Consciência', 5,  'alogicadaconsciencia/tudo-suporta.mp3', { duration: 183 }),
  makeTrack(5,  'Fé Indescritível',             'A Lógica da Consciência', 6,  'alogicadaconsciencia/fe-indescritivel.mp3', { duration: 186 }),
  makeTrack(1,  'A Lógica da Consciência',      'A Lógica da Consciência', 7,  'alogicadaconsciencia/a-logica-da-consciencia.mp3', { duration: 140 }),
  makeTrack(10, 'Viver na Verdade',             'A Lógica da Consciência', 8,  'alogicadaconsciencia/viver-na-verdade.mp3', { duration: 143 }),
  makeTrack(4,  'Favela Viva',                  'A Lógica da Consciência', 9,  'alogicadaconsciencia/favela-viva.mp3', { duration: 369 }),
  makeTrack(7,  'Sociedade Vazia',              'A Lógica da Consciência', 10, 'alogicadaconsciencia/sociedade-vazia.mp3', { duration: 129 }),

    // O Elo da Trajetória
  makeTrack(416, 'Sonho e Durmo (feat. Elly Matthos)', 'O Elo da Trajetória', 1,  'oelodatrajetoria/sonho-e-durmo.mp3', { duration: 194 }),
  makeTrack(402, 'A Questão!',                         'O Elo da Trajetória', 2,  'oelodatrajetoria/a-questao.mp3', { duration: 129 }),
  makeTrack(414, 'Resposta no Muro',                   'O Elo da Trajetória', 3,  'oelodatrajetoria/resposta-no-muro.mp3', { duration: 218 }),
  makeTrack(401, 'A Lucidez Não Se Curva',             'O Elo da Trajetória', 4,  'oelodatrajetoria/a-lucidez-nao-se-curva.mp3', { duration: 267 }),
  makeTrack(415, 'Sem Elo, Sem Direção',               'O Elo da Trajetória', 5,  'oelodatrajetoria/sem-elo-sem-direcao.mp3', { duration: 236 }),
  makeTrack(403, 'Despertos Para a Verdade',           'O Elo da Trajetória', 6,  'oelodatrajetoria/despertos-para-a-verdade.mp3', { duration: 241 }),
  makeTrack(413, 'Realidade Cômica',                   'O Elo da Trajetória', 7,  'oelodatrajetoria/realidade-comica.mp3', { duration: 227 }),
  makeTrack(409, 'O Elo da Trajetória',                'O Elo da Trajetória', 8,  'oelodatrajetoria/o-elo-da-trajetoria.mp3', { duration: 252 }),
  makeTrack(412, 'Politicagem',                        'O Elo da Trajetória', 9,  'oelodatrajetoria/politicagem.mp3', { duration: 289 }),
  makeTrack(404, 'Enfeitiçados Pela Cegueira',         'O Elo da Trajetória', 10, 'oelodatrajetoria/enfeiticados-pela-cegueira.mp3', { duration: 228 }),
  makeTrack(410, 'O Peso das Asas',                    'O Elo da Trajetória', 11, 'oelodatrajetoria/o-peso-das-asas.mp3', { duration: 196 }),
  makeTrack(405, 'Faca de Barro (feat. Elly Matthos)', 'O Elo da Trajetória', 12, 'oelodatrajetoria/faca-de-barro.mp3', { duration: 196 }),
  makeTrack(411, 'Pare de Morrer Vivendo (feat. Elly Matthos)', 'O Elo da Trajetória', 13, 'oelodatrajetoria/pare-de-morrer-vivendo.mp3', { duration: 266 }),
  makeTrack(406, 'Fique Aqui',                         'O Elo da Trajetória', 14, 'oelodatrajetoria/fique-aqui.mp3', { duration: 146 }),
  makeTrack(407, 'Muralhas Intransponíveis?',          'O Elo da Trajetória', 15, 'oelodatrajetoria/muralhas-intransponiveis.mp3', { duration: 226 }),
  makeTrack(408, 'Não Pare de Viver (feat. Elly Matthos)', 'O Elo da Trajetória', 16, 'oelodatrajetoria/nao-pare-de-viver.mp3', { duration: 271 }),

  // Mentalidade de Ouro (The Best)
  makeTrack(1001, '20 Conquistar',         'Mentalidade de Ouro (The Best)', 1,  'mentalidadedeourothebest/20-conquistar-tb.mp3', { duration: 178 }),
  makeTrack(1002, 'Caos',                  'Mentalidade de Ouro (The Best)', 2,  'mentalidadedeourothebest/caos-tb.mp3', { duration: 184 }),
  makeTrack(1003, 'Hoje; Só Hoje',         'Mentalidade de Ouro (The Best)', 3,  'mentalidadedeourothebest/hoje-so-hoje-tb.mp3', { duration: 164 }),
  makeTrack(1004, 'Minha Preta',           'Mentalidade de Ouro (The Best)', 4,  'mentalidadedeourothebest/minha-preta-tb.mp3', { duration: 212 }),
  makeTrack(1005, 'Nesse Mundo Atual',     'Mentalidade de Ouro (The Best)', 5,  'mentalidadedeourothebest/nesse-mundo-atual-tb.mp3', { duration: 243 }),
  makeTrack(1006, 'Ninguém',               'Mentalidade de Ouro (The Best)', 6,  'mentalidadedeourothebest/ninguem-tb.mp3', { duration: 126 }),
  makeTrack(1007, 'Normal',                'Mentalidade de Ouro (The Best)', 7,  'mentalidadedeourothebest/normal-tb.mp3', { duration: 217 }),
  makeTrack(1008, 'Passo a Passo',         'Mentalidade de Ouro (The Best)', 8,  'mentalidadedeourothebest/passo-a-passo-tb.mp3', { duration: 133 }),
  makeTrack(1009, 'Razão vs Coração',      'Mentalidade de Ouro (The Best)', 9,  'mentalidadedeourothebest/razao-vs-coracao-tb.mp3', { duration: 187 }),
  makeTrack(1010, 'Sei Lá!?',              'Mentalidade de Ouro (The Best)', 10, 'mentalidadedeourothebest/sei-la-tb.mp3', { duration: 153 }),
  makeTrack(1011, 'Eis a Questão!',        'Mentalidade de Ouro (The Best)', 11, 'mentalidadedeourothebest/ser-nao-ser-tb.mp3', { duration: 136 }),
  makeTrack(1012, 'Sol e Lua',             'Mentalidade de Ouro (The Best)', 12, 'mentalidadedeourothebest/sol-e-lua-tb.mp3', { duration: 342 }),
  makeTrack(1013, 'Tríade',                'Mentalidade de Ouro (The Best)', 13, 'mentalidadedeourothebest/triade-tb.mp3', { duration: 141 }),

  // Conexão Perdida
  makeTrack(363, 'A Régua de Quem?',             'Conexão Perdida', 1,  'conexaoperdida/a-regua-de-quem.mp3', { duration: 281 }),
  makeTrack(364, 'Alojamento da Cabeça',         'Conexão Perdida', 2,  'conexaoperdida/alojamento-da-cabeca.mp3', { duration: 283 }),
  makeTrack(365, 'Conexão Perdida',              'Conexão Perdida', 3,  'conexaoperdida/conexao-perdida.mp3', { duration: 260 }),
  makeTrack(366, 'Ditado',                       'Conexão Perdida', 4,  'conexaoperdida/ditado.mp3', { duration: 280 }),
  makeTrack(367, 'Dois Mundos',                  'Conexão Perdida', 5,  'conexaoperdida/dois-mundos.mp3', { duration: 260 }),
  makeTrack(368, 'Médico e Louco',               'Conexão Perdida', 6,  'conexaoperdida/medico-e-louco.mp3', { duration: 242 }),
  makeTrack(369, 'Parasita',                     'Conexão Perdida', 7,  'conexaoperdida/parasita.mp3', { duration: 309 }),
  makeTrack(370, 'Personalidade Universo',       'Conexão Perdida', 8,  'conexaoperdida/personalidade-universo.mp3', { duration: 319 }),
  makeTrack(371, 'Sistemas (feat. Elly Matthos)', 'Conexão Perdida', 9, 'conexaoperdida/sistemas.mp3', { duration: 263 }),
  makeTrack(372, 'Sou Dono de Mim?',             'Conexão Perdida', 10, 'conexaoperdida/sou-dono-de-mim.mp3', { duration: 226 }),

  // Ou Não Será?
  makeTrack(390, 'E Se...',                      'Ou Não Será?', 1,  'ounaosera/e-se.mp3', { duration: 266 }),
  makeTrack(391, 'Eu Não Consigo',               'Ou Não Será?', 2,  'ounaosera/eu-nao-consigo.mp3', { duration: 264 }),
  makeTrack(392, 'Let\'s Go!',                   'Ou Não Será?', 3,  'ounaosera/lets-go.mp3', { duration: 204 }),
  makeTrack(393, 'Medo Noturno',                 'Ou Não Será?', 4,  'ounaosera/medo-noturno.mp3', { duration: 258 }),
  makeTrack(394, 'Minha Escolha (feat. Elly Matthos)', 'Ou Não Será?', 5, 'ounaosera/minha-escolha.mp3', { duration: 239 }),
  makeTrack(395, 'Ou Não Será?',                 'Ou Não Será?', 6,  'ounaosera/ou-nao-sera.mp3', { duration: 277 }),
  makeTrack(396, 'Pedido Alto',                  'Ou Não Será?', 7,  'ounaosera/pedido-alto.mp3', { duration: 210 }),
  makeTrack(397, 'Pele e Alma',                  'Ou Não Será?', 8,  'ounaosera/pele-e-alma.mp3', { duration: 230 }),
  makeTrack(398, 'Realidade Pesada',             'Ou Não Será?', 9,  'ounaosera/realidade-pesada.mp3', { duration: 263 }),
  makeTrack(389, 'Sumidouro',                    'Ou Não Será?', 10, 'ounaosera/Sumidouro.mp3', { duration: 272 }),

  // O Tempo é Tempo
  makeTrack(353, 'A Verdade Mente? (feat. Elly Matthos)', 'O Tempo é Tempo', 1, 'otempoetempo/a-verdade-mente.mp3', { duration: 170 }),
  makeTrack(354, 'Ilusão da Razão (Elly Matthos)',        'O Tempo é Tempo', 2, 'otempoetempo/ilusao-da-razao.mp3', { duration: 199 }),
  makeTrack(355, 'Manual da Lucidez (feat. Elly Matthos)', 'O Tempo é Tempo', 3, 'otempoetempo/manual-da-lucidez.mp3', { duration: 279 }),
  makeTrack(356, 'Manual do Absurdo (feat. Elly Matthos)', 'O Tempo é Tempo', 4, 'otempoetempo/manual-do-absurdo.mp3', { duration: 264 }),
  makeTrack(357, 'O Tempo é Tempo (feat. Elly Matthos)',  'O Tempo é Tempo', 5, 'otempoetempo/o-tempo-e-tempo.mp3', { duration: 276 }),
  makeTrack(358, 'Olhos da Memória (Elly Matthos)',       'O Tempo é Tempo', 6, 'otempoetempo/olhos-da-memoria.mp3', { duration: 231 }),
  makeTrack(359, 'Prisioneiro da Memória (feat. Elly Matthos)', 'O Tempo é Tempo', 7, 'otempoetempo/prisioneiro-da-memoria.mp3', { duration: 178 }),
  makeTrack(360, 'Relógio, Meu Amigo (Elly Matthos)',     'O Tempo é Tempo', 8, 'otempoetempo/relogio-meu-amigo.mp3', { duration: 281 }),
  makeTrack(361, 'Só Deus Sabe (feat. Elly Matthos)',     'O Tempo é Tempo', 9, 'otempoetempo/so-deus-sabe.mp3', { duration: 246 }),
  makeTrack(362, 'Verdade Verdadeira',                    'O Tempo é Tempo', 10, 'otempoetempo/verdade-verdadeira.mp3', { duration: 124 }),

  // The Best Of Joseph Matthos
  makeTrack(500, 'Ainda há Sonhos',                      'The Best Of Joseph Matthos', 1, 'prisoesinvisiveis/ainda-ha-sonhos.mp3', { duration: 183 }),
  makeTrack(501, 'Eu Não Consigo',                       'The Best Of Joseph Matthos', 2, 'ounaosera/eu-nao-consigo.mp3', { duration: 264 }),
  makeTrack(502, 'A Regua é de Quem?',                   'The Best Of Joseph Matthos', 3, 'conexaoperdida/a-regua-de-quem.mp3', { duration: 281 }),
  makeTrack(503, 'Ainda dá Tempo',                       'The Best Of Joseph Matthos', 4, 'aindadatempo/ainda-da-tempo.mp3', { duration: 187 }),
  makeTrack(504, 'Minha Preta',                          'The Best Of Joseph Matthos', 5, 'mentalidadedeourothebest/minha-preta-tb.mp3', { duration: 212 }),
  makeTrack(505, 'Sonho e Durmo',                        'The Best Of Joseph Matthos', 6, 'oelodatrajetoria/sonho-e-durmo.mp3', { duration: 194 }),
  makeTrack(506, 'Sem Elo, Sem Direção',                 'The Best Of Joseph Matthos', 7, 'oelodatrajetoria/sem-elo-sem-direcao.mp3', { duration: 236 }),
  makeTrack(507, 'Pare de Morrer Vivendo',               'The Best Of Joseph Matthos', 8, 'oelodatrajetoria/pare-de-morrer-vivendo.mp3', { duration: 266 }),
  makeTrack(508, 'Não Pare de Viver',                    'The Best Of Joseph Matthos', 9, 'oelodatrajetoria/nao-pare-de-viver.mp3', { duration: 271 }),
  makeTrack(509, 'O Mundo Virou',                        'The Best Of Joseph Matthos', 10, 'razaodocoracao/o-mundo-virou.mp3', { duration: 191 }),
  makeTrack(510, 'É Difícil Voar',                       'The Best Of Joseph Matthos', 11, 'prisoesinvisiveis/e-dificil-voar.mp3', { duration: 203 }),
  makeTrack(511, 'Queria Sossego',                       'The Best Of Joseph Matthos', 12, 'razaodocoracao/queria-sossego.mp3', { duration: 305 }),
  makeTrack(512, 'Pareço o Mesmo',                       'The Best Of Joseph Matthos', 13, 'razaodocoracao/pareco-o-mesmo.mp3', { duration: 209 }),
  makeTrack(513, 'Assim',                                'The Best Of Joseph Matthos', 14, 'dilemas/assim.mp3', { duration: 236 }),
  makeTrack(514, 'Queria Voar',                          'The Best Of Joseph Matthos', 15, 'nadaacabou/queria-voar.mp3', { duration: 196 }),
  makeTrack(515, 'Tomada de Decisão',                    'The Best Of Joseph Matthos', 16, 'prisoesinvisiveis/tomada-de-decisao.mp3', { duration: 240 }),
  makeTrack(516, 'Porão da Alma',                        'The Best Of Joseph Matthos', 17, 'prisoesinvisiveis/o-porao-da-alma.mp3', { duration: 218 }),
  makeTrack(517, 'Tríade',                               'The Best Of Joseph Matthos', 18, 'mentalidadedeourothebest/triade-tb.mp3', { duration: 141 }),
  makeTrack(518, 'Eu Lamento',                           'The Best Of Joseph Matthos', 19, 'aindadatempo/eu-lamento.mp3', { duration: 238 }),
  makeTrack(519, 'Aqui Jaz Um Sentimento',               'The Best Of Joseph Matthos', 20, 'aindadatempo/aqui-jaz-um-sentimento.mp3', { duration: 225 }),
  makeTrack(520, 'Vou Amar',                             'The Best Of Joseph Matthos', 21, 'oinstante/vou-amar.mp3', { duration: 222 }),
  makeTrack(521, 'Se Estou Com Você',                    'The Best Of Joseph Matthos', 22, 'dilemas/se-estou-com-voce.mp3', { duration: 246 }),
  makeTrack(522, 'O Elo da Trajetória',                  'The Best Of Joseph Matthos', 23, 'oelodatrajetoria/o-elo-da-trajetoria.mp3', { duration: 252 }),
  makeTrack(523, 'Nesse Mundo Atual',                    'The Best Of Joseph Matthos', 24, 'mentalidadedeourothebest/nesse-mundo-atual-tb.mp3', { duration: 243 }),
  makeTrack(524, 'Normal',                               'The Best Of Joseph Matthos', 25, 'mentalidadedeourothebest/normal-tb.mp3', { duration: 217 }),

  // Geração de Vidro
  makeTrack(525, 'Ainda há Sonhos',                      'Geração de Vidro', 1, 'geracaodevidro/amor-frio.mp3', { duration: 183 }),
  makeTrack(526, 'Eu Não Consigo',                       'Geração de Vidro', 2, 'geracaodevidro/entretenimento.mp3', { duration: 264 }),
  makeTrack(527, 'A Regua é de Quem?',                   'Geração de Vidro', 3, 'geracaodevidro/feridas-que-ferem.mp3', { duration: 281 }),
  makeTrack(528, 'Ainda dá Tempo',                       'Geração de Vidro', 4, 'geracaodevidro/geracao-de-vidro.mp3', { duration: 187 }),
  makeTrack(529, 'Minha Preta',                          'Geração de Vidro', 5, 'geracaodevidro/insignificante.mp3', { duration: 212 }),
  makeTrack(530, 'Sonho e Durmo',                        'Geração de Vidro', 6, 'geracaodevidro/mentes-em-silencio.mp3', { duration: 194 }),
  makeTrack(531, 'Sem Elo, Sem Direção',                 'Geração de Vidro', 7, 'geracaodevidro/protagonista.mp3', { duration: 236 }),
  makeTrack(532, 'Pare de Morrer Vivendo',               'Geração de Vidro', 8, 'geracaodevidro/rei-na-barriga.mp3', { duration: 266 }),
  makeTrack(533, 'Não Pare de Viver',                    'Geração de Vidros', 9, 'geracaodevidro/validacao-futil.mp3', { duration: 271 }),
  makeTrack(534, 'O Mundo Virou',                        'Geração de Vidro', 10, 'geracaodevidro/viver-de-aparencias.mp3', { duration: 191 }),
];

// ------------------------------------------------------------
// RELACIONAMENTO FAIXA → ÁLBUM POR IDENTIFICADOR
// `albumId` é a chave do relacionamento (estável em renomeações); o campo
// `album` (texto) permanece apenas para exibição. Anexado programaticamente
// a partir do título — a importação ESM garante as 433 faixas mapeadas.
// ------------------------------------------------------------
const albumIdByTitle = new Map(INITIAL_ALBUMS.map((a) => [a.title, a.id]));
INITIAL_TRACKS.forEach((t) => {
  t.albumId = albumIdByTitle.get(t.album) ?? null;
});

// ------------------------------------------------------------
// PRODUTOS, PEDIDOS E CONFIGURAÇÃO DO SITE
// ------------------------------------------------------------
export const INITIAL_PRODUCTS = [
  { id: 1, name: 'Camiseta Oficial Joseph Matthos', description: 'Camiseta 100% algodão, estampa frontal.', imageUrl: '', category: 'Vestuário', price: 89.9, stock: 25, published: true },
  { id: 2, name: 'Vinil O Tempo é Tempo', description: 'Edição limitada em vinil.', imageUrl: '', category: 'Mídia física', price: 199.9, stock: 10, published: true },
  { id: 3, name: 'CD Mentalidade de Ouro Vol. 1', description: 'CD com encarte assinado.', imageUrl: '', category: 'Mídia física', price: 49.9, stock: 40, published: true },
  { id: 4, name: 'Pôster Autografado', description: 'Pôster 50×70 cm com autógrafo.', imageUrl: '', category: 'Impressos', price: 39.9, stock: 15, published: true },
  { id: 5, name: 'Caneca Poética', description: 'Caneca de cerâmica 325 ml.', imageUrl: '', category: 'Acessórios', price: 44.9, stock: 30, published: true },
  { id: 6, name: 'Moletom Sessões', description: 'Moletom com capuz, bordado frontal.', imageUrl: '', category: 'Vestuário', price: 189.9, stock: 10, published: true },
];

export const INITIAL_ORDERS = [];

export const INITIAL_SITE_CONFIG = {
  artistName: 'Joseph Matthos',
  heroTitle: 'Ouça Hip Hop Poético Inspirador',
  heroSubtitle: 'Faixas, álbuns e a loja oficial em um só lugar. Crie sua conta, salve seus favoritos e leve a música com você.',
  bannerUrl: cover('tema.webp'),
  aboutTitle: 'Sobre Joseph',
  aboutText: 'Entre a poesia concreta e o rap de reflexão, uma voz que incomoda e cura.',
  footerText: '© Emerson José de Mello Mattos - Joseph Matthos. Todos os direitos reservados.',
};
