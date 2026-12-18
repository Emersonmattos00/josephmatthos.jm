# Joseph Matthos Música

Site oficial do artista **Joseph Matthos** — catálogo de faixas e álbuns com player
de música, favoritos, loja oficial e painel administrativo, tudo em uma SPA
React + Vite + Tailwind CSS.

Versão 2.1.0 — resultado da **auditoria completa** do código: todos os bugs
encontrados foram corrigidos e as melhorias abaixo foram implementadas.
Acesso restrito ao administrador, catálogo real servido do Cloudflare R2
(áudios MP3, capas e imagens) e arte `tema.webp` na tela de entrada.

## Como rodar

```bash
npm install
npm run dev      # desenvolvimento (http://localhost:5173)
npm run build    # produção (gera dist/)
npm run preview  # serve o build de produção
```

> Ambiente de demonstração: autenticação e compras são simuladas e os dados
> ficam no `localStorage` do navegador (chaves com prefixo `jm-musica:v2:`).
> A função `api/save-data.js` (Vercel + R2) existe para salvar o catálogo,
> mas ainda não é chamada pelo frontend.

## Acesso

O login aceita apenas o e-mail do administrador (`emerson.mattos00@gmail.com`),
definido em `Login.jsx` e `App.jsx`. Sessões salvas de outros e-mails são
descartadas automaticamente ao carregar o site.

## Funcionalidades

- **Login** com validação real de e-mail, arte `tema.webp` no painel esquerdo
  e botões sociais simulados. As imagens de identidade (`tema.webp` e
  `avatar.webp`) ficam em `public/` — vão junto no deploy, sem depender de
  serviço externo — com reserva automática para as cópias no Cloudflare R2
  e, por fim, o gradiente azul/roxo.
- **Player estilo Spotify** (barra fixa no rodapé, conforme referência):
  - progresso no topo (parte tocada branca), controles à esquerda
    (aleatório, anterior, play/pause, próxima, repetir), capa, título/álbum,
    tempo atual/total;
  - fila de reprodução, volume com mudo e fechar;
  - faixas com **Endereço do áudio (MP3)** tocam o arquivo real do R2; sem
    áudio, o tempo é simulado a partir da duração cadastrada;
  - **cada faixa tocada incrementa o contador de plays** de verdade.
- **Faixas** com busca sem acentuação/caixa ("ouro" encontra "Ouro Puro").
- **Álbuns** em grade + detalhe com faixas ordenadas por posição no álbum.
- **Favoritos** persistidos por navegador (coração nas tabelas de faixas).
- **Loja** com fluxo de compra funcional: estoque decrementa, pedido é
  registrado (aparece em "Seus pedidos" e no painel) e feedback via toast.
- **Painel administrativo**:
  - estatísticas **calculadas dos dados reais** (reproduções, faixas,
    favoritos, pedidos, receita, estoque baixo);
  - abas **Faixas / Álbuns / Produtos** com CRUD completo e validação;
  - aba **Pedidos** com atualização de status e exclusão;
  - aba **Site** para editar nome do artista, banner, textos e rodapé.
- **Responsivo**: sidebar no desktop e gaveta (drawer) com overlay no mobile;
  tabelas com rolagem horizontal; player compacto no mobile.
- **Acessibilidade**: aria-labels nos botões de ícone, `aria-pressed` nos
  alternadores, `aria-current` na navegação, `aria-sort` nas colunas, slider
  do progresso operável por teclado (setas), toasts com `aria-live`,
  foco visível e suporte a `prefers-reduced-motion`.

## Versionamento do catálogo (importante)

O catálogo (faixas, álbuns, produtos e configuração do site) também é salvo no
`localStorage`, **versionado** pela constante `CATALOG_VERSION` exportada de
`src/data/mockData.js`. Ao publicar qualquer mudança no catálogo:

1. Atualize os dados em `src/data/mockData.js`;
2. Incremente `CATALOG_VERSION` (ex.: `'2026-12-18a'` → `'2026-12-18b'`);
3. Faça o deploy — os navegadores dos visitantes descartam o cache antigo e
   recebem o catálogo novo automaticamente (sessão, favoritos e pedidos são
   preservados).

## Estrutura

```
api/
  save-data.js          # função Vercel que grava o catálogo no R2 (pendente de integração)
src/
  App.jsx               # estado central, player, CRUD e navegação
  components/
    Layout.jsx          # avatar real + marca d'água tema.webp + drawer mobile
    Login.jsx           # acesso do administrador + tema.webp no painel esquerdo
    Home.jsx            # hero, destaque, álbuns, sobre
    TracksPage.jsx      # catálogo com busca
    AlbumsPage.jsx      # grade + detalhe do álbum
    FavoritesPage.jsx   # favoritos persistidos
    StorePage.jsx       # loja com fluxo de compra
    AdminPanel.jsx      # estatísticas + CRUD + conteúdo do site
    TrackTable.jsx      # tabela única de faixas (antes: 3 duplicadas)
    PlayerBar.jsx       # barra do player estilo Spotify
    Toast.jsx           # notificações com aria-live
  hooks/
    useLocalStorage.js  # estado persistido com suporte a versão
  utils/
    format.js           # moeda, duração, datas, busca normalizada
  data/
    mockData.js         # catálogo real (R2) + CATALOG_VERSION
```

## Autor

© Emerson José de Mello Mattos — Joseph Matthos. Todos os direitos reservados.
