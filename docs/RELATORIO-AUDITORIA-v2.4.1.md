# Relatório da auditoria v2.4.1 — 22/12/2026

Auditoria completa do branch `main` (ZIP `josephmatthos.jm-main.zip`), corrigindo
erros e implementando melhorias. **Princípio mantido: nada foi presumido corrigido —
tudo foi re-verificado** (código lído arquivo a arquivo, catálogo revalidado no R2,
API testada contra PostgreSQL 17 real com o banco do projeto migrado).

Ambiente de teste: PostgreSQL 17 real (binários oficiais) + API no ar + front
compilado. Smoke test do repositório: **26/26 verificações OK**.

---

## 1. Erros encontrados e corrigidos

### 1.1 CRÍTICO — regressão de catálogo: 3 faixas apontando para MP3 inexistentes (404)

O `mockData.js` commitado reativou 5 faixas sem conferir o bucket:

| # | Faixa | Endereço commitado | HTTP real | Ação |
| - | ----- | ------------------ | --------- | ---- |
| 131 | Jardim do Coração | `premium/jardimdocoracao/jardim-jardim-do-coracao.mp3` | **404** | voltou ao modo simulado |
| 261 | Amor no Céu (Elly Matthos) | `premium/ocultosdaalma/amor-no-amor-no-ceu-no-alma.mp3` | **404** | voltou ao modo simulado |
| 263 | Eclipse (Elly Matthos) | `premium/ocultosdaalma/eclipse.mp3` | 200 | mantida (áudio real) |
| 265 | Onde Está o Homem? (Elly Matthos) | `premium/ocultosdaalma/onde-esta-o-onde-esta-o-homem.mp3` | **404** | voltou ao modo simulado |
| 269 | Sua Consciência (Elly Matthos) | `premium/ocultosdaalma/sua-consciencia.mp3` | 200 | mantida (áudio real) |

Efeito antes da correção: o visitante via "áudio real", o `<audio>` falhava
(404), aparecia toast de erro e a faixa caía para o modo simulado — a cada
reprodução.

**Revalidação completa do bucket após a correção** (`npm run verify:audio`,
salva em `docs/verificacao-r2-catalogo-2026-12-22.txt`):
**377/377 MP3 distintos HTTP 200 · 38/38 capas OK · 0 problemas**.
Catálogo final: **433 faixas · 406 com áudio · 27 simuladas · 377 chaves**.

### 1.2 ALTO — `CATALOG_VERSION` não bumpado (cache de visitantes)

A mudança do catálogo (5 faixas reativadas) foi commitada **sem** incrementar
`CATALOG_VERSION` — que seguia em `2026-12-21-v8`. Com o mecanismo de merge
(preserva cópias armazenadas por id), visitantes que já haviam carregado o
site **nunca receberiam** as 5 correções. Corrigido: `CATALOG_VERSION =
'2026-12-22-v9'`, com comentário no código explicando o bump obrigatório.

### 1.3 ALTO — `001_schema.sql` com schema do Better Auth desatualizado (API morria)

A tabela `account` usava `providerAccountId` (modelo Better Auth 1.2). O
Better Auth **1.7.31** (versão instalada) espera **`accountId`**. Com o schema
antigo, qualquer chamada derruba a sessão com `SCHEMA_MISMATCH` e o processo
morre — ou seja, **a API não sobrevivia ao primeiro login**.

Correção conferida com o gerador oficial (`getMigrations` da versão instalada,
executado contra banco vazio e contra o banco migrado):

- `account.providerAccountId` → **`account.accountId`**;
- `verification.createdAt/updatedAt` → **NOT NULL** (drift apontado pelo validador);
- conferência final: **zero drift** (`toBeAdded: []`, `toBeRenamed: []`).

### 1.4 ALTO — dry-run da migração falhava com o catálogo atual

`scripts/migrate-catalog-to-neon.mjs` exigia contagens fixas **404 com áudio /
29 sem áudio** — o catálogo corrente tem 406/27, então `npm run migrate:report`
**interrompia com erro** antes de gerar qualquer arquivo. As verificações de
áudio agora são dinâmicas (somas e coerência contra o `mockData` corrente); os
números da auditoria histórica (404/29/375 e 406/27/377) ficam como referência
no relatório JSON, sem bloquear.

