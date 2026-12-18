// Dados iniciais (fallback) usados quando o site-data.json do R2
// ainda não existe ou não pôde ser carregado.

export const INITIAL_ALBUMS = [
  {
    id: 1,
    title: 'Mentalidade de Ouro The Best',
    description: 'Hip hop poético',
    year: 2026,
    cover: 'https://pub-9eaf26fd8c784a62bae2457a45edc7d2.r2.dev/assets/img/mentalidadedeourothebest.webp',
    featured: true,
    published: true,
  },
  {
    id: 2,
    title: 'Mentalidade de Ouro Vol. 1',
    description: 'Hip hop poético motivacional',
    year: 2026,
    cover: 'https://pub-9eaf26fd8c784a62bae2457a45edc7d2.r2.dev/assets/img/mentalidadedeourov1.webp',
    featured: false,
    published: true,
  },
  {
    id: 3,
    title: 'O Tempo é Tempo',
    description: 'Hip hop poético e filosófico',
    year: 2026,
    cover: 'https://pub-9eaf26fd8c784a62bae2457a45edc7d2.r2.dev/assets/img/otempoetempo.webp',
    featured: false,
    published: true,
  },
];

// Duração em SEGUNDOS (compatível com parseDuration/formatSeconds).
export const INITIAL_TRACKS = [
  { id: 1, title: 'A Verdade Mente? (feat. Elly Matthos)', album: 'O Tempo é Tempo', plays: 21, duration: 240, order: 1, featured: true, published: true, audioUrl: '', coverUrl: '' },
  { id: 2, title: 'Ilusão da Razão (Elly Matthos)', album: 'O Tempo é Tempo', plays: 10, duration: 280, order: 2, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 3, title: 'Manual da Lucidez (feat. Elly Matthos)', album: 'O Tempo é Tempo', plays: 3, duration: 200, order: 3, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 4, title: 'Manual do Absurdo (feat. Elly Matthos)', album: 'O Tempo é Tempo', plays: 2, duration: 370, order: 4, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 5, title: 'O Tempo é Tempo (feat. Elly Matthos)', album: 'O Tempo é Tempo', plays: 1, duration: 395, order: 5, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 6, title: 'Olhos da Memória', album: 'O Tempo é Tempo', plays: 0, duration: 345, order: 6, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 7, title: 'Prisioneiro da Memória', album: 'O Tempo é Tempo', plays: 0, duration: 250, order: 7, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 8, title: 'Relógio, Meu Amigo (Elly Matthos)', album: 'O Tempo é Tempo', plays: 1, duration: 395, order: 8, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 9, title: 'Só Deus Sabe', album: 'O Tempo é Tempo', plays: 1, duration: 345, order: 9, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 10, title: 'Verdade Verdadeira', album: 'O Tempo é Tempo', plays: 2, duration: 175, order: 10, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 11, title: 'Ser Não Ser', album: 'Mentalidade de Ouro Vol. 1', plays: 14, duration: 136, order: 1, featured: true, published: true, audioUrl: '', coverUrl: '' },
  { id: 12, title: '20 Conquistar', album: 'Mentalidade de Ouro Vol. 1', plays: 8, duration: 192, order: 2, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 13, title: 'Ninguém', album: 'Mentalidade de Ouro Vol. 1', plays: 5, duration: 225, order: 3, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 14, title: 'Jornada', album: 'Mentalidade de Ouro Vol. 1', plays: 4, duration: 185, order: 4, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 15, title: 'Minha Preta', album: 'Mentalidade de Ouro Vol. 1', plays: 2, duration: 250, order: 5, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 16, title: '20 Conquistar', album: 'Mentalidade de Ouro The Best', plays: 12, duration: 210, order: 1, featured: true, published: true, audioUrl: '', coverUrl: '' },
  { id: 17, title: 'Caos', album: 'Mentalidade de Ouro The Best', plays: 7, duration: 230, order: 2, featured: false, published: true, audioUrl: '', coverUrl: '' },
  { id: 18, title: 'Hoje; Só Hoje', album: 'Mentalidade de Ouro The Best', plays: 3, duration: 245, order: 3, featured: false, published: true, audioUrl: '', coverUrl: '' },
];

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
  bannerUrl: 'https://pub-9eaf26fd8c784a62bae2457a45edc7d2.r2.dev/assets/img/tema.webp',
  aboutTitle: 'Sobre o artista',
  aboutText: 'Joseph Matthos faz música autoral que mistura melodia, hip hop poético e letras poéticas, filosóficas. Aqui você encontra todo o catálogo, lançamentos e produtos oficiais.',
  footerText: '© Emerson José de Mello Mattos - Joseph Matthos. Todos os direitos reservados.',
};