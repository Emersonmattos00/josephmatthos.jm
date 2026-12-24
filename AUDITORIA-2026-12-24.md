# Auditoria completa arquivo a arquivo — Joseph Matthos Música

**Data:** 24/12/2026 · **Versão:** 2.8.2 → **2.9.0** · **Catálogo:** `2026-12-24-v10`
**Pacote auditado:** `josephmatthos.jm-main` (107 arquivos) — frontend React+Vite, API Node em `server/`, catálogo, migrations Neon, scripts e documentação.
**Método:** três frentes em paralelo (frontend · backend/segurança · dados/config/docs), cada arquivo lido por inteiro; correções aplicadas direto no código; validação final com instalação de dependências, build de produção e checagem de sintaxe. As tabelas completas arquivo a arquivo estão nos apêndices A–C.

## Resumo executivo

| Frente | Arquivos auditados | Corrigidos | Novos | Removidos |
|---|---|---|---|---|
| Frontend | 39 | 24 | — | 1 (CSS órfão na raiz) |
| Backend/segurança | 29 | 26 | 5 (3 scripts que faltavam + validação + confirmação) | — |
| Dados/config/docs | 38 | ver apêndice C | — | — |
| Fechamento (coordenação) | — | versão, dependência, migração 005 | 1 migração SQL | `api/save-data.js`, `docs/t.js`, `dist/` obsoleto |

**Catálogo depois das correções:** 38 álbuns · 433 faixas · **433 com áudio / 0 simuladas** · 404/404 endereços de MP3 distintos respondendo HTTP 200 · 38/38 capas OK · 0 ids duplicados · 0 faixas órfãs.

## Achados críticos e altos (todos corrigidos)

1. **Crítico — sobrescrita sem autenticação** (`api/save-data.js`): sem `ADMIN_TOKEN` configurado, requisição sem token era autorizada (`undefined === undefined`) e gravava JSON no R2. Arquivo **removido** do pacote. ⚠️ Ação do dono: revogar `ADMIN_TOKEN` e as credenciais R2 do ambiente serverless, se ainda existirem, e confirmar que a função não está publicada.
2. **Crítico — webhook de pagamento sem idempotência**: replay do mesmo pagamento criava novo aluguel/assinatura e estendia validade. Agora `paymentRef` é obrigatório como chave de idempotência, com travas contra webhooks concorrentes, renovação somando a partir do fim da assinatura vigente, e índice único no banco (migração 005) como defesa em profundidade.
3. **Alto — vazamento de áudio privado via chave R2**: `coverKey` apontando para a área privada entregaria o MP3 pela URL pública da capa; `audioKey` com `../` escapava do prefixo. Validação nas rotas admin + defesa em profundidade no serviço R2 (TTL limitado, capa nunca aponta para área privada).
4. **Alto — TLS do banco sem verificação** (risco de interceptação na conexão com o Neon) e **login sem limite de tentativas** (o limitador existia mas nunca era aplicado). Ambos corrigidos; cabeçalhos de segurança e `no-store` adicionados.
5. **Alto — scripts escreviam em produção sem confirmação** (migrações, `--reset`, gravação do catálogo mesmo com verificações reprovadas). Agora pedem confirmação mostrando o destino mascarado (ou `--yes` em automação), com checksum de migração aplicada.
6. **Alto — 6 faixas com URL 404** e **77 durações erradas** no catálogo (ex.: faixa de 421 s cadastrada como 30 s). URLs corrigidas para os arquivos reais e durações conferidas arquivo a arquivo; seeds do banco estavam dessincronizados (41 divergências — 27 faixas ficariam sem áudio no banco) e foram regenerados e tornados idempotentes de verdade.
7. **Alto — herança entre contas no navegador**: favoritos/playlists de uma conta eram sincronizados para a próxima conta no mesmo aparelho. Logout agora limpa os dados locais.
8. **Alto — rádio premium liberável por erro**: erro do servidor caía em modo demonstração sem autorização. Só indisponibilidade de rede faz isso agora.
9. **Médio-alto — perda de dados silenciosa** (sync de playlists descartando itens, poda apagando faixas despublicadas, "pausar" reiniciando), **ids de playlist duplicados** e **localStorage corrompido derrubando o site**: corrigidos com sanitização e revisão da lógica de sincronização.
10. **Scripts referenciados e inexistentes** (`test:server`, `pay:confirm`, `set-admin`): implementados com travas de segurança (confirmação, recusa em produção, não demove o último admin, teste somente-leitura). `music-metadata`, exigido por `fill:durations`, entrou como devDependency.

## Mudanças de contrato (revisar antes de publicar)

- Webhook exige `paymentRef` (string ≤128, estável por pagamento); replay retorna o registro original com `duplicate: true`. O gateway real (Fase C) precisa enviar esse campo e assinar o corpo bruto com HMAC-SHA256 hex em `x-jm-signature`.
- `api/save-data.js` removido (nenhum chamador conhecido).
- Scripts que escrevem pedem confirmação ou `--yes`.
- TLS do Postgres verifica certificado por padrão; Postgres local autoassinado exige `PGSSL_REJECT_UNAUTHORIZED=false`.
- Respostas de erro mais corretas: filtro de álbum inválido → 400; favoritar/play em faixa inexistente → 404; contagens do admin como números.
- Logout limpa favoritos/playlists locais (comportamento seguro contra herança entre contas).
- **Migração nova `005_auditoria_2026_12_24.sql`**: aditiva e idempotente (CHECKs, índices de FK, índices únicos de `payment_ref`). A `001` foi mantida byte a byte como no original para não quebrar o checksum de bancos já migrados. Se houver `payment_ref` duplicado histórico, a migração emite WARNING e não cria aquele índice — limpe os duplicados e recrie.
- `dist/` obsoleto removido do pacote (era build anterior a Rádio/Playlists). Gere com `npm run build`. `node_modules/` também não vai no ZIP: `npm install` na raiz e em `server/`.

## Validação executada no fechamento

- `npm install` na raiz e em `server/` (locks regenerados; `better-auth` com piso `^1.7.0`, compatível com o schema; `music-metadata ^13.7.0` adicionado e import conferido).
- `npm run build` ✅ — 1.599 módulos, bundle JS 370 KB (105 KB gzip), CSS 35 KB (7 KB gzip). O tamanho vem do catálogo embutido; code-splitting do painel admin é melhoria futura sugerida.
- `node --check` em todos os `.js`/`.mjs` de `src/`, `server/` e `scripts/` ✅.
- Catálogo carregado e conferido por código: v10, 38 álbuns, 433 faixas, 433 com áudio, 433 ids únicos ✅.
- Não executado: servidor contra banco real e `npm audit` (endpoint do registro retornou erro neste ambiente) — rodar `npm run test:server` com a API no ar após publicar.

## Pendências que dependem de decisão do dono

**Produto/fluxo**
1. Painel admin só grava no `localStorage` e nunca chama as rotas admin do servidor — edições não chegam aos visitantes nem ao banco. Integrar é a maior pendência estrutural.
2. Login de demonstração sem senha (e-mail do admin visível no bundle) libera o painel local quando a API está fora do ar: manter, exigir senha ou remover?
3. Loja é compra simulada que marca pedido como "Pago" e baixa estoque local, sem pagamento/servidor. Definir fluxo real (Fase C, junto do gateway).
4. Sem roteamento por URL: sem link direto para álbum/faixa, botão voltar não navega entre seções, SEO por página inexistente.
5. Domínio OG/canonical ainda é o preview `*.vercel.app` — trocar pelo domínio definitivo.
6. Preços de planos/aluguéis não aparecem na Conta; textos hardcoded ("4 planos e 6 prazos") podem divergir do servidor.

**Catálogo (conferência humana)**
7. 4 pares de URL duplicada suspeitos (títulos/durações diferentes para o mesmo arquivo): #190/#108, #191/#100, #124/#89, #120/#336. Os outros 25 pares são coletâneas legítimas.
8. Divergências grandes de duração corrigidas podem indicar arquivo trocado, não só duração errada — lista no apêndice C.
9. Todos os álbuns com `year: 2026`; 6 produtos sem imagem.

**Segurança/operação**
10. Revogar `ADMIN_TOKEN`/credenciais serverless do antigo `api/save-data.js` (item 1 acima).
11. Rate limit é em memória por instância; em múltiplas instâncias/serverless, limitar também no proxy/gateway e conferir `TRUST_PROXY` conforme o deploy.
12. Sessão de 30 dias sem verificação de e-mail/2FA — avaliar reduzir e exigir reautenticação para ações admin.
13. `vite.config.js` expõe o dev server em `0.0.0.0` com hosts amplos (provavelmente para o preview) — restringir a `localhost` se não for necessário. Nunca usar o dev server em produção.
14. Alvos de toque de 28–32 px (redes sociais a pedido do artista) abaixo dos 44 px recomendados; `tema.webp` (147 KB) como marca d'água em toda página.