### 1.5 MÉDIO — `.env` carregado do diretório errado

- `server/index.js` usava `import 'dotenv/config'` (lê `.env` do **CWD**) com o
  comentário recomendando `cd server && npm start` → com o `.env` na raiz, a
  API saía do ar com "variáveis ausentes". Além disso, uma tentativa de
  corrigir com `dotenv.config()` no corpo do módulo **não funciona em ESM**
  (imports são içados: `db/neon.js` avalia antes do corpo de `index.js`).
  Correção: **`server/env.js` como primeiro import** (ordem de avaliação de ESM
  garante o `.env` antes de `neon.js`/`auth.js`), raiz com prioridade e
  `server/.env` como fallback.
- `npm run migrate:*` não lia `.env` nenhum — `run-migrations.mjs` e
  `migrate-catalog-to-neon.mjs` agora carregam o `.env` da raiz (dotenv
  opcional: sem o pacote, segue o ambiente do shell).

Testado na prática: API subiu de `cd server && node index.js` e de
`node server/index.js` na raiz, lendo o mesmo `.env`.

### 1.6 BAIXO — lixo de repositório e superfície de ataque sem uso

Removidos:

- 7 arquivos-lixo de 1 byte: `docs/t.js`, `server/db/t.js`,
  `server/db/migrations/T.js`, `server/middleware/t.js`, `server/routes/T.js`,
  `server/services/t.ts`, `server/t.txt`;
- `index-BOUbIlB1.css` — CSS compilado commitado na raiz;
- `dist/` — build commitado no Git (`.gitignore` já excluía; no seu clone,
  rode `git rm -r --cached dist` se ainda estiver versionado);
- **`api/save-data.js`** — função Vercel legada que gravava dados arbitrários
  no R2 mediante `ADMIN_TOKEN`. Nenhuma referência no frontend (confirmado por
  grep). Superfície de ataque sem uso: removida, e `@aws-sdk/client-s3` saiu
  das dependências da raiz (continua no `server/`, onde é usada de fato).

---

## 2. Melhorias implementadas

1. **Teste de fumaça da API no repositório** — `scripts/test-server.mjs`
   (`npm run test:server`), 26 verificações reprodutíveis contra uma API no ar:
   - saúde (`/api/health` com estado do banco);
   - catálogo público (álbuns, formato, detalhe ordenado por `track_order`,
     paginação, faixa existente/inexistente);
   - **matriz de acesso da seção 21**: visitante sem prévia → `401
     AUTH_REQUIRED`, nenhuma URL assinada vazando, faixa inexistente → 404,
     favoritos/admin sem sessão → 401;
   - **seção 22**: os 6 níveis de aluguel com as horas corretas
     (24/48/72/120/240/360) e os 4 planos de assinatura;
   - **webhook com HMAC**: assinatura inválida → 401 (corpo nunca aplicado);
     assinatura válida + payload desconhecido → 400;
   - **fluxo autenticado ponta a ponta** (opcional, com
     `JM_TEST_EMAIL`/`JM_TEST_PASSWORD`): cadastro/entrada Better Auth,
     favoritar/listar/remover e — com `PAYMENT_WEBHOOK_SECRET` — aluguel 24h
     ativado por webhook, `expires_at − starts_at = 24h exatos` (relógio do
     SERVIDOR), `/api/rentals/me` marcando ativo e streaming liberado com
     **302 para URL assinada do R2**.
2. **Seeds e relatório de conferência regenerados** do catálogo v9
   (`002_seed_albums.sql`, `003_seed_tracks.sql`,
   `docs/relatorio-conferencia-catalogo.md/.json`) — antes, commitados de uma
   versão antiga do catálogo (404/29) em desacordo com o `mockData`.
3. **`server/db/migrations/004_verify.sql`** com os números esperados atualizados
   e nota para sempre usar o relatório corrente como referência.
