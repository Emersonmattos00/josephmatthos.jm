# Joseph Matthos Música

Site oficial do artista **Joseph Matthos** — catálogo de faixas e álbuns com player
de música, favoritos sincronizados em conta, assinaturas, aluguel de faixas,
loja oficial e painel administrativo, tudo em uma SPA React + Vite + Tailwind
CSS integrada à API Node.

Versão 2.9.0 — **Fases 1, 2 e 3 concluídas + Rádio + Playlists + Redes sociais** (catálogo `2026-12-24-v10`: 433 faixas com áudio, 0 simuladas):

- **Fase 1** — estabilização do frontend (persistência, regras de negócio, player);
- **Fase 2** — infraestrutura (API Node em `server/`, Neon PostgreSQL, Better
  Auth, streaming com URL assinada do R2, webhook de pagamentos com HMAC);
- **Fase 3** — **integração frontend ↔ API**: sessão real (entrar/criar conta),
  favoritos no banco com sincronização, histórico de reprodução no servidor,
  streaming autorizado e página **Conta** com assinaturas (4 planos) e aluguéis
  (6 prazos). Sem API no ar, o site continua funcionando como antes (catálogo
  embutido + `localStorage`) — modo híbrido sem regressão.

### Playlists do usuário (v2.7.0 — 23/12/2026)

Nova página **Playlists** no menu — sistema irmão dos Favoritos, com gestão
completa:

- **Criar / renomear / excluir**: botão "Nova playlist" (nome até 100
  caracteres), lápis de renomear na lista e no editor, exclusão com
  confirmação explícita (mostra quantas faixas serão perdidas).
- **Adicionar faixas de qualquer tabela**: ícone de lista ao lado do coração
  (Faixas, Álbuns, Favoritos e Início) abre o seletor — lista as playlists
  existentes com aviso de "já está nesta playlist" e permite **criar nova e
  já enviar a faixa** em um passo.
- **Editor da playlist**: faixas em ordem numerada com setas ↑/↓ para
  reordenar (ordem vale para "Tocar playlist"), remoção por faixa (X) e
  contagem/estado de sincronização.
- **Tocar playlist como fila**: respeita a ordem salva; shuffle e repeat do
  player continuam funcionando dentro da fila da playlist. Tocar uma faixa
  fora dela devolve o contexto à fila geral do catálogo. Rádio e playlist
  não dividem a fila — começar uma encerra a outra sem ruído.
- **Híbrido como os favoritos**: base `localStorage` (`jm-musica:v2:`)
  sempre; com sessão, sincroniza com o banco — união por nome, playlists
  só-locais são criadas no servidor, faixas só-locais enviadas (nada é
  apagado em silêncio). Falha da API avisa e mantém a cópia local.
- **Backend completo** (`server/routes/playlists.js`): GET com faixas
  ordenadas · POST criar · PATCH renomear · PUT ordem completa (valida ids e
  duplicados) · POST adicionar (re-numera 1..n em transação) · DELETE faixa
  (re-numera) · DELETE playlist (CASCADE). Escopo de dono em tudo (seção 21).
- **Novos testes** em `npm run test:server`: visitante 401 · criar 201 ·
  adicionar/listar · PUT reordena e devolve na ordem · PUT com faixa
  inexistente 400 · renomear · remover faixa · excluir · excluída não volta.

### Rádio Joseph Matthos (v2.6.0 — 23/12/2026)

Nova página **Rádio** no menu: todo o catálogo embaralhado em uma sequência
contínua, estilo estação de rádio.

- **Rotação completa**: todas as faixas publicadas **COM áudio** (na época, 406; hoje 433 —
  o número é calculado dinamicamente; cresce sozinho quando novas faixas
  ganharem MP3). Faixas simuladas ficam de fora: rádio só toca música real.
- **Embaralhamento sem repetição**: Fisher-Yates no SERVIDOR (`GET /api/radio`)
  para assinantes; a sequência percorre a fila inteira antes de repetir
  alguma faixa e, ao completar o ciclo, recomeça automaticamente com uma
  nova ordem — a rádio nunca para.
- **Exclusiva para assinantes** (seção 21): a decisão é do servidor —
  assinatura ativa (qualquer plano: mensal/trimestral/semestral/anual) ou
  papel admin. Visitante → 401; logado sem plano ativo → 403
  `PREMIUM_REQUIRED` e a página mostra a oferta de planos (Conta).
  Cada TOQUE segue autorizado individualmente por `/api/stream/:id` (URL
  assinada do R2, faixa completa para o assinante).
