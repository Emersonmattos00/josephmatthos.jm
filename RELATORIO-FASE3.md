# Relatório da Fase 3 — Integração frontend ↔ API (v2.5.0)

Execução da Fase 3 conforme o plano vigente (RELATORIO-AUDITORIA-v2.4.1,
seção 4): **ligar o frontend à API** — sessão real no lugar do login de
demonstração, favoritos no banco, streaming por URL assinada e monetização
(assinaturas + aluguéis) via webhook — mantendo o funcionamento atual por
`localStorage` **como base sem regressão**.

Ambiente de teste: PostgreSQL 17 real (binários oficiais, catálogo migrado
38 álbuns · 433 faixas · 406 com MP3 · 27 simuladas · 377 chaves), API no ar,
front de desenvolvimento com proxy `/api`, Chromium real (desktop 1280×900 e
mobile 390×844).

---

## 1. O que foi implementado

### 1.1 Frontend

| # | Item | Arquivos |
| - | ---- | -------- |
| 1 | **Cliente da API** (`fetch`, `credentials: include`, timeout por chamada, erros tipados `ApiError`/`ApiUnavailableError`); base mesma origem (`VITE_API_BASE_URL` opcional) | `src/lib/api.js` (novo) |
| 2 | **Sonda de saúde** na montagem (`GET /api/health`, 3 s): `checking → ok/off` — decide modo API vs modo local | `src/App.jsx` |
| 3 | **Sessão real**: `Entrar` / `Criar conta` (Better Auth, senha mín. 8, erros em PT-BR, estado de ocupado); pós-login `GET /api/me` traz usuário + papel + assinatura; papel `admin` do SERVIDOR libera o Painel (e-mail sozinho não concede mais nada) | `src/components/Login.jsx` (reescrito), `src/App.jsx` |
| 4 | **Página Conta** (nova; item de menu só para logados): assinatura ativa + 4 planos (`/api/subscriptions/plans`), aluguel por faixa com os 6 prazos (`/api/rentals/tiers`), "Seus aluguéis" com prazo/status, histórico de assinaturas; checkout → **pendente** até o webhook confirmar | `src/components/AccountPage.jsx` (novo) |
| 5 | **Favoritos no banco**: com sessão, POST/DELETE `/api/favorites/:id` por coração (atualização otimista, rollback com toast honesto); ao entrar, união dos favoritos locais com os da conta e envio dos só-locais ao servidor | `src/App.jsx` |
| 6 | **Streaming autorizado**: logado, `<audio>` usa `/api/stream/:id` (302 → URL assinada R2; prévia ou completa conforme a matriz da seção 21 validada NO SERVIDOR). Falha da origem autorizada → fallback automático para a URL pública → modo simulado (última instância) | `src/App.jsx` |
| 7 | **Histórico de reprodução**: após 10 s contínuos, `POST /api/tracks/:id/plays` (fire-and-forget; visitante registra com `user_id NULL`) | `src/App.jsx` |
| 8 | **Proxy de dev/preview** `/api → :8787` (mesma origem: cookies do Better Auth e 302 do streaming funcionam sem CORS) | `vite.config.js` |
| 9 | **Menu**: item **Conta** para logados; rodapé mostra "Conectado: …" para qualquer sessão e o botão de entrada vira "Entrar / Criar conta" (com API) ou "Entrar (admin)" (sem API) | `src/components/Layout.jsx` |
| 10 | **Loja**: banner "Ouça tudo com assinatura ou alugue faixas" → Conta (só com API no ar) | `src/components/StorePage.jsx` |

### 1.2 Backend (mudanças pequenas, aditivas)