4. **README atualizado** (v2.4.1): seção da auditoria, remoção de referências à
   `api/save-data.js`, estrutura com `server/` e scripts, status da Fase 2.
5. **`.env.example`** documenta que o `.env` da raiz é lido automaticamente por
   `server/env.js` e pelos scripts.
6. **`docs/GUIA-MIGRACAO-NEON.md`** com números/status reais (PostgreSQL 17
   real, zero drift Better Auth, smoke 26/26, 377 arquivos).
7. **Versão** do pacote: `2.4.0` → `2.4.1`.

---

## 3. Testes executados (evidências)

| # | Teste | Resultado |
| - | ----- | --------- |
| 1 | Build de produção (`vite build`) | OK — 287,06 kB JS / 28,75 kB CSS |
| 2 | Catálogo: 38 álbuns · 433 faixas · 406 com MP3 · 27 simuladas · 377 chaves | OK (`npm run migrate:report`, 11/11 verificações) |
| 3 | Revalidação R2 (377 MP3 + 38 capas) | **377/377 HTTP 200 · 0 erros** |
| 4 | Schema aplicado em PostgreSQL 17 real (runner `run-migrations.mjs`) | OK |
| 5 | Seeds aplicados no banco; `004_verify.sql`: 38/433/406/27/377 · 0 posições duplicadas | OK |
| 6 | Zero drift entre `001_schema.sql` e Better Auth 1.7.31 | OK (`getMigrations`: sem pendências) |
| 7 | Smoke test da API (`npm run test:server`) | **26/26 OK** |
| 8 | Seção 21 — visitante: 401 AUTH_REQUIRED, sem leak de URL assinada | OK |
| 9 | Seção 22 — aluguel 24h via webhook: `expires_at − starts_at = 24h` no servidor; streaming 302 assinado | OK |
| 10 | Webhook: assinatura inválida → 401; payload desconhecido (assinatura válida) → 400 | OK |
| 11 | `.env` da raiz lido pela API a partir de `server/` e da raiz | OK |
| 12 | Rate limit, 404 JSON e handler de erro sem stack no cliente | OK (codigo revisado + 404/400 testados) |

Registro da suíte (executada contra PostgreSQL 17 local com o catálogo migrado):

```
✓ Saúde · ✓ Catálogo (38) · ✓ Álbuns ordenados · ✓ Paginação · ✓ Faixa 151
✓ 404s · ✓ Streaming visitante 401 AUTH_REQUIRED · ✓ Sem leak de URL assinada
✓ Favoritos/Admin sem sessão → 401 · ✓ 6 níveis de aluguel (24/48/72/120/240/360)
✓ 4 planos · ✓ Webhook inválido → 401 · ✓ Webhook payload desconhecido → 400
✓ Better Auth cadastro/entrada · ✓ Favoritar/listar/remover com sessão
✓ Webhook ativa aluguel → 200 · ✓ expires_at = starts_at + 24h (servidor)
✓ /api/rentals/me ativo · ✓ Streaming com aluguel → 302 URL assinada
Resultado: 26/26 verificações OK
```

---

## 4. Estado e próximos passos

- **Frontend (Fase 1)**: inalterado em comportamento — só o catálogo corrigido
  (v9) e o bump de versão. Nada visual mudou; o layout já validado nas
  auditorias anteriores permanece.
- **API (Fase 2)**: pronta e testada contra PostgreSQL real. Para produzi-la no
  Neon: seguir `docs/GUIA-MIGRACAO-NEON.md` (passos 1–7) — criar projeto,
  preencher `.env`, `npm run migrate:schema`, conferir o relatório,
  `npm run migrate:apply`, `004_verify.sql`, subir `npm run server`.
- **Fase 3 (próxima)**: ligar o frontend à API (fetch em `/api/*`, Better Auth
  no lugar do login de demonstração, streaming por URL assinada, favoritos no
  banco). O funcionamento atual por `localStorage` permanece como base.
- **Pagamentos (Fase C)**: `server/services/payments.js` permanece stub
  honesto — assinaturas/aluguéis só são ativados pelo webhook com HMAC.
