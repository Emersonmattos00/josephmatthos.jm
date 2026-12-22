# Joseph Matthos Música

Site oficial do artista **Joseph Matthos** — catálogo de faixas e álbuns com player
de música, favoritos, loja oficial e painel administrativo, tudo em uma SPA
React + Vite + Tailwind CSS.

Versão 2.3.1 — **Fase 1 (Estabilização)** da auditoria técnica executada e
concluída, incluindo a continuação (persistência, dados e regras de negócio):
site aberto ao público (visitante navega, ouve e favorita; só o
Painel exige o login do administrador), sistema de persistência corrigido,
catálogo validado endereço por endereço no R2, relacionamento faixa→álbum por
`albumId` e player aprimorado.
Autenticação real com servidor, banco de dados central e streaming protegido
ficam para as Fases 2–3 (infraestrutura e monetização).

### Corrigido na continuação da auditoria (13–15)
- **Álbum oculto não vaza mais faixas**: a fila de reprodução e a página de
  Faixas agora respeitam também a publicação do álbum (por `albumId`, com
  fallback ao título) — antes `t.published !== false` olhava só a faixa.
- **Relacionamento faixa→álbum por `albumId`**: os 433 registros recebem o
  id do álbum no catálogo; renomear/excluir álbum usa o id (estável) e o
  texto `album` fica só para exibição. Faixas criadas no painel recebem
  `albumId` automaticamente.
- **Compra sem duplo clique**: trava por produto (1 s), verificação de
  estoque no estado atual, id do pedido com verificação de colisão e
  decremento que nunca fica negativo. Reserva de estoque transacional no
  backend continua para a Fase C.
- **Favoritos órfãos podados**: ids que não existem mais no catálogo são
  removidos automaticamente ao carregar/atualizar.
- **`parseDuration` estrito**: `"4:90"` (segundos ≥ 60) retorna 0 e durações
  negativas são rejeitadas; o fim da faixa simulada tem guard para duração
  zerada — não encadeia faixas em cascata.
- **Toast com botão de fechar**, limite de 200 caracteres (texto integral no
  `title`) e quebra de palavra para telas pequenas.
- **Busca de faixas persistente** (sobrevive à navegação) + **filtro de
  disponibilidade**: Todas / Com áudio (MP3) / Modo simulado.

### Corrigido na Fase 1
- **Acesso público ao catálogo**: antes o site inteiro exigia login do
  administrador — visitante não conseguia nem ver as faixas. Agora o
  visitante navega por Início, Faixas, Álbuns, Favoritos e Loja; o item
  "Painel" só aparece na sessão do administrador e "Entrar (admin)" abre a
  tela de acesso sem interromper a música que está tocando.
- **Botões sociais removidos da tela de acesso**: "Continue com Google /
  Microsoft" autenticavam como administrador com um clique — qualquer
  visitante entraria no painel. Voltam apenas com OAuth real (Fase 2).
- **Persistência administrativa preservada**: ao mudar `CATALOG_VERSION` o
  navegador não descarta mais o trabalho do painel — um "merge" incorpora o
  catálogo novo mantendo edições, itens criados pelo admin e exclusões
  (túmulos em `jm-musica:v2:tombstones`), sem ressuscitar faixas apagadas.
- **Contagem de plays honesta**: a faixa só contabiliza 1 reprodução após
  10 s contínuos de execução (clique + troca imediata não conta mais).
- **Feedback em falhas de `play()`**: rejeições reais (404, rede) mostram
  toast e caem para o modo simulado; AbortError da troca de faixa continua
  sendo descartado.
- **Toast**: id monótono e guard de expiração — notificações antigas não
  removem mais notificações novas em atualizações rápidas.
- **Script de verificação reescrito** (`scripts/verify-audio-urls.mjs`):
  importa `mockData.js` como módulo ESM (fim das falhas de regex com
  apóstrofos tipo "Let's Go!"), com timeout, retentativas, verificação de
  capas, relatório de faixas pendentes/durações 30s/caminhos suspeitos.

### Melhorias na Fase 1
- **Volume e mudo persistidos** no navegador (sobrevivem ao refresh).
- **Repetição em 3 modos** no player desktop: desligada → repetir fila →
  repetir faixa atual (ícone `Repeat1`), com `aria-label`/`title` claros.
- **`og:url` e imagens OG absolutas** para compartilhamento (trocar o domínio
  em `index.html` se o site ganhar domínio próprio).
- **`allowedHosts` restrito** no dev/preview do Vite (localhost, hosts do
  preview e `.vercel.app`) — recomendação de segurança da auditoria.
- **`format.js` blindado**: moeda/duração inválidas ou negativas viram zero,
  `uid()` ignora ids não numéricos e o SVG placeholder escapa XML.
- Menu mobile do visitante sem "Painel" e com botão "Entrar (admin)".

### Corrigido nesta auditoria
- **IDs duplicados de faixas** no catálogo publicado (coletânea `The Best Of`
  usava IDs 399–423 que já existiam em outros álbuns) — renumerados para
  500–524; o colchão quebrava favoritos, seleção e as chaves do React.