| # | Item | Arquivo |
| - | ---- | ------- |
| 1 | **`GET /api/me`** — usuário, `role` do perfil, assinatura ativa (validade no servidor) e contagem de aluguéis ativos em uma chamada | `server/routes/me.js` (novo), `server/index.js` |
| 2 | **`trustedOrigins`** configurável (`BETTER_AUTH_TRUSTED_ORIGINS`) — o Better Auth valida o `Origin` nos POSTs de autenticação; sem isso o login pelo navegador (:3000) seria rejeitado como CSRF | `server/auth/auth.js`, `.env.example` |
| 3 | **Scripts operacionais**: `pay:confirm` (webhook HMAC de teste para confirmar pedidos pendentes — resolve o usuário por e-mail no banco e assina o payload; em produção quem chama é o gateway) e `set-admin` (promove/demota `profiles.role`) | `scripts/dev-confirm-payment.mjs`, `scripts/set-admin.mjs` (novos), `package.json` |

---

## 2. Comportamento híbrido (sem regressão)

| Situação | Catálogo | Sessão | Favoritos | Áudio | Monetização |
| -------- | -------- | ------ | --------- | ----- | ----------- |
| **API no ar, visitante** | embutido | visitante | localStorage | URL pública (como sempre) | oculta |
| **API no ar, logado** | embutido | Better Auth (cookie) | banco + localStorage (união) | `/api/stream/:id` → 302 assinada; fallback URL pública | planos/aluguéis pendentes → webhook ativa |
| **API fora do ar** | embutido | demonstração (e-mail do admin) | localStorage | URL pública | seções ocultas/estado honesto |

A API **não** muda o comportamento do visitante: o áudio público atual segue
aberto por design até que as prévias de 30 s existam no R2 (`preview_key`,
hoje `NULL` para as 433 faixas) e o domínio público de áudio vire política de
deploy. O acionamento do gate premium já está ativo para usuários logados.

---

## 3. Testes executados (evidências)

### 3.1 Smoke test da API — `npm run test:server` — **26/26 OK**

Executado duas vezes (antes e depois das mudanças da Fase 3, segunda rodada
com usuário novo): saúde, catálogo (38 álbuns, álbum ordenado, paginação),
faixa 151, 404s, matriz do streaming (visitante 401 AUTH_REQUIRED, sem vazamento
de URL assinada), favoritos/admin sem sessão → 401, 6 níveis de aluguel com as
horas corretas (24/48/72/120/240/360), 4 planos, webhook (assinatura inválida →
401; payload desconhecido → 400), cadastro/entrada Better Auth, favoritar/
listar/remover com sessão, webhook ativando aluguel 24h com
`expires_at − starts_at = 24h` no relógio do SERVIDOR e streaming → **302 URL
assinada**.

### 3.2 Navegador real (Chromium via agent-browser)