- **Modo demonstração (híbrido, sem regressão)**: com a API fora do ar, a
  rádio roda sobre o catálogo embutido com aviso honesto "demonstração" —
  igual ao restante do site neste modo.
- **Controles próprios**: faixa no ar com selo **NO AR**, lista "A seguir na
  rotação" (5 próximas com capas), botões Pausar/Próxima, **Nova sequência**
  (reembaralha na hora) e **Sair da rádio**. Play/pause/próxima/anterior do
  PlayerBar e da Media Session (celular) seguem a rotação da rádio;
  repetição "uma faixa" é ignorada enquanto a rádio está no ar.
- **Novos testes** em `npm run test:server`: visitante → 401 · logado sem
  assinatura → 403 `PREMIUM_REQUIRED` · webhook ativa assinatura → 200 com
  rotação sem repetição · mesma rotação em ordens diferentes (shuffle real).

### Integrado na Fase 3 (22/12/2026)

Frontend conectado à API mantendo o modo local como base (zero regressão):

- **Sessão real (Better Auth)**: a tela de acesso ganhou as abas **Entrar** e
  **Criar conta** (nome, e-mail, senha mín. 8). O papel que libera o Painel
  vem do servidor (`/api/me` → `profiles.role`) — e-mail sozinho não concede
  mais nada. Sem API, o acesso administrativo de demonstração permanece.
- **Página Conta** (nova, só para quem está logado): dados da sessão, planos
  de assinatura (mensal/trimestral/semestral/anual) e aluguel de faixas com os
  6 prazos do servidor (24h/48h/3d/5d/10d/15d), lista "Seus aluguéis" com
  prazo e status, histórico de assinaturas. Solicitação fica **pendente** até
  o webhook do gateway confirmar — nenhuma cobrança é receita real.
- **Favoritos no banco**: com sessão, cada coração grava no Neon
  (POST/DELETE `/api/favorites`) e ao entrar o app une o que estava no
  navegador com o que está na conta (só-locais são enviados ao servidor).
  Visitante e offline continuam 100% `localStorage`.
- **Streaming autorizado**: logado, o áudio sai de `/api/stream/:id` (302 para
  URL assinada do R2 — prévia ou faixa completa conforme assinatura/aluguel
  validados NO SERVIDOR). Falha da origem autorizada (sem direito, prévia
  ausente, rede) volta automaticamente para a URL pública — o áudio aberto
  atual segue como base até o R2 privado virar política de deploy.
- **Histórico de reprodução**: após 10 s de execução o front registra
  `POST /api/tracks/:id/plays` (visitante também, `user_id NULL`), além do
  contador local existente.
- **Proxy de dev `/api`**: o Vite repassa a mesma origem para a API — sem
  CORS e com os cookies do Better Auth funcionando (`vite.config.js`).
- **`/api/me`** (nova rota): usuário, papel, assinatura ativa e aluguéis
  ativos numa única chamada para renderizar a interface logada.
- **Utilities**: `npm run pay:confirm` dispara o webhook assinado (HMAC) para
  confirmar pedidos pendentes em teste — em produção quem chama é o gateway;
  `npm run set-admin <email>` promove/demota o papel no banco.
- **Origens confiáveis**: `BETTER_AUTH_TRUSTED_ORIGINS` no `.env` autoriza as
  origens do navegador nos endpoints `/api/auth/*`.

### Corrigido na auditoria v2.4.1 (22/12/2026)

Auditoria completa do branch `main` com PostgreSQL 17 real + API no ar
(smoke test `npm run test:server`: **26/26 verificações OK**):

- **Regressão de catálogo revertida**: 3 faixas tinham voltado ao áudio real
  apontando para arquivos que NÃO existem no R2 (HTTP 404) — #131 "Jardim do
  Coração", #261 "Amor no Céu" e #265 "Onde Está o Homem?" voltaram ao modo
  simulado; as faixas #263 "Eclipse" e #269 "Sua Consciência" foram mantidas
  no áudio real (arquivos presentes, HTTP 200). Catálogo revalidado faixa a
  faixa no bucket: **406 MP3 OK · 27 simulados · 0 erros · 38 capas OK**.
- **`CATALOG_VERSION` bumpado** (`2026-12-22-v9`): a mudança do catálogo
  havia sido commitada SEM bump — visitantes com cache antigo nunca receberiam
  as 5 correções (o merge preserva cópias armazenadas por id).