---

# Apêndice A — Frontend (arquivo a arquivo)

# Auditoria frontend — arquivo a arquivo

Partição auditada: `src/App.jsx`, `src/main.jsx`, `src/index.css`, `src/components/**` (16), `src/hooks/**` (1), `src/lib/**` (1), `src/utils/**` (1), `index.html`, `vite.config.js`, `tailwind.config.js`, `postcss.config.js`, `index-BOUbIlB1.css` (raiz), `public/**` (9, só verificação), `dist/**` (3, só relatório).
**Total: 39 arquivos auditados; 24 alterados + 1 removido (CSS órfão).** Sem `npm install`/build (coordenador). `node --check` OK nos `.js` puros; JSX não passa no `node --check` (esperado). Contrato da API conferido em `server/routes/**` e `server/index.js` (somente leitura). Sem `dangerouslySetInnerHTML`/`innerHTML`/`eval` em todo o front.

| Arquivo | Veredito | Achados e correções aplicadas (linha aproximada, arquivo original) |
|---|---|---|
| `src/App.jsx` | corrigido | **Estado persistido sem sanitização**: `tracks`/`albums`/etc. em formato antigo/corrompido no localStorage derrubavam o site (`.find`/`.filter` em não-array); `volume` fora de 0–1 fazia `audio.volume` lançar `IndexSizeError`. Adicionados sanitizadores por chave (~L27–50, L70–94, L204). **Merge do catálogo** duplicava item se `adminAdded` contivesse id do catálogo novo (~L108–128) — deduplicado. **Corrida de sessão**: resposta antiga de `/api/me` podia sobrescrever login/logout mais recente — guarda por geração (~L172). **Media Session**: `play`/`pause` do sistema eram *toggle* (mandar "play" já tocando pausava) — comandos absolutos (~L720). **Atalhos de teclado** interceptavam Ctrl/Cmd+setas, repetição e o slider de progresso (seek dobrado, 10s) (~L800). **Rádio**: erro HTTP do servidor (500) e lista vazia caíam em "demonstração local", furando o premium sem autorização; agora só `ApiUnavailableError` cai no híbrido; ids deduplicados e restritos à fila visível; clique duplo protegido; fila vazia em next/prev não quebra (~L401–530). **Tocar faixa do catálogo não encerrava a rádio** (próxima pulava para a rotação) (~L1129); toque dentro de playlist agora mantém a playlist como fila; botão "Pausar playlist" reiniciava a playlist — agora pausa/retoma. **Logout**: `finally` antigo podia apagar um login novo; favoritos/playlists da conta ficavam no navegador e seriam herdados/sincronizados pela próxima conta no mesmo navegador — limpos no logout com API; `plSyncedForRef` não era resetado (~L887). **Sync favoritos/playlists**: sem guarda de troca de conta no meio da sincronização; playlists casavam só por nome (duplicadas locais eram descartadas, edições/criações durante o sync se perdiam) — casa por id, consome uma local por servidor e preserva criadas durante o sync (~L940, L1137). **Id local de playlist duplicava** (`uid` ignorava ids `local-…`, gerando `local-1` repetido) — id único com timestamp+aleatório (~L997). "Adicionar à playlist" dizia "movida para o fim" mas não movia localmente (~L1046). Excluir/remover da playlist falhava em silêncio no servidor — agora avisa (~L1040). **Poda de playlists apagava faixas apenas despublicadas** (perda permanente) — só órfãs (~L1200). **Loja**: compra usava preço/nome da prop antiga, aceitava estoque/preço `NaN`/negativo e gerava id de pedido de closure velha (~L1221). **CRUD**: `data` podia sobrescrever `id`/`plays`; editar item inexistente mostrava sucesso — validado (~L1250). Excluir faixa não limpava playlists/rádio/contexto (~L1267). **Áudio**: `onError` tratava erro de fonte antiga como falha da atual (comentário dizia ignorar, código não ignorava) — compara com a fonte esperada; `timeupdate` re-renderizava o App ~4×/s — throttle de 0,25s (~L1384). Seek sem clamp/`NaN` (~L383); volume sem clamp. Fila do player mostrava sempre a fila geral (não rádio/playlist) e selecionar faixa da rádio não atualizava a posição. Picker abria com faixa inexistente. Texto "favorito(s)… sincronizado(s)" pluralizado. Import `React` morto removido. |
| `src/main.jsx` | corrigido | Watchdog liberado logo após `render()` (antes da montagem real) — movido para `componentDidMount` (~L120). "Limpar dados locais" fazia `sessionStorage.clear()` (apagava dados de qualquer app na origem) — só chaves `jm-musica:` (~L37). Tela de erro sem `role="alert"`, botões sem `type`, `#root` ausente sem guarda. |
| `src/index.css` | corrigido | Sem `color-scheme: dark` (controles nativos/scrollbar podiam vir claros). `prefers-reduced-motion` não cobria `scroll-behavior`. Restante OK (foco visível, equalizador). |
| `src/components/AccountPage.jsx` | corrigido | `Promise.all`: uma rota falhando escondia planos/aluguéis válidos — `allSettled` com erro só se tudo falhar (~L48). Sem guarda de corrida/troca de conta (dados da conta anterior podiam aparecer) (~L43). Checkout de assinatura e aluguel podiam rodar juntos e sobrescrever `checkoutBusy`; plano já ativo era clicável (checkout duplicado); após solicitar, a lista não recarregava (pendente invisível) (~L84, L264). Níveis de aluguel tinham fallback hardcoded quando o servidor retornava vazio — contradiz "servidor é a fonte" e podia enviar nível inválido (~L345). Aluguel aguardando pagamento aparecia como "Expirado"; status `pending` de assinatura aparecia em inglês cru (~L419, L451). Prop `albums` morta removida; loading/erro sem `role`. |
| `src/components/AdminPanel.jsx` | corrigido | URLs de áudio/capa/banner/imagem sem validação (`javascript:`/`data:` salvos e renderizados; `noValidate` anulava o `type=url`) — validação http(s)/caminho local (~L242–374). Título de álbum duplicado e ordem duplicada no álbum não eram barrados (relação por título ficava ambígua). Preço `Infinity` passava. Formulário do site quebrava com `.trim()` se `siteConfig` viesse sem chaves (~L357). Select de álbum/categoria perdia valor atual desconhecido ao salvar. Estatísticas somavam strings (`plays`/`total`) e contavam estoque `NaN`; contagem de faixas por álbum só por título; capa vazia gerava `<img src="">` quebrado; `order.items` ausente quebrava a aba Pedidos. Abas sem navegação por setas/Home/End nem roving tabindex (~L405). Import `uid` morto removido; duração/plays via `parseDuration`/número. |
| `src/components/AlbumsPage.jsx` | corrigido | Álbum ocultado abria pelo detalhe se estivesse selecionado ao despublicar (~L27). Duração total ignorava formato `"m:ss"`; plays somavam string; ordenação com `order` não numérico. Capas sem dimensões/lazy/fallback de erro (alt redundante dentro de botão rotulado). |
| `src/components/FavoritesPage.jsx` | corrigido | Faixas de álbuns ocultados apareciam nos favoritos (inconsistente com Faixas/fila/Home) — recebe `albums` e filtra (~L20). Texto dizia "salvas neste navegador" mesmo com conta sincronizada. |
| `src/components/Home.jsx` | corrigido | Destaques/hero/contadores incluíam faixas de álbuns ocultados (~L25). Contagem por álbum só por título (duplicados somavam errado). `plays` string concatenava no total. Banner sem fallback de erro; capas sem dimensões/lazy/fallback. |
| `src/components/Layout.jsx` | corrigido | Logo era `div role=button` (Espaço rolava a página, sem semântica de botão) — virou `<button>` (~L127). Gaveta mobile: foco não entrava nem voltava ao botão do menu; sem `aria-controls`/`id` (~L223, L253). Avatar com `alt` redundante e sem dimensões. |
| `src/components/Login.jsx` | corrigido | Login exigia senha ≥8 também para entrar (senha antiga mais curta nunca tentava; quem valida é o servidor) (~L91). Alternador Entrar/Criar conta usava `tablist/tab` sem `tabpanel`/teclado de abas — virou grupo com `aria-pressed` (~L225). Botões do alternador ativos durante o envio (troca de modo no meio da requisição). `aria-invalid` no nome para qualquer erro; dica de senha referenciada mesmo oculta. |
| `src/components/PlayerBar.jsx` | corrigido | `totalSec`/`positionSec`/`volume` inválidos geravam `NaN` em progresso, `aria-valuenow` fora do intervalo e tempos negativos (~L72). Slider sem Home/End/PageUp/PageDown e sem setas verticais (~L106). Fila: `role=listitem` em `<button>` (inválido), sem fechar ao clicar fora/selecionar, sem `aria-haspopup/controls/current` (~L402). Capa desktop sem fallback de erro/dimensões. Seek com largura 0. |
| `src/components/PlaylistPicker.jsx` | corrigido | Modal sem Esc, sem foco inicial, sem prisão de foco (Tab escapava para a página atrás) e sem devolver o foco ao fechar (~L10). |
| `src/components/PlaylistsPage.jsx` | corrigido | Botão da faixa sempre "Tocar"/ícone Play mesmo tocando (clique reiniciava em vez de pausar) (~L186). `selected.trackIds` ausente quebrava o detalhe. Props `favorites`/`onToggleFavorite` mortas removidas. Capa sem lazy/dimensões/fallback; duração `"m:ss"` exibia 0:00. |
| `src/components/RadioPage.jsx` | corrigido | Durante a sonda `/api/health` (`apiChecking`), mostrava a rádio em "demonstração" e permitia iniciar — com API no ar ela é premium e o cartão mudava sob o clique (~L35). Botão "usar controles do player" na verdade alternava play/pause (rótulo mentia) — substituído por texto de estado; prop morta removida (~L243). Erro sem `role="alert"`; capas sem dimensões/lazy/fallback. |
| `src/components/SocialLinks.jsx` | corrigido | `href` sem validar esquema (um `javascript:` vindo dos dados executaria) — só `https://` (~L114). Rótulo "Joseph Matthos no Amazon Music/Apple Music" (gramática) e sem aviso de nova aba. Alvo de toque 28px mantido (pedido do artista, ver pendências). |
| `src/components/StorePage.jsx` | corrigido | Estoque `NaN` exibia "NaN un." e liberava compra (~L64). Pedidos de visitante (`buyer='visitante'`) nunca apareciam e a lista filtrava por e-mail vazio; ordenação por id string; `order.items` ausente quebrava. Imagens sem lazy/dimensões/fallback, `alt` redundante. |
| `src/components/Toast.jsx` | corrigido | Região `aria-live` nascia junto com o texto (leitor de tela frequentemente não anuncia) — região sempre montada; erro agora é `assertive`/`role=alert` (~L32). `message` não-string quebrava (`.length`). |
| `src/components/TrackTable.jsx` | corrigido | Ordenar por duração com `"m:ss"` gerava `NaN` (ordem aleatória) e exibia 0:00 (~L36, L155). `plays` não numérico idem. `aria-sort="none"` em todas as colunas; botão de ordenar sem indicar direção atual; setas lidas pelo leitor de tela. |
| `src/components/TracksPage.jsx` | corrigido | Busca/filtro persistidos sem sanitização (valor antigo não-string/inválido quebrava input/select) (~L25). Contador de resultados sem `aria-live`. |
| `src/hooks/useLocalStorage.js` | corrigido | Troca de chave gravava o valor da chave anterior por cima da nova. `value === undefined` gravava a string `"undefined"`. Sem sincronização entre abas. Sem suporte a `sanitize` (usado agora pelo App/TracksPage) nem `initialValue` função (~L15). |
| `src/lib/api.js` | corrigido | Timeout era cancelado antes de ler o corpo (resposta que trava no body pendurava para sempre) (~L37). Ids interpolados crus na URL (sem `encodeURIComponent`) em favoritos/stream/playlists/plays. `probeHealth` aceitava `status:'ok'` mesmo com `database:'indisponível'` (o servidor responde assim) — site entrava em modo API quebrado em vez do local (~L66). `VITE_API_BASE_URL` com barra final gerava `//api/...`. Favoritos retornavam `NaN`; listas sem garantir array; mensagem de erro não-string quebrava `ApiError`. |
| `src/utils/format.js` | corrigido | `parseDuration('4:')` = 240, `'1:90:00'` aceito, `'1:2:3:4'` aceito (~L36). `formatSeconds('4:00')` = 0:00 e `Infinity` vazava. `uid` ignorava ids `local-123` (causa dos ids duplicados) e usava spread em `Math.max` (estoura pilha em lista grande) (~L78). `albumPlaceholder(null)` quebrava. Testado via node: casos de duração OK. |
| `index.html` | corrigido | `favicon-48.png`/`favicon-96.png` existiam em `public/` mas não eram referenciados. Spinner de boot sem `aria-hidden`; "Carregando…" sem `role=status`; erro de boot sem `role=alert`. Domínio OG fixo de preview da Vercel — ver pendências. |
| `vite.config.js` | atenção | Sem correção: `host: '0.0.0.0'` + `allowedHosts` com `.vercel.app`/`.space-z.ai` expõe o dev server (e o proxy `/api` com cookies) na rede local/qualquer subdomínio dessas plataformas. Provavelmente necessário ao preview do sandbox — decisão do dono. Proxy e portas coerentes com `server/index.js` (8787). |
| `tailwind.config.js` | corrigido | `index.html` usa `class="dark"` mas faltava `darkMode: 'class'` — variantes `dark:` seguiriam `prefers-color-scheme`, divergindo do tema fixo. |
| `postcss.config.js` | OK | tailwindcss + autoprefixer, sem achados. |
| `index-BOUbIlB1.css` (raiz) | corrigido (removido) | CSS gerado órfão (25 KB, hash de build antiga), sem nenhuma referência em `src/`/`index.html`/configs. Removido da cópia de trabalho. |
| `public/apple-touch-icon.png` | OK | 180×180, confere com `sizes="180x180"` do `index.html`. |
| `public/avatar.webp` | OK | 512×512, referenciado em `Layout.jsx` com fallback R2. |
| `public/favicon-16.png` | OK | 16×16, referenciado. |
| `public/favicon-32.png` | OK | 32×32, referenciado. |
| `public/favicon-48.png` | corrigido (referência) | 48×48 íntegro, mas não referenciado — link adicionado ao `index.html`. |
| `public/favicon-96.png` | corrigido (referência) | 96×96 íntegro, mas não referenciado — link adicionado ao `index.html`. |
| `public/favicon.ico` | OK | Ícone válido (16/32), referenciado. |
| `public/og-image.jpg` | OK | 1200×630, confere com `og:image:width/height`. URL absoluta aponta para domínio de preview (pendência). |
| `public/tema.webp` | OK | 1664×928, usado em Layout (marca d'água), Login e banner padrão, com fallback R2. 147 KB carregado em toda página como marca d'água a 7% de opacidade — custo de banda a avaliar. |
| `dist/index.html` | atenção (não editado) | Artefato gerado **obsoleto**: sem meta description/OG/favicon/boot fallback do `index.html` atual. Não editar à mão; regenerar no build ou remover do pacote (`.gitignore` já ignora `dist/`). |
| `dist/assets/index-wPMzqPmA.js` | atenção (não editado) | Build antiga: não contém Rádio nem Playlists (strings ausentes), ou seja, anterior às v2.6/v2.7. Se for servida, o site volta no tempo. Regenerar/remover. |
| `dist/assets/index-DsG_alpv.css` | atenção (não editado) | CSS da mesma build antiga. Regenerar/remover junto. |

## Pendências que dependem de decisão do dono

1. **Painel administrativo só grava no localStorage** (`AdminPanel` + CRUD no `App.jsx`): com a API no ar existem rotas `server/routes/admin.js`, mas o front nunca as chama — editar faixa/álbum/produto/site só muda neste navegador, não para os visitantes nem no banco. Integrar ao servidor é mudança de produto (e decide o destino das edições locais existentes).
2. **Login de demonstração sem senha** (`Login.jsx`/`App.jsx`, API fora do ar): saber o e-mail do admin (exposto no bundle) libera o painel local. É "só local", mas combinado com o item 1 pode confundir. Manter, exigir senha local ou remover o modo demo?
3. **Loja é compra simulada que marca pedido como "Pago"** e decrementa estoque local, sem pagamento nem servidor. O texto da página admite a simulação; o status "Pago" no painel, não. Decidir o fluxo real.
4. **Logout limpa favoritos/playlists locais** (correção aplicada contra herança entre contas). Se o dono preferir manter cópia local após sair, é preciso outro desenho (ex.: guardar por usuário) — o comportamento atual é o seguro.
5. **Domínio OG/canonical** fixo no preview `*.vercel.app` em `index.html` (og:url, og:image, twitter:image). Trocar pelo domínio definitivo quando existir.
6. **Sem roteamento por URL**: a página fica no localStorage — não há link direto para álbum/faixa, botão voltar do navegador não navega entre seções, SEO/compartilhamento por página não existem. Mudança estrutural.
7. **Alvos de toque pequenos** por design (redes sociais 28px a pedido do artista; botões de ação 28–32px nas tabelas/player desktop) — abaixo dos 44px recomendados.
8. **`vite.config.js` exposto** (`0.0.0.0` + hosts amplos) — confirmar se o preview exige; se não, restringir a `localhost`.
9. **Preços de planos/aluguéis não aparecem** na Conta ("valores definidos no gateway") e a Loja anuncia "4 planos e 6 prazos" hardcoded — se o servidor mudar, o texto mente.
10. **`dist/` obsoleto dentro do pacote** e `tema.webp` (147 KB) como marca d'água em toda página: remover/regenerar e otimizar são decisões de deploy/performance.

## Riscos não corrigidos

- **Edições durante a sincronização de playlists** (renomear/adicionar numa playlist já existente enquanto o sync inicial roda) ainda podem ser sobrescritas pelo snapshot — corrigido só para playlists criadas durante o sync e troca de conta. O mesmo vale para remover favorito durante o sync inicial (a união pode re-adicioná-lo). Correção completa exige fila de mutações/versionamento.
- **Contagem de reprodução** conta ao atingir 10s de posição — arrastar o progresso até depois de 10s conta sem ouvir; e o contador local (`plays`) diverge do histórico do servidor.
- **Catálogo, pedidos e configurações vivem no localStorage de cada visitante**: limpar dados do navegador apaga pedidos/edits; outro aparelho não vê nada disso (ver pendência 1). Pedidos guardam e-mail do comprador em texto puro no navegador compartilhado.
- **Áudio público**: sem sessão, o player usa a URL pública do MP3 (`audioUrl`), que qualquer visitante pode baixar/compartilhar — o streaming assinado só vale logado. Se a intenção é proteger o catálogo, isso é decisão de produto/infra (bucket público × privado), não corrigível só no front.
- **Re-render do App inteiro** a cada 0,25s de reprodução (mitigado, não eliminado): estado do player vive no componente raiz; isolar exigiria refatoração.
- **Acessibilidade residual**: gaveta mobile e fila do player não prendem o foco (só o modal de playlist prende); tabelas largas rolam horizontalmente no celular; contraste de textos `zinc-500` pequenos sobre fundo escuro é limítrofe.
- **Sem testes automatizados** no front: as correções foram validadas por leitura, `node --check` nos `.js` e teste manual de `format.js`; o build do coordenador é a primeira compilação JSX.

# Apêndice B — Backend e segurança (arquivo a arquivo)

# Auditoria backend/segurança — relatório parcial

Partição: `server/**` (exceto `server/db/migrations/**` e `server/package*.json`), `api/save-data.js`, `scripts/*.mjs`.
Método: leitura integral de cada arquivo, correções aplicadas diretamente na cópia de trabalho, `node --check` em todos os `.js`/`.mjs` (0 falhas) e teste unitário rápido das funções puras (HMAC, expiração de plano, validação de chaves/ids, slug). Nenhum servidor foi subido e nenhum script com rede/BD foi executado.
Contratos de API preservados, exceto onde o contrato era o bug — itens marcados com ⚠️.

**Resumo: 29 arquivos auditados · 26 corrigidos · 3 sem achados · 5 arquivos criados** (`server/services/validate.js`, `scripts/_confirm.mjs`, `scripts/set-admin.mjs`, `scripts/dev-confirm-payment.mjs`, `scripts/test-server.mjs`).

Severidades: **Crítica** = exploração direta sem credenciais · **Alta** = abuso de pagamento/dados ou quebra relevante · **Média** = validação/robustez · **Baixa** = melhoria.

## Tabela arquivo a arquivo

| Arquivo | Veredito | Achados e correções (severidade) |
|---|---|---|
| `server/index.js` | Corrigido | Rotas de credencial (`/api/auth/sign-in|sign-up`) sem rate limit — o limitador `sensitive` existia mas nunca era usado (**Alta**, força bruta) → aplicado. Webhook sem rate limit e `express.raw` sem teto explícito → `webhook` 120/min + `limit:'64kb'`. Sem cabeçalhos de segurança e respostas cacheáveis (sessão/redirect p/ URL assinada) → `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Cache-Control: no-store`, `x-powered-by` desligado (**Média**). JSON inválido/corpo grande viravam 500 → 400/413; FK (23503) e valor inválido (22P02/22003) → 400 (**Média**). `trust proxy: 1` fixo permitia forjar `X-Forwarded-For` se exposto direto (furava rate limit por IP) → configurável via `TRUST_PROXY` (padrão 1, documentado). CORS: ausente por design (mesma origem via proxy) — sem achado. |
| `server/env.js` | Sem achados | Carrega `.env` da raiz antes dos demais módulos; correto. |
| `server/auth/auth.js` | Corrigido | `BETTER_AUTH_TRUSTED_ORIGINS` aceitava `*`/valores inválidos, o que anularia a proteção CSRF do Better Auth (**Alta** se mal configurado) → só origens http(s) explícitas, resto descartado com aviso. Sem rate limit próprio do Better Auth → habilitado (30/min) + `maxPasswordLength`. `profiles` não era sincronizado em troca de e-mail/nome (set-admin/painel resolvem por `profiles.email`) → hook `user.update.after`. Insert do perfil com `ON CONFLICT DO NOTHING` podia deixar usuário sem perfil → `DO UPDATE` e erro sobe. Aviso se `BETTER_AUTH_URL` ausente em produção. |
| `server/db/neon.js` | Corrigido | `ssl: { rejectUnauthorized: false }` aceitava qualquer certificado na conexão com o banco (**Alta**, MITM) → verificação ligada por padrão; desligar só com `PGSSL_REJECT_UNAUTHORIZED=false` explícito (Postgres local autoassinado). Pool sem timeouts → conexão/idle/query timeout. `tx()` sem pool quebrava com erro confuso e falha no `ROLLBACK` mascarava o erro original e devolvia conexão suja ao pool → corrigido. `adminPool` exportado e não usado (código morto tolerado: é API do módulo). |
| `server/middleware/authenticate.js` | Corrigido | Correto e fail-closed. Adicionado `optionalAuthenticate` (sessão opcional) para a rota de plays, que precisava do usuário sem bloquear visitante. Observação: falha de BD ao verificar sessão responde 401 (não 503) — fail-closed intencional, mantido. |
| `server/middleware/authorize.js` | Corrigido | Se usado sem `authenticate` antes, `req.user.id` quebrava com 500 → 401 (**Média**). Papel sempre lido de `profiles` no servidor — correto. |
| `server/middleware/rateLimit.js` | Corrigido | `Map` de IPs sem teto (IPs forjados cresciam a memória) → teto de 10.000 buckets com expurgo. Novos perfis `webhook`/`plays`; cabeçalhos `RateLimit-*`. Limitação conhecida: em memória, por instância e janela fixa (documentado no arquivo). |
| `server/routes/admin.js` | Corrigido | Validação fraca (**Alta/Média**): `title` qualquer tipo/tamanho, `year`/`durationSeconds` sem faixa, `featured/published` aceitavam string, ids `NaN` iam ao Postgres (500). Pior: `coverKey='premium/faixa.mp3'` faria a URL pública da capa entregar o áudio privado, e `audioKey='../…'` escaparia do prefixo `premium/` na URL assinada (**Alta**) → validação de tipo/faixa/chave segura em POST/PATCH de álbuns e faixas, slug vazio rejeitado, álbum inexistente → 404. Admin podia demover a si mesmo ou o último admin (lockout total) → bloqueado, com lock das linhas de admin em transação. `GET /users` sem paginação → `limit/offset` (teto 200). Contagens `COUNT(*)` vinham como string → `::int`. Todas as rotas já exigiam `authenticate + requireAdmin` — correto. |
| `server/routes/albums.js` | Corrigido | Listagens sem `LIMIT` → 500 álbuns / 1000 faixas; parâmetro de slug com teto. Só publicados, sem vazar `audio_key` — correto. |
| `server/routes/favorites.js` | Corrigido | Favoritar id inexistente estourava FK (500) e faixa não publicada entrava na lista (**Média**) → insert condicionado a faixa publicada, 404 se não existir (idempotente se já favorito). Ids validados como inteiros positivos; lista com `LIMIT 1000`. Escopo por `user_id` da sessão — sem IDOR. |
| `server/routes/me.js` | Sem achados | Autenticado, papel/assinatura/aluguéis recalculados no servidor, só dados do próprio usuário. |
| `server/routes/playlists.js` | Corrigido | Corrida (**Alta**): `MAX(position)` lido fora da transação — adições simultâneas colidiam em `UNIQUE (playlist_id, position)` (500). Checagem de dono fora da transação no PUT/POST/DELETE de faixas. Renumeração em um único `UPDATE` podia violar o UNIQUE no meio da troca de posições. → lock da playlist (`FOR UPDATE`) dentro da transação em todas as escritas, renumeração em dois passos com offset. Sem tetos → máx. 200 playlists/usuário e 1000 faixas/playlist. `trackIds` aceitava float/`NaN`/negativo → ids positivos validados. Nome não-string virava `"[object Object]"` → rejeitado. Escopo de dono em todas as rotas — sem IDOR. |
| `server/routes/radio.js` | Corrigido | Sem `LIMIT` na rotação → 5000. Autorização (admin ou assinatura ativa recalculada no servidor) correta. |
| `server/routes/rentals.js` | Corrigido | Checkout sem rate limit → `sensitive`. `trackId` float/negativo passava → inteiro positivo. `GET /me` sem limite → 200. Tier validado contra mapa do servidor — correto. |
| `server/routes/streaming.js` | Corrigido | Redirect 302 para URL assinada sem `Cache-Control` (cache de navegador/proxy poderia reutilizar/compartilhar o link) → `no-store` (**Média**). Id validado como positivo. Matriz de acesso (prévia/assinante/aluguel/admin, validade no servidor, fail-closed p/ visitante) correta; chave insegura gravada no BD agora é barrada em `r2.js`. |
| `server/routes/subscriptions.js` | Corrigido | `PLANS[plan]` com `plan='constructor'`/`'__proto__'` é truthy via protótipo e passava na validação (**Média**) → `Object.hasOwn`. Checkout sem rate limit → `sensitive`. |
| `server/routes/tracks.js` | Corrigido | `POST /:id/plays`: `req.user` nunca era populado (sem middleware) → histórico sempre com `user_id NULL`, mesmo logado (**Alta**, bug funcional); faixa inexistente/oculta estourava FK (500); contador `tracks.plays` nunca era incrementado; sem rate limit (inflar plays). → `optionalAuthenticate`, checagem de faixa publicada, histórico + incremento em transação, `rateLimit('plays')`. Busca: curingas `%`/`_` do `ILIKE` não escapados e termo sem teto → escapados, teto 100. `LIMIT/OFFSET` interpolados (eram inteiros parseados, mas) → parâmetros; página com teto. ⚠️ `?album=abc` agora responde 400 (antes ignorava o filtro em silêncio). |
| `server/routes/webhooks.js` | Corrigido | Vazava `detail: err.message` (mensagem interna do Postgres) ao chamador (**Média**) → removido. Todo erro era 400: numa indisponibilidade momentânea o gateway não retentaria e um pagamento pago se perderia (**Alta**) → validação 400, falha interna 500. Log com `userId` removido. Assinatura inválida → 401 sem detalhes (já correto). |
| `server/services/payments.js` | Corrigido | **Sem idempotência (Crítica/Alta)**: replay do mesmo webhook (retry do gateway ou reenvio) criava novo aluguel/assinatura e estendia a validade de novo. → `paymentRef` obrigatório ⚠️ como chave de idempotência (replay devolve o registro com `duplicate: true`; mesmo ref não vale p/ os dois tipos). **Corrida**: webhooks simultâneos disputavam o índice `subscriptions_one_active` (um falhava 500) → advisory locks por pagamento e por usuário. Renovação roubava dias já pagos (expirava a vigente e começava de agora) → soma a partir do fim da vigente. Payload sem validação (userId/plan/tier/trackId tipos, usuário/faixa inexistentes → FK 500) → validação completa dentro da transação, erros tipados 400. `PLANS['constructor']`/`RENTAL_HOURS['constructor']` truthy → `hasOwn`. `setMonth` transbordava (31/jan + 1 mês = março) → clamp do dia. Assinatura: formato hex estrito antes do `timingSafeEqual` (já era timing-safe). Stub de checkout mantido como stub, sem logar `userId/trackId`. Import no fim do arquivo movido ao topo. |
| `server/services/playback.js` | Corrigido | Código morto (nenhum import) e `limit` sem teto/`trackId` sem validação → validados/teto 200. Mantido como serviço reutilizável; a rota de plays faz a escrita transacional própria. |
| `server/services/r2.js` | Corrigido | `presignedMediaUrl` assinava qualquer chave/TTL (**Alta** em defesa em profundidade): chave com `../` escaparia do prefixo privado; TTL sem teto → chave segura obrigatória e TTL limitado a 10–300 s. `publicCoverUrl` montava URL pública para `premium/…`/`previas/…` (entregaria áudio sem auth se `cover_key` apontasse p/ lá) → retorna `null`; segmentos com `encodeURIComponent`; barra final da base tratada. Env lido na chamada (antes, parte era lida na avaliação do módulo). |
| `server/services/rentalCheckout.js` | Sem achados | Reexportação limpa, fonte única preservada. |
| `server/services/rentalPlans.js` | Corrigido | `isRentalActive(null)` quebrava; `computeExpiry` aceitava data inválida → guards. Mapa de tiers no servidor — correto. |
| `server/services/slug.js` | Corrigido | Slug sem teto de tamanho → 120 chars. (Slug vazio é rejeitado nas rotas admin.) |
| `server/services/validate.js` | **Novo** | Helpers compartilhados: `positiveInt`, `boundedString`, `isSafeObjectKey` (anti-traversal em chaves R2). |
| `api/save-data.js` | Corrigido (**Crítica**) | Função legada gravava JSON arbitrário no R2 com token compartilhado: comparação não timing-safe e, se `ADMIN_TOKEN` não estivesse definido e o corpo omitisse `token`, `undefined === undefined` **autorizava qualquer pessoa** a sobrescrever `assets/data/site-data.json`. Sem limite de tamanho/validação/rate limit; o frontend não a chama e o README já a dava como removida. → endpoint desativado: responde **410 Gone** ⚠️ para qualquer método, sem ler segredo nem credencial. |
| `scripts/_confirm.mjs` | **Novo** | Utilidades dos scripts: carrega `.env` da raiz, confirmação obrigatória antes de escrever (prompt ou `--yes`; sem TTY e sem `--yes` aborta), destino do BD mascarado (host/banco, sem credenciais), TLS verificado. |
| `scripts/fill-durations.mjs` | Corrigido | Importava `music-metadata`, que **não está nas dependências** (script quebrado) → erro claro com instrução. Baixava o MP3 inteiro (`Range: bytes=0-` não é parcial) sem timeout nem teto → timeout 30 s, teto 64 MB. Reescrevia `src/data/mockData.js` sem dry-run/backup/confirmação e com caminho relativo ao cwd → dry-run por padrão, `--apply` com confirmação + backup `.bak`, caminho a partir do script, caminho de áudio validado/encodado. |
| `scripts/migrate-catalog-to-neon.mjs` | Corrigido | `--apply` gravava em produção sem confirmação (**Alta**) → confirmação com destino mascarado. Verificações estruturais reprovadas (ids duplicados, slugs, traversal) só apareciam no relatório e o `--apply` gravava mesmo assim → bloqueiam o `--apply` (contagens históricas 433/38/404/29 seguem informativas, pois o catálogo evolui). Não carregava o `.env` → carrega. Usava só `DATABASE_URL` pooled e TLS sem verificação → prefere `DIRECT_URL`, TLS verificado. `q()` aceitava `NaN/Infinity` (SQL inválido) e não escapava barra invertida → corrigido. Validações novas: ids/títulos/anos/ordem, slug vazio, chave de capa segura (antes só a de áudio era checada). Dry-run continua gerando seeds/relatório (comportamento documentado). |
| `scripts/run-migrations.mjs` | Corrigido | Não carregava o `.env` (só variáveis exportadas no shell) apesar da mensagem de erro dizer o contrário → carrega. Aplicava/`--reset` reexecutava tudo sem confirmação → confirmação com destino. TLS sem verificação → verificado. Executava `004_verify.sql` (arquivo de conferência com SELECTs) como se fosse migração → pulado com aviso. Migração já aplicada e depois editada era pulada em silêncio (banco divergindo do repo) → checksum SHA-256 em `schema_migrations`, divergência aborta com erro. |
| `scripts/verify-audio-urls.mjs` | Corrigido | Somente leitura (correto). Aceitava qualquer esquema de URL do catálogo e seguia redirects → só `https:`, redirect manual (3xx conta como problema). Timeout/retry/concorrência já adequados. |
| `scripts/set-admin.mjs` | **Novo** (faltava; `package.json`/README referenciavam) | Implementado: `npm run set-admin -- <email> [--demote] [--yes]`. Resolve por `profiles.email` (case-insensitive), confirmação com destino mascarado, transação, não demove o último admin, TLS verificado, queries parametrizadas. |
| `scripts/dev-confirm-payment.mjs` | **Novo** (faltava) | Implementado com travas, pois quem tem o segredo concede premium: recusa `NODE_ENV=production`, alvo padrão localhost, alvo remoto exige `--allow-remote`, confirmação obrigatória, resolve usuário por e-mail, assina HMAC e chama o webhook. `--ref` permite testar a idempotência. Uso: `--email … --plan monthly` ou `--email … --tier 24h --track <id>`. |
| `scripts/test-server.mjs` | **Novo** (faltava) | Teste de fumaça somente-leitura contra API no ar (`API_URL`, padrão `http://localhost:8787`): saúde, catálogo, busca com curinga, 404/400, planos/tiers, matriz sem sessão (401 em me/favoritos/playlists/rádio/assinaturas/aluguéis/admin/checkouts), streaming inválido, webhook sem/forjando assinatura → 401, JSON inválido → 400. Não cria usuário nem grava pagamento (testes autenticados seguem manuais, p/ poder rodar em qualquer ambiente). Sai 1 se algo falhar. |

## Mudanças de contrato (⚠️ — revisar com o dono/coordenador)

1. `api/save-data.js` responde 410 sempre (antes gravava no R2). Nenhum chamador conhecido.
2. Webhook exige `paymentRef` (string ≤128) — payload já documentado incluía o campo; gateway real deve enviá-lo como idempotência. Replay retorna o registro original com `duplicate: true`.
3. `GET /api/tracks?album=<não-numérico>` → 400 (antes ignorava o filtro).
4. Favoritar faixa inexistente/oculta → 404 (antes 500 ou aceitava). Play em faixa inexistente/oculta → 404 (antes 500).
5. Scripts que escrevem (`run-migrations`, `migrate-catalog --apply`, `fill-durations --apply`, `set-admin`, `pay:confirm`) pedem confirmação ou `--yes`. Em automação/CI, acrescentar `--yes` (ex.: `migrate:schema`/`migrate:apply` no `package.json` — fora da minha partição).
6. TLS do Postgres agora verifica certificado: se o ambiente usa Postgres local autoassinado, definir `PGSSL_REJECT_UNAUTHORIZED=false`.
7. Contagens do admin (`stats`, `assinaturas`) agora são números, não strings.

## Pendências / decisões do dono e riscos não corrigidos

- **Excluir de vez `api/save-data.js`** e revogar `ADMIN_TOKEN` e as credenciais R2 do ambiente serverless, se ainda existirem (o arquivo foi neutralizado, mas a exclusão é decisão do dono).
- **Gateway de pagamento real (Fase C)**: checkout segue stub honesto (`pending-config`); ao integrar, o gateway precisa enviar `paymentRef` estável por pagamento e assinar o corpo bruto com HMAC-SHA256 hex no header `x-jm-signature`. Considerar também eventos de cancelamento/estorno (hoje o webhook só ativa).
- **`music-metadata`** não está nas dependências: adicionar como devDependency (package.json fora da partição) ou aposentar `fill-durations.mjs`.
- **Rate limit em memória**: por instância; atrás de múltiplas instâncias/serverless o limite efetivo multiplica. Para produção, limite no gateway/proxy ou store compartilhado. `TRUST_PROXY` precisa refletir o deploy real (0 se exposto direto).
- **Índice único em `payment_ref`**: a idempotência hoje usa advisory locks (correto com este código); um índice único parcial em `subscriptions(payment_ref)`/`rentals(payment_ref)` seria defesa extra — exige migração SQL (fora da partição).
- **Sessão**: 30 dias com renovação diária é generoso; avaliar reduzir e/ou exigir reautenticação para ações admin. Sem verificação de e-mail nem 2FA (decisão de produto).
- **Prévias**: visitante ouve a prévia completa via URL assinada de 60 s sem rate limit específico além do normal (90/min/IP) — scraping de prévias é possível; aceitável se a prévia é material promocional.
- **`/api/health` público** expõe status do banco (usado pela sonda do front) — risco baixo, mantido.
- **`adminPool`/`playback.js`/`computeExpiry`/`isRentalActive`** sem uso atual: mantidos como API interna; remover se o dono preferir enxugar.
- Testes autenticados de ponta a ponta (cadastro → favorito → webhook → streaming 302) não foram automatizados no `test-server.mjs` para ele ser somente-leitura; rodar manualmente ou criar suíte com banco descartável.

# Apêndice C — Dados, configuração e documentação (arquivo a arquivo)

# Auditoria parcial — Dados, configuração e documentação

Data: 2026-12-24 · Partição: `src/data/**`, `server/db/migrations/**`, `package.json`,
`server/package.json`, `.env.example`, `.gitignore`, `README.md`, `MANIFESTO.txt`,
`RELATORIO-*.md` (raiz), `docs/**` (+ conferência dos dois `package-lock.json`, sem edição manual).
Método: importação ESM dos módulos de dados (só dados + mapa `albumId`, sem efeitos colaterais),
script de integridade próprio, HEAD real no R2 (`scripts/verify-audio-urls.mjs`), `ffprobe`
nos 404 MP3 distintos, comparação programática seed × mockData, MD5 do MANIFESTO × zip original,
grep de `process.env`/`import.meta.env` e de imports × dependências. Nenhum segredo encontrado
na partição (scan por padrões: URLs Postgres com senha, Bearer, chaves AWS, private keys —
só placeholders no `.env.example`).

## Números do catálogo (antes → depois das correções)

| Métrica | Antes (v9 no nome, conteúdo alterado) | Depois (`2026-12-24-v10`) |
| --- | --- | --- |
| Álbuns | 38 (ids 1–38, sem buracos, sem duplicados) | 38 |
| Faixas | 433 (ids 1–1013, 433 únicos, 580 ids vagos — histórico, ok) | 433 |
| Com áudio / simuladas | 433 / 0 cadastradas, mas **6 URLs 404** | 433 / 0, **404/404 endereços distintos HTTP 200** |
| Capas de álbum | 38/38 HTTP 200 | 38/38 |
| URLs de áudio duplicadas | 29 pares (58 faixas) | 29 pares (idem — ver abaixo) |
| Durações = 30 s (placeholder) | 14 | 0 |
| Durações divergentes do arquivo (>2 s) | 77 faixas | 0 (corrigidas via ffprobe) |
| Órfãs / albumId nulo / ordem quebrada | 0 / 0 / 0 (ordem 1..n íntegra nos 38 álbuns) | 0 |
| Produtos | 6, todos sem `imageUrl` | idem (pendência do dono) |

Contexto do achado principal: os relatórios da v9 (2026-12-22) registram 406 com áudio /
27 simuladas / 377 chaves. Depois disso, as 27 ganharam endereço (e 11 títulos ganharam
"(Elly Matthos)"/mudaram, ex. #141 "Gritos Silenciosos"→"Gritos Gritados", #198 duração
30→184) **sem bump de `CATALOG_VERSION`, sem regenerar seeds/relatórios e sem atualizar o
MANIFESTO** (mockData e os 2 scripts de migração são os únicos 3 arquivos com MD5 divergente
do manifesto no zip original). 21 dos 27 endereços novos existem de fato; 6 estavam errados.

## Achados mais graves

1. **ALTA — 6 faixas apontando para 404** (#131, #187, #261, #265, #337, #341), incluindo
   extensão truncada `.mp` (#187) e 2 faixas fora da pasta do álbum (#337/#341 na raiz de
   `premium/`). Corrigidas para os arquivos reais, confirmados por HEAD 200 **e** duração
   ffprobe batendo com a cadastrada (ex.: #187 → `fique-perto-de-mim-elly-matthos.mp3`, 158 s).
2. **ALTA — Seeds dessincronizados do catálogo**: 41 divergências seed × mockData (27
   `audio_key NULL`, 11 títulos, 1 duração, #111 em pasta diferente). Banco semeado ficaria
   com 27 faixas simuladas que o site já toca. Seeds sincronizados (0 divergências) e
   tornados idempotentes de verdade (ver tabela).
3. **ALTA — Catálogo alterado sem bump de versão**: visitantes com cache da v9 não
   receberiam as 27 faixas novas (o merge preserva cópias por id). Bump para
   `2026-12-24-v10` aplicado.
4. **MÉDIA-ALTA — 77 durações erradas** (14 placeholders de 30 s; ex. #79 "Amor Importante"
   30 s cadastrados × 421 s reais; álbum "O Tempo é Tempo" inteiro ~40% acima do real;
   "Contraditório" inteiro ~20 s abaixo). Todas corrigidas para a duração do arquivo servido.
   Ressalva: divergências grandes podem indicar arquivo trocado, não só duração errada —
   lista de conferência do dono abaixo.
5. **MÉDIA — MANIFESTO não bate com o pacote**: anuncia 103 arquivos; o zip tem 107.
   Faltam no zip os 3 scripts que ele lista (`test-server`, `dev-confirm-payment`,
   `set-admin` — outro auditor os criou na cópia de trabalho; no original não existem, e os
   scripts npm `test:server`/`pay:confirm`/`set-admin` apontavam para o vazio). Sobram no zip
   sem constar: `api/save-data.js`, `dist/` (3 arquivos), `index-BOUbIlB1.css` e `docs/t.js`
   (1 byte) — justamente itens que README/relatórios afirmam ter removido. **O coordenador
   precisa regenerar o MANIFESTO no fim da auditoria** (não regenerei: outros auditores
   ainda editam a cópia).

## Tabela arquivo a arquivo

Severidade: 🔴 alta · 🟠 média · 🟡 baixa · ⚪ ok/inventário. "Corrigido" = edição feita nesta partição.

| Arquivo | Achados | Correção / ação | Sev. |
| --- | --- | --- | --- |
| `src/data/mockData.js` | 6 URLs 404 (acima); 77 durações divergentes; sem bump de versão; 29 pares de URL duplicada (25 são coletâneas The Best — legítimo; 4 suspeitos: #190/#108, #191/#100, #124/#89, #120/#336, títulos/durações diferentes p/ mesmo arquivo); 3 caminhos suspeitos que respondem 200 (`ninguem..mp3`, `ainda-da-tempo..mp3`, `Sumidouro.mp3`) e 1 com acento (`começo-meio-e-fim.mp3`, #34 — variante sem acento é 404, mantido); todos os álbuns `year: 2026`; `coverUrl` vazio nas 433 (herdam do álbum, por design); produtos sem imagem; `plays` só nas 5 primeiras faixas (seed de demonstração) | 6 URLs corrigidas e verificadas; 77 durações corrigidas (ffprobe); `CATALOG_VERSION` → `2026-12-24-v10` + comentário atualizado. Duplicados suspeitos e anos: decisão do dono | 🔴→corrigido |
| `src/data/socialLinks.js` | 7 redes, URLs bem-formadas, sem duplicados, cores válidas; comentário dizia "widget flutuante" (removido na v2.8.1) | Comentário corrigido | 🟡→corrigido |
| `server/db/migrations/001_schema.sql` | Schema coerente com o código do servidor (tabelas/colunas conferidas); Better Auth 1.7 (`accountId`) ok; sem CHECKs de faixa de valor; FKs sem índice (`session`/`account`/`verification`); `profiles.id` sem FK para `"user"` (comentário diz "referencia", mas não há FK — órfão possível se o usuário for apagado); `products`/`orders`/`order_items` sem nenhum uso no servidor (Fase C futura); e-mails únicos sensíveis a caixa (`A@x` ≠ `a@x`) | CHECKs adicionados (ano, ordem>0, duração/plays ≥0, posição>0, assinatura expira>começa, total≥0) + 5 índices de FK — só afeta banco novo (`IF NOT EXISTS`). FK de `profiles` e unicidade case-insensitive: decisão do dono/coordenador. Sem SQL destrutivo (só `ON DELETE CASCADE` de FK) | 🟠→parcial |
| `server/db/migrations/002_seed_albums.sql` | Cabeçalho afirmava "idempotente com ON CONFLICT", mas o SQL **não tinha** `ON CONFLICT` (reexecutar = erro de PK) | Regenerado do catálogo v10 com `ON CONFLICT (id) DO UPDATE` + aviso de sobrescrita | 🟠→corrigido |
| `server/db/migrations/003_seed_tracks.sql` | 41 divergências do mockData (acima); mesmo problema de idempotência | Regenerado (433 faixas, 0 `audio_key NULL`, 404 chaves) com upsert; `plays` fora do UPDATE p/ não zerar contadores ao reexecutar | 🔴→corrigido |
| `server/db/migrations/004_verify.sql` | Contagens esperadas da v9 (406/27/377) | Atualizado p/ v10 (433/0/404). Nota: `run-migrations.mjs` também executa e registra o 004 (SELECTs, inofensivo) e os BEGIN/COMMIT internos quebram a atomicidade do executor — partição de scripts | 🟡→corrigido |
| `package.json` | Scripts `test:server`/`pay:confirm`/`set-admin` apontavam p/ arquivos ausentes no zip (sinalizado; outro auditor criou os arquivos na cópia — **não removi**); sem `engines`; `music-metadata` usado por `fill-durations.mjs` mas ausente das dependências; `@aws-sdk/client-s3` usado por `api/save-data.js` mas ausente na raiz (não adicionei: a recomendação dos relatórios é excluir o `api/save-data.js`, não legitimá-lo); `dotenv`/`pg` na raiz são usados pelos scripts (ok, não são mortos); nenhum script npm p/ `fill-durations` | `engines.node >=18`; script `fill:durations` adicionado. `music-metadata`: dono/coordenador instala como devDependency (não inventei versão) | 🟠→parcial |
| `server/package.json` | `better-auth ^1.2.0` permitia instalar a 1.2, incompatível com o schema 1.7 (`accountId`) — API morreria; sem `engines`; demais deps todas usadas (express, pg, dotenv, AWS SDK ×2) | `better-auth ^1.7.0` (lock já tem 1.7.31); `engines` adicionado | 🟠→corrigido |
| `package-lock.json` (raiz) | `version 2.8.1` ≠ `package.json 2.8.2`; deps batem com o package.json original | Não editado à mão — regenerar com `npm install` (também absorve `engines`/`fill:durations`) | 🟡 |
| `server/package-lock.json` | Nome/versão/deps batem; better-auth resolvido 1.7.31 | Não editado; regenerar após o piso `^1.7.0` | ⚪ |
| `.env.example` | Faltavam variáveis usadas no código: `VITE_API_BASE_URL`, `API_PROXY_TARGET`, `API_URL`, `PGSSL_REJECT_UNAUTHORIZED`, `TRUST_PROXY`, `NODE_ENV` (e `ADMIN_TOKEN`, só do legado `api/save-data.js` — não incluí de propósito); placeholders seguros (nenhum segredo real; `R2_PUBLIC_BASE_URL` é o domínio público já usado pelo site) | Seção "Opcionais" adicionada, comentada, com avisos (VITE_* é pública; não desligar verificação TLS em produção; trust proxy) | 🟠→corrigido |
| `.gitignore` | Cobria `node_modules/`, `dist/`, `.env*` (com exceção do example), `*.local`, `.DS_Store`; faltavam logs, backups e SO/editores — apesar disso `dist/` e CSS compilado foram commitados no zip (gitignore não desversiona o que já entrou) | Adicionados `*.log`, `*.bak`, `Thumbs.db`, `desktop.ini`, `.vscode/`, `.idea/` + comentários. Remover `dist/` do versionamento é do coordenador | 🟡→corrigido |
| `README.md` | Dizia "Versão 2.7.0" (pacote é 2.8.2); estrutura sem Radio/Playlists/SocialLinks/socialLinks.js; "botões sociais simulados" contradizendo a remoção na Fase 1 (conferido: não há Google/Microsoft no Login); rádio "406" e conferência "406 com MP3" desatualizados; afirma limpeza (api/save-data, dist, t.js, CSS raiz removidos) que **não** está refletida no zip; e-mail pessoal do admin exposto no comando `set-admin` (linha ~299 — avaliar se quer manter público) | Versão, estrutura, login, contagens corrigidos pontualmente. Limpeza e e-mail: decisão do dono/coordenador | 🟠→parcial |
| `MANIFESTO.txt` | Não bate com o zip (103 anunciados × 107 reais; 3 scripts listados ausentes; 6 itens presentes não listados + o próprio manifesto; MD5 divergente em mockData + 2 scripts de migração) | **Não regenerado** (cópia em edição por outros auditores) — coordenador regenera no fechamento | 🟠 |
| `RELATORIO-FASE1.md` | Histórico v2.3.1 (404/29); nota de 2026-12-22 afirma `api/save-data.js` removida — ela está no zip | Inventariado; não reescrito (histórico). Contradição sinalizada | 🟡 |
| `RELATORIO-FASE3.md` | Histórico v2.5.0; cita `pay:confirm`/`set-admin`/`test:server` como entregues (arquivos ausentes no zip); e-mail pessoal exposto | Inventariado; sinalizado | 🟡 |
| `RELATORIO-PLAYLISTS.md` | Histórico v2.7.0; testes dependem de `test:server` + `JM_TEST_*` (variáveis que não estão no `.env.example` nem no código atual) | Inventariado; sinalizado | 🟡 |
| `RELATORIO-RADIO.md` | Histórico v2.6.0; rotação 406 (hoje 433, dinâmica — ok); idem `JM_TEST_*` | Inventariado | ⚪ |
| `RELATORIO-REDES-SOCIAIS.md` | Bate com o código (7 redes, 28×28, sem flutuante, links conferem com socialLinks.js); data 25/12/2026 posterior à geração do pacote (24/12) | Inventariado | 🟡 |
| `docs/GUIA-MIGRACAO-NEON.md` | Contagens v9; "377 arquivos"; flag citada `VITE_API_BASE` (real: `VITE_API_BASE_URL`); rotas/portas conferem com o servidor (8787, `/api/health`, etc.) | Contagens v10, 404 arquivos, nome da variável corrigidos | 🟡→corrigido |
| `docs/RELATORIO-AUDITORIA-v2.4.1.md` | Histórico; descreve a limpeza e os 3 scripts como entregues — não refletido no zip | Inventariado; sinalizado | 🟡 |
| `docs/RELATORIO-PREPARACAO-NEON.md` | Histórico v2.4.0 (404/29/375) | Inventariado | ⚪ |
| `docs/relatorio-conferencia-catalogo.md` + `.json` | Gerados da v9 em modo **apply** (406/27/377); JSON válido; divergem do catálogo atual (v10) e a frase "nenhum dado foi gravado… exceto com --apply" é confusa | Não regenerados (o gerador é da partição de scripts e reescreve seeds/docs — rodar `npm run migrate:report` após a auditoria; atenção: o gerador sem `--force` emite seeds **sem** ON CONFLICT, revertendo a idempotência) | 🟠 |
| `docs/verificacao-r2-catalogo-2026-12-22.txt` | Saída da v9 (406/27/377, 0 erros) com 377 linhas de progresso | Inventariado; regenerável via `verify:audio` | ⚪ |
| `docs/t.js` | 1 byte (`\n`) — lixo que os relatórios dizem ter removido | **Não apaguei** (exclusão é do coordenador); recomendo apagar | 🟡 |
| `docs/entregas/Auditoria-JM-Complemento-Tecnico.docx` / `.pdf` | Binários inventariados (29,6 KB; PDF 20 págs., 327 KB) — não editados | — | ⚪ |
| `docs/entregas/Relatorio de Auditoria - Joseph Matthes Musica.pdf` | PDF 10 págs., 221 KB; nome com "Matthes" (grafia divergente do artista) | Inventariado | 🟡 |
| `docs/entregas/Relatorio_Auditoria_Joseph_Matthos.pdf` | PDF 9 págs., 179 KB | Inventariado | ⚪ |
| `docs/entregas/mp3s-faltando-no-bucket.txt` | Lista v7: 39 arquivos/40 faixas faltando — **obsoleta** (hoje 0 faltando) | Inventariado; não usar como pendência atual | 🟡 |
| `docs/entregas/relatorio-conferencia-catalogo-2026-12-22.md` + `.json` | Na verdade são da v8 (gerados 2026-12-21, dry-run, 404/29/375) apesar do nome com data 22; duplicam a função dos de `docs/` | Inventariado; sinalizado (nome enganoso) | 🟡 |
| `docs/entregas/verificacao-catalogo-r2.txt` | v8 (404/29/375), com CRs de progresso | Inventariado | ⚪ |
| `docs/entregas/verificacao-catalogo-r2-revalidacao-2026-12-22.txt` | Conteúdo v8 (404/29) apesar do nome "revalidação 22"; é o outro arquivo truncado (faltam as últimas linhas da lista) | Inventariado; sinalizado | 🟡 |
| `docs/historico/README-historico.md` | Correto ao marcar superseded; citava catálogo v9 | Atualizado p/ v10 | 🟡→corrigido |
| `docs/historico/jm-musica-schema-neon-v2.sql` | Schema antigo (`providerAccountId`) — perigoso se executado, mas rotulado superseded | Inventariado, não editado | ⚪ |
| `docs/historico/jm-musica-schema-postgres-v1.sql` | Idem v1 | Inventariado | ⚪ |
| `docs/historico/mockData-corrigido.js` | Catálogo v5 (2026-12-19), `duration` padrão 240 (≠ 0 atual) | Inventariado | ⚪ |

## Durações corrigidas (77) — conferir identidade do arquivo nas divergências grandes

Corrigidas para a duração real do MP3 servido. As maiores divergências merecem o dono
confirmar se o arquivo é mesmo a faixa (e não uma versão/prévia trocada):
#177 "Pele" 327→68 s · #104 "Viva" 369→111 · #102 "Só o Amor" 421→207 · #101 "Onde" 273→125 ·
#281 "Coração" 347→213 · #167 "Normal" 217→119 (a versão The Best tem 217) · #162 "Caos"
184→102 · #181 "Tríade" 141→73 · #174 "Hoje; Só Hoje" 164→67 · #62 "Só Ame" 238→389 ·
#59 225→327 · #213 186→346 · #4 "Favela Viva" 30→369 · #79 30→421 · álbuns "O Tempo é
Tempo" (10 faixas) e "Contraditório" (13 faixas) inteiros ajustados. Lista completa de ids:
151,147,150,148,149,166,167,162,169,179,181,174,177,190,192,191,197,281,59,62,317,264,256,
248,257,252,101,104,100,102,40,35,38,120,351,345,350,79,312,212,213,53,238,242,107,108,139,
146,64,65,66,67,68,70,71,72,73,74,75,76,77,211,205,336,4,371,353,354,355,356,357,358,359,360,
361,362,518.

## Pendências / decisões do dono (e do coordenador)

1. **Regenerar MANIFESTO.txt** no fechamento (contagem, MD5, tamanhos) e decidir o destino
   dos itens fora dele: `api/save-data.js` (recomendo excluir — superfície de ataque legada),
   `dist/`, `index-BOUbIlB1.css`, `docs/t.js`.
2. **Regenerar relatório de conferência** (`npm run migrate:report`) para a v10 — e ajustar o
   gerador para emitir seeds com `ON CONFLICT` sempre (senão reverte a idempotência) e para
   não fixar contagens antigas. Idem `fill-durations.mjs`: hoje só insere duração ausente,
   nunca corrige a existente; e exige `music-metadata` (instalar como devDependency).
3. Confirmar os **4 pares de URL duplicada suspeitos** (#190/#108, #191/#100, #124/#89,
   #120/#336): são a mesma gravação em dois álbuns ou arquivo errado numa delas?
4. Confirmar **divergências grandes de duração** (acima) e os **anos dos álbuns** (todos 2026).
5. **Imagens dos 6 produtos** da loja (`imageUrl` vazio) e capa própria de faixa (hoje nenhuma).
6. Banco: FK `profiles.id → "user".id`, e-mail case-insensitive, e o que fazer com
   `products/orders/order_items` (sem uso no servidor — Fase C ou remover do schema).
7. `npm install` na raiz e em `server/` para regenerar os locks (versão 2.8.1→2.8.2,
   `engines`, piso do better-auth) e avaliar bump do projeto para 2.8.3.
8. E-mail pessoal do admin exposto em README/RELATORIO-FASE3 — manter ou trocar por placeholder.
9. Renomear no bucket os 3 caminhos suspeitos (`..mp3`, `Sumidouro.mp3`) e o acentuado,
   atualizando o catálogo (exige bump) — opcional, hoje funcionam.