| # | Cenário | Resultado |
| - | ------- | --------- |
| 1 | Visitante abre o site (API no ar): menu sem Conta/Painel, "Entrar / Criar conta" | OK |
| 2 | Visitante toca "Ser Não Ser": `<audio>.src` = **URL pública do R2**, `paused=false` — zero regressão | OK |
| 3 | Visitante favorita: `jm-musica:v2:favorites = [151]` (localStorage) | OK |
| 4 | Tela de acesso: abas Entrar/Criar conta; validações de e-mail/senha/min. 8 caracteres | OK |
| 5 | Criar conta + entrar (Better Auth): redireciona para **Conta**, menu mostra Conta + Sair + "Conectado: …" | OK |
| 6 | Conta: 4 planos renderizados; **Solicitar assinatura (Mensal)** → `POST /api/subscriptions/checkout` **202** | OK |
| 7 | Conta: seletor de faixa agrupado por álbum (433 faixas) + 6 prazos; **Solicitar aluguel** (Ser Não Ser · 24h) → `POST /api/rentals/checkout` **202** | OK |
| 8 | **Webhook HMAC de teste** (`pay:confirm`): resolve usuário por e-mail, assina payload, API aplica → aluguel ativo | OK |
| 9 | Conta recarregada: "Seus aluguéis — 2 ativos", linha "Ser Não Ser · Nível 24h · até 23/12/2026 15:34 · Ativo" (prazo calculado no servidor) | OK |
| 10 | Logado com aluguel ativo toca a faixa: rede mostra **`GET /api/stream/151 (Media) 302`** → segue a URL assinada (R2 fictício no teste) → **fallback automático** para a URL pública → `readyState 4`, tocando sem interrupção | OK |
| 11 | Favorito do visitante (151) **sincronizado no banco** após login (`favorites`: 1 linha, `user_id + track_id`) | OK |
| 12 | Reprodução > 10 s → linha em `playback_history` (visitante: `user_id NULL`) | OK |
| 13 | Admin: conta criada pelo site → `set-admin` → recarregar → **Painel aparece** (papel do servidor; badge "Administrador" na Conta) | OK |
| 14 | **API morta + F5**: site 100% funcional (banner "API offline — modo demonstração" na tela de acesso; áudio público toca; favoritos locais) | OK |
| 15 | API morta: login de demonstração do admin → **Painel administrativo abre** (comportamento das Fases 1-2 preservado) | OK |
| 16 | Mobile 390×844 (prints): Conta (cabeçalho, badge, 4 planos, formulário de aluguel, seus aluguéis) e tela de acesso (abas, campos, dica de senha) — sem sobreposição nem corte | OK |
| 17 | Console e page errors limpos em todos os cenários | OK |

### 3.3 Build de produção

`vite build` OK — **314,5 kB JS / 30,6 kB CSS** (v2.4.1: 287,1/28,7 — +27 kB
referentes ao cliente da API, página Conta e telas de acesso).

---

## 4. Correções durante a própria Fase 3

1. **Inputs controlados sem `onChange` de estado** (refatoração do `Login.jsx`
   não atualizava `name/email/password`) — detectado no teste de navegador
   real (os campos não aceitavam digitação); corrigido e retestado.
2. **TDZ de `apiOn`** (`audioSrcMode` calculado antes da declaração) —
   ReferenceError na montagem do App; corrigido para ler `apiStatus` direto.
3. **PostgreSQL local do sandbox**: o embedded-postgres 17.4 passa
   `--lc-messages=en_US.UTF-8`, locale que não existe mais no ambiente —
   `initdb` falhava; corrigido com `initdbFlags: ['--lc-messages=C.utf8',
   '--no-locale']` no utilitário de teste (pg-ctl.mjs).
4. **`DATABASE_URL` global do shell do sandbox** (`file:…`) sobrepunha o `.env`
   nos scripts — documentado o uso com export explícito nos comandos de teste.

---

## 5. Estado e próximos passos

- **Fase C — gateway de pagamento real** (Mercado Pago/Stripe/Pagar.me):
  implementar `createCheckout()` em `server/services/payments.js` (hoje stub
  honesto → devolve `pending`), apontar o webhook do gateway para
  `POST /api/webhooks/payments` com `x-jm-signature` (HMAC já no ar) e definir
  os preços dos 4 planos e dos 6 níveis. Nada no front muda: o pedido pendente
  já aparece na Conta e a ativação continua sendo só pelo webhook.
- **Prévias de 30 s**: enviar os arquivos `previas/` ao R2 e preencher
  `preview_key` na migração — aí o streaming do visitante/logado-sem-direito
  passa a servir prévia (a rota já está pronta para isso).
- **Painel administrativo no banco**: as rotas `/api/admin/*` (stats, usuários,
  catálogo) existem; o painel do front ainda edita a camada local — ligá-lo é
  o próximo passo de integração, sem urgência para produção.
- **Produção**: API atrás do mesmo domínio em `/api/*` (Vercel rewrite ou
  proxy), `BETTER_AUTH_TRUSTED_ORIGINS` com a origem pública e
  `npm run set-admin emerson.mattos00@gmail.com` uma única vez após o cadastro.