- **`account.accountId` no schema do Better Auth**: a tabela `account` do
  `001_schema.sql` usava `providerAccountId` (modelo v1.2); o Better Auth 1.7
  espera `accountId` — com o schema antigo a API MORRIA no primeiro acesso
  (`SCHEMA_MISMATCH`). Corrigido e conferido com o gerador oficial
  (`getMigrations`): **zero drift**. `verification.createdAt/updatedAt`
  também ganharam NOT NULL.
- **`.env` carregado do lugar certo**: a API recomendava `cd server && npm
  start`, mas `dotenv/config` lia o `.env` do CWD — o servidor saía do ar com
  "variáveis ausentes" mesmo com o `.env` preenchido na raiz. Agora
  `server/env.js` (primeiro import, imune ao hoisting de ESM) carrega a raiz
  com fallback para `server/`; os scripts `migrate:*` também passaram a ler
  o `.env` da raiz.
- **Verificações dinâmicas na migração**: `migrate-catalog-to-neon.mjs`
  exigia 404/29 fixos — o dry-run FALHAVA com o catálogo atual (406/27).
  As contagens de áudio agora seguem o `mockData` corrente (referência
  histórica mantida no relatório JSON).
- **Seeds e relatório de conferência regenerados** do catálogo v9
  (`002_seed_albums.sql`, `003_seed_tracks.sql`, `docs/relatorio-conferencia-catalogo.*`).
- **Limpeza do repositório**: removidos 7 arquivos-lixo de 1 byte
  (`t.js`/`T.js`/`t.ts`/`t.txt` espalhados), o CSS compilado na raiz
  (`index-BOUbIlB1.css`), `dist/` commitado e a função Vercel legada
  `api/save-data.js` (escrevia dados arbitrários no R2 com `ADMIN_TOKEN`;
  nunca foi chamada pelo frontend — superfície de ataque sem uso). A
  dependência `@aws-sdk/client-s3` saiu da raiz (continua só no `server/`).
