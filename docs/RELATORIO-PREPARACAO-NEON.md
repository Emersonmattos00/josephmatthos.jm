# Relatório — Preparação da infraestrutura Neon (v2.4.0)

Data: 22/12/2026 · Base: decisão arquitetural "Neon (PostgreSQL) no lugar do
Supabase" + seções 20–24 da auditoria. Este relatório documenta o que foi
construído e testado nesta fase, sem credenciais reais do Neon.

## 1. Resposta à decisão de infraestrutura

* **Neon**: banco PostgreSQL definitivo — schema v2 criado e testado.
* **Better Auth**: implementado como biblioteca na API Node (integração
  documentada pelo Neon), com sincronização automática `user` → `profiles`.
* **R2**: permanece como ÚNICA mídia (áudio privado via URL assinada;
  capas no domínio público atual).
* **Contas/projetos**: nenhum projeto Neon existe neste ambiente — a criação
  da conta e do projeto `jm-music` é do proprietário; todo o restante já está
  pronto para receber as duas connection strings (pooled + direta).

## 2. Entregas desta fase

| Arquivo | Descrição |
| --- | --- |
| `server/db/migrations/001_schema.sql` | Schema v2: Better Auth (user/session/account/verification) + profiles + albums + tracks + favorites + playlists + playlist_tracks + playback_history + subscriptions + rentals + products/orders/order_items (Loja, Fase C) + índices. Aditivos documentados ao modelo aprovado: `featured`, `plays`, `tier` em rentals com CHECK dos 6 níveis, índice parcial de assinatura única ativa, preços em centavos. |
| `server/db/migrations/002_seed_albums.sql` | 38 álbuns com IDs preservados + setval |
| `server/db/migrations/003_seed_tracks.sql` | 433 faixas com IDs preservados, `album_id` como FK real, `audio_key` relativo a `premium/` |
| `server/db/migrations/004_verify.sql` | Consultas de conferência pós-seed |
| `scripts/migrate-catalog-to-neon.mjs` | Dry-run valida 11 regras e gera relatório + seeds; `--apply` grava (nunca apaga; exige `--force` para upsert) |
| `scripts/run-migrations.mjs` | Executor com controle em `schema_migrations` (usa DIRECT_URL) |
| `docs/relatorio-conferencia-catalogo.md` + `.json` | Relatório de conferência real do catálogo v2026-12-21-v8 |
| `server/` completo | API Node: Better Auth, catálogo público, streaming §21 (URL assinada + Range), favoritos, playlists, assinaturas, aluguéis §22 (validade no servidor), admin, webhook HMAC |
| `.env.example` | Referência completa de variáveis |
| `docs/GUIA-MIGRACAO-NEON.md` | Passo a passo do zero ao catálogo no Neon |

## 3. Correções descobertas e aplicadas durante os testes

| Achado | Correção |
| --- | --- |
| Teste de "caminho seguro" rejeitava nomes de ARQUIVO com `..` no meio (`ninguem..mp3`, `ainda-da-tempo..mp3` — ambos HTTP 200 no R2 na revalidação de 22/12) | Validação passou a rejeitar apenas SEGMENTOS de caminho `.`/`..` (traversal real); nomes legítimos passam |
| Chave de capa gravada sem o prefixo do bucket | Seeds agora gravam a chave completa (`assets/img/…`), coerente com o schema |
| Título de faixa contém `;` ("Hoje; Só Hoje" — id 174) e quebrava scripts SQL divididos por `;` | Splitter do test-harness passou a respeitar strings SQL; em produção o `pg` real envia statement único — sem risco |
| `/api/favorites` devolvia 500 quando a verificação de sessão falhava (ex.: banco indisponível) | Middleware `authenticate` e streaming em **fail-closed**: falha de verificação = 401; nunca abre acesso por erro técnico |
| SDK AWS gerava URL em virtual-host style | `forcePathStyle: true` no cliente R2 (padrão dos docs do Cloudflare) |

## 4. Testes executados (com evidência)

### 4.1 Catálogo (dry-run real, hoje)
11/11 validações OK: 433 faixas · 38 álbuns · 433/433 com `album_id` ·
0 ids duplicados · 38 slugs únicos · 0 posições repetidas · 375 chaves
distintas seguras · 404 com áudio · 29 sem áudio · 0 capas próprias.
Saída: relatório + seeds gerados; **nada gravado no Neon** (não existe
projeto ainda).

### 4.2 Schema SQL no PostgreSQL em memória (pg-mem) — 10/10
`001_schema.sql`, `002_seed_albums.sql`, `003_seed_tracks.sql` aplicados;
contagens pós-seed = 38/433/404/29/375/15 (bate com a auditoria); fluxo
usuário→perfil→favorito→aluguel→assinatura OK; FK bloqueia usuário fantasma;
UNIQUE(album_id, track_order) bloqueia posição repetida; CHECK rentals
bloqueia expiração antes do início; consulta por álbum devolve 38 linhas.
Limitação conhecida do pg-mem: `pg_get_serial_sequence`/`setval` não são
emulados (executados no pg real do Neon — validados sintaticamente).

### 4.3 Smoke test da API — 6/6
1. `rentalPlans`: 6 níveis §22 (24h=24, 48h=48, 3d=72, 5d=120, 10d=240, 15d=360) com `computeExpiry` exato.
2. R2: URL assinada SigV4 offline com endpoint/assinatura corretos (path style).
3. Webhook: HMAC valida assinatura correta, rejeita inválida e rejeita corpo alterado.
4. `slugify` idêntico ao da migração (inclusive título com `;`).
5. Boot real + `/api/health` responde (`database: "indisponível"` com dummy — esperado); webhook inválido → 401; `/api/albums` sem banco → 500 JSON controlado.
6. Rota protegida sem sessão → 401 JSON `Autenticação necessária.` (fail-closed).

### 4.4 Frontend
`npx vite build` ✓ — 1.591 módulos, `dist/` gerado sem erros (nada do front
foi alterado nesta fase; v2.3.1 segue intacta).

### 4.5 Revalidação de mídia (herdada de hoje)
375/375 MP3 distintos HTTP 200 · capas 38/38 OK · 29 faixas em modo simulado
(`verificacao-catalogo-r2-revalidacao-2026-12-22.txt`).

## 5. O que NÃO foi feito (depende do proprietário)

1. **Criar conta/projeto no Neon** e fornecer `DATABASE_URL` (pooled) e
   `DIRECT_URL` — não há credenciais neste ambiente e a conta é do titular.
2. Executar schema/seed contra o Neon real (passos 3/5/6 do guia).
3. Gateway de pagamento real (stub documentado em `server/services/payments.js`).
4. Bucket privado no R2 e cópia dos 375 MP3 (guia, seção 9).
5. Troca da fonte do catálogo no front — só APÓS a conferência no Neon
   aprovada (regra: não apagar/substituir o catálogo atual antes disso).

## 6. Estado do projeto

* Versão: **2.4.0** (front v2.3.1 intacto + infraestrutura Neon).
* `mockData.js` continua sendo a fonte da verdade até a conferência no Neon.
* Estrutura `server/` conforme proposta aprovada (db, auth, middleware,
  routes, services).