- **41 endereços de MP3 quebrados (404 no R2)**, detectados verificando uma a
  uma todas as faixas do catálogo:
  - **13 arquivos estavam com o nome errado** e foram localizados no bucket
    (ex.: `pa-lavra.mp3` → `palavra.mp3`, `anonimato-fama.mp3` →
    `anonimato-e-fama.mp3`, `ser-pedra.mp3` → `ser-pedra-elly-matthos.mp3`,
    `olhos.mp3` e `momento.mp3` que estavam em outra pasta do catálogo);
  - **28 arquivos nunca foram enviados ao R2** (Íntima Relação, O Despertar,
    Ocultos da Alma, Mentalidade de Ouro Vol. 5, Tornado da Arte, Razão do
    Coração etc.) — as faixas foram mantidas no catálogo em **modo simulado**,
    sem toast de erro a cada toque; a lista completa aparece ao rodar
    `node scripts/verify-audio-urls.mjs`.
- **Duração zerada** da faixa “20 Conquistar” (The Best) — preenchida com a
  duração real do arquivo (178 s).
- **Player mobile** redesenhado como cartão estilo notificação de mídia
  (One UI/Spotify) com botão de fechar, corrigindo sobreposição de conteúdo.
- Limpeza do repositório: `dist/` e CSS compilado na raiz removidos do
  versionamento; `.gitignore` reforçado (`dist/`, `.env*`).

### Melhorias nesta auditoria
- **“Tocando agora”** no menu lateral e no cabeçalho mobile (ponto pulsante +
  título da faixa em reprodução).
- **Cartão do player mobile** estilo notificação de mídia do Android: capa de
  fundo escurecida, artista no topo, progresso com tempos nas pontas e botão
  circular branco de fechar.
- **Atalhos de teclado** no desktop: `Espaço` tocar/pausar, `←`/`→` recuar/avançar 5 s
  (desativados em campos de formulário e botões).
- **Título da aba** sincronizado com a faixa em reprodução.
- **Prévia em compartilhamento** (WhatsApp/redes): `og:image` 1200×630 gerada
  (`public/og-image.jpg`), tags Twitter Card e `preconnect` ao CDN do R2.
- Catálogo **versionado** (`CATALOG_VERSION`) e tratamento de erros de áudio
  (AbortError descartado, faixa antiga não marca falha da atual).
- **Favicon com o avatar do artista**: o ícone azul de música da aba do
  navegador (e do aviso "esta guia está reproduzindo áudio" do Chrome) foi
  substituído pelo avatar de Joseph Matthos — `favicon.ico` multiresolução,
  PNGs 16/32/48/96 e `apple-touch-icon.png` gerados a partir de
  `public/avatar.webp`.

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

O site é **público**: qualquer visitante navega pelo catálogo, ouve as faixas
com MP3 cadastrado, favorita e compra na loja (demonstração). O **Painel**
administrativo exige a sessão do administrador — o login aceita apenas o
e-mail `emerson.mattos00@gmail.com`, definido em `Login.jsx` e `App.jsx`.
Sessões salvas de outros e-mails são descartadas automaticamente ao carregar
o site. A autenticação é local (demonstração); validação com servidor entra
na Fase 2.

## Funcionalidades

- **Login** com validação real de e-mail, arte `tema.webp` no painel esquerdo
  e botões sociais simulados. As imagens de identidade (`tema.webp` e
  `avatar.webp`) ficam em `public/` — vão junto no deploy, sem depender de
  serviço externo — com reserva automática para as cópias no Cloudflare R2
  e, por fim, o gradiente azul/roxo.
- **Player**:
  - desktop: barra fixa no rodapé — progresso no topo (parte tocada branca),
    controles à esquerda (aleatório, anterior, play/pause, próxima, repetir),
    capa, título/álbum, tempo atual/total, fila de reprodução, volume com mudo
    e fechar;
  - celular: cartão no estilo da **notificação de mídia do Android**
    (One UI/Spotify) com capa de fundo escurecida e botão de fechar;
  - faixas com **Endereço do áudio (MP3)** tocam o arquivo real do R2; sem
    áudio, o tempo é simulado a partir da duração cadastrada;
  - **cada faixa tocada incrementa o contador de plays** de verdade;
  - **Media Session API**: controles e capa na notificação/tela de bloqueio do
    celular, com posição animada e botão de fechar (`stop`).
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
scripts/
  verify-audio-urls.mjs # confere se todos os MP3 cadastrados existem no R2
  fill-durations.mjs    # preenche as durações reais dos MP3 no mockData.js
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

## Infraestrutura — Neon PostgreSQL (v2.4.0)

Decisão arquitetural vigente: o navegador conversa com a **API Node**
(`server/`), que conversa com o **Neon (PostgreSQL)**; áudio, capas e prévias
ficam no **Cloudflare R2** (URL assinada após autorização). A fonte atual do
catálogo continua sendo `mockData.js` até a migração ser conferida no Neon.

- Guia completo do zero ao catálogo no banco: `docs/GUIA-MIGRACAO-NEON.md`
- Relatório da preparação e dos testes: `docs/RELATORIO-PREPARACAO-NEON.md`
- Conferência do catálogo (433 faixas / 38 álbuns): `docs/relatorio-conferencia-catalogo.md`

```bash
npm run migrate:report   # valida o catálogo e (re)gera relatório + seeds
npm run migrate:schema   # aplica server/db/migrations/001_schema.sql (exige .env)
npm run migrate:apply    # grava o catálogo no Neon (IDs preservados)
npm run server           # sobe a API em http://localhost:8787
```

Autenticação via **Better Auth** integrado ao Neon (tabelas no PostgreSQL,
perfis sincronizados em `profiles`); assinaturas e aluguéis com validade
SEMPRE calculada no servidor (6 níveis de aluguel — seção 22 da auditoria).

## Autor

© Emerson José de Mello Mattos — Joseph Matthos. Todos os direitos reservados.