- **Teste de fumaça da API no repositório** (`scripts/test-server.mjs`,
  `npm run test:server`): 26 verificações reprodutíveis — saúde, catálogo,
  404s, matriz de acesso do streaming (seção 21), 6 níveis de aluguel
  (seção 22), 4 planos, webhook com HMAC (inválida → 401; payload
  desconhecido → 400) e, com credenciais de teste, cadastro Better Auth +
  favoritos + aluguel 24h ativado por webhook com `expires_at` calculado no
  servidor e liberação de URL assinada (302).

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
npm run dev      # desenvolvimento (http://localhost:3000 — proxy /api → API)
npm run build    # produção (gera dist/)
npm run preview  # serve o build de produção (com proxy /api)
```

Com a API no ar (recomendado — liga contas, favoritos no banco, assinaturas,
aluguéis e streaming autorizado):

```bash
cp .env.example .env        # preencha DATABASE_URL/DIRECT_URL, segredos e R2
npm run migrate:schema      # cria as tabelas (idempotente)
npm run migrate:apply       # grava o catálogo (38 álbuns · 433 faixas)
npm run server              # API em http://localhost:8787
npm run dev                 # front em http://localhost:3000 (proxy /api)
```

Sem a API, tudo continua funcionando de forma autônoma: catálogo embutido
(`mockData.js`), dados no `localStorage` (prefixo `jm-musica:v2:`) e acesso
administrativo de demonstração.

> **Produção**: sirva o `dist/` estático e coloque a API atrás do MESMO
> domínio no caminho `/api/*` (Vercel rewrites, Nginx/Cloudflare etc.) — os
> cookies de sessão e o 302 do streaming exigem mesma origem. Adicione a
> origem pública em `BETTER_AUTH_TRUSTED_ORIGINS`.

## Acesso

O site é **público**: qualquer visitante navega pelo catálogo, ouve as faixas
com MP3 cadastrado, favorita e compra na loja (demonstração).

Com a API no ar, **Entrar / Criar conta** é real (Better Auth sobre o Neon):
contas de ouvinte sincronizam favoritos e podem assinar/alugar. O **Painel**
aparece apenas para quem o servidor marca como `role = 'admin'` em
`profiles` — promova com `npm run set-admin emerson.mattos00@gmail.com`
(uma vez, após criar a conta pelo site). Sem API, o login de demonstração
aceita apenas o e-mail do administrador (`Login.jsx`/`App.jsx`).

## Funcionalidades

- **Login** com validação real de e-mail e arte `tema.webp` no painel esquerdo
  (sem botões sociais simulados — removidos na Fase 1). As imagens de identidade (`tema.webp` e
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
- **Favoritos** persistidos por navegador (visitante) e **sincronizados na
  conta no Neon** (logado — união sem apagões; remoção é explícita).
- **Conta** (logado): assinatura com 4 planos, aluguel de faixas com 6 prazos,
  seus aluguéis com prazo/status e histórico de assinaturas — tudo lido do
  servidor; solicitações ficam pendentes até o webhook do gateway confirmar.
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
server/
  index.js              # API Express (auth, catálogo, streaming, assinaturas, aluguéis)
  env.js                # carrega o .env da RAIZ (primeiro import — ordem obrigatória)
  auth/auth.js          # Better Auth sobre o Neon + trustedOrigins + profiles
  db/neon.js            # pool DATABASE_URL (app) + DIRECT_URL (migrações) + tx()
  db/migrations/        # 001 schema · 002/003 seeds · 004 verificação
  middleware/           # authenticate (fail-closed) · authorize (roles) · rateLimit
  routes/               # me · albums · tracks · streaming · favorites · playlists
                        # subscriptions · rentals · admin · webhooks
  services/             # r2 (URL assinada) · payments (HMAC webhook) ·
                        # rentalPlans (6 níveis) · playback · slug
scripts/
  verify-audio-urls.mjs # confere se todos os MP3 cadastrados existem no R2
  migrate-catalog-to-neon.mjs # dry-run/apply da migração do catálogo
  run-migrations.mjs    # aplica server/db/migrations/*.sql no Neon
  test-server.mjs       # teste de fumaça da API (26 verificações)
  dev-confirm-payment.mjs # webhook HMAC de teste (confirma pedidos pendentes)
  set-admin.mjs         # promove/demota role em profiles
  fill-durations.mjs    # preenche as durações reais dos MP3 no mockData.js (requer music-metadata)
src/
  App.jsx               # estado central, player, sessão API, favoritos, navegação
  lib/api.js            # cliente da API (fetch, cookies, timeout, erros tipados)
  components/
    Layout.jsx          # avatar real + marca d'água tema.webp + drawer mobile
    Login.jsx           # entrar/criar conta (Better Auth) + demonstração sem API
    AccountPage.jsx     # assinatura (4 planos) + aluguéis (6 prazos) + histórico
    Home.jsx            # hero, destaque, álbuns, sobre
    TracksPage.jsx      # catálogo com busca
    AlbumsPage.jsx      # grade + detalhe do álbum
    FavoritesPage.jsx   # favoritos persistidos
    StorePage.jsx       # loja com fluxo de compra + CTA assinatura
    AdminPanel.jsx      # estatísticas + CRUD + conteúdo do site
    TrackTable.jsx      # tabela única de faixas (antes: 3 duplicadas)
    PlayerBar.jsx       # barra do player estilo Spotify
    Toast.jsx           # notificações com aria-live
    RadioPage.jsx       # rádio para assinantes (+ demonstração sem API)
    PlaylistsPage.jsx   # playlists do usuário
    PlaylistPicker.jsx  # seletor "adicionar à playlist"
    SocialLinks.jsx     # redes sociais oficiais (hero, ícones 28×28)
  hooks/
    useLocalStorage.js  # estado persistido com suporte a versão
  utils/
    format.js           # moeda, duração, datas, busca normalizada
  data/
    mockData.js         # catálogo real (R2) + CATALOG_VERSION
    socialLinks.js      # links oficiais das redes sociais
```

## Infraestrutura — Neon PostgreSQL (v2.4.0)

Decisão arquitetural vigente: o navegador conversa com a **API Node**
(`server/`), que conversa com o **Neon (PostgreSQL)**; áudio, capas e prévias
ficam no **Cloudflare R2** (URL assinada após autorização). A fonte atual do
catálogo continua sendo `mockData.js` até a migração ser conferida no Neon.

- Guia completo do zero ao catálogo no banco: `docs/GUIA-MIGRACAO-NEON.md`
- Relatório da preparação e dos testes: `docs/RELATORIO-PREPARACAO-NEON.md`
- Conferência do catálogo (433 faixas / 38 álbuns / 433 com MP3 na v10; o relatório em `docs/` é da v9, 406 com MP3): `docs/relatorio-conferencia-catalogo.md`
- Schema conferido contra Better Auth 1.7.31 (zero drift) e API testada contra
  PostgreSQL 17 real — smoke test 26/26 (`npm run test:server`).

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
