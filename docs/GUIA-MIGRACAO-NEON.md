# Guia de migração — JM Music no Neon (PostgreSQL)

Decisão arquitetural vigente: **Neon** é o banco definitivo do JM Music.
Este guia parte do **zero** (nenhum projeto criado ainda) até o catálogo
gravado e a API no ar. Ao final, o `mockData.js` continua intacto — só deixa
de ser a fonte da verdade depois que a conferência no Neon for aprovada.

---

## 0. O que já está pronto (não depende de credenciais)

| Item | Onde | Situação |
| --- | --- | --- |
| Schema definitivo (Better Auth 1.7 + catálogo + assinaturas + aluguéis + loja) | `server/db/migrations/001_schema.sql` | Testado em PostgreSQL 17 real; zero drift contra o gerador oficial do Better Auth |
| Seeds com IDs preservados (38 álbuns / 433 faixas) | `server/db/migrations/002_seed_albums.sql`, `003_seed_tracks.sql` | Gerados pelo dry-run |
| Relatório de conferência do catálogo | `docs/relatorio-conferencia-catalogo.md` (+ `.json`) | Gerado — revisar antes do apply |
| Consultas de verificação pós-seed | `server/db/migrations/004_verify.sql` | Pronto |
| API (auth, catálogo, streaming, favoritos, playlists, assinaturas, aluguéis, admin, webhook) | `server/` | Smoke test 26/26 contra PostgreSQL real (`npm run test:server`) |
| Script de migração (dry-run/apply) | `scripts/migrate-catalog-to-neon.mjs` | Testado |
| Executor de migrações | `scripts/run-migrations.mjs` | Testado |
| Variáveis de ambiente de referência | `.env.example` | Pronto |

---

## 1. Criar o projeto no Neon (conta do proprietário)

1. Acessar <https://neon.tech> e criar a conta (ou usar uma existente).
2. **Criar um projeto NOVO exclusivo para o JM Music** (não reaproveitar o
   banco de outro produto) — nome sugerido: `jm-music`.
3. Região: a mais próxima dos usuários (ex.: `aws/us-east-1` ou
   `aws/sa-east-1`).
4. No painel do projeto, em **Connection Details**, copiar as DUAS strings:

```
DATABASE_URL=postgresql://USUARIO:SENHA@ep-XXX-POOLER.regiao.aws.neon.tech/neondb?sslmode=require
DIRECT_URL=postgresql://USUARIO:SENHA@ep-XXX.regiao.aws.neon.tech/neondb?sslmode=require
```

* `DATABASE_URL` (com `-pooler`): a aplicação usa — suporta muitos clientes.
* `DIRECT_URL` (sem pooler): migrações e tarefas administrativas.
* O Neon fornece ambas no painel (branch padrão `main`).

## 2. Configurar o ambiente local

```bash
cp .env.example .env
# preencher DATABASE_URL, DIRECT_URL, BETTER_AUTH_SECRET (openssl rand -base64 32),
# BETTER_AUTH_URL, credenciais do R2 e PAYMENT_WEBHOOK_SECRET
npm install          # dependências do front + pg (migração)
cd server && npm install   # dependências da API
```

## 3. Aplicar o schema (banco ainda vazio)

```bash
node scripts/run-migrations.mjs
```

* Usa `DIRECT_URL` e registra cada arquivo em `schema_migrations`.
* `001_schema.sql` é idempotente (`IF NOT EXISTS`) — pode reexecutar.

## 4. Revisar o relatório de conferência (passo OBRIGATÓRIO)

Abrir `docs/relatorio-conferencia-catalogo.md` e conferir:

* Contagens do catálogo v2026-12-24-v10: 38 álbuns / 433 faixas / 433 com áudio /
  0 sem áudio / 404 chaves distintas (conferir com o relatório gerado — ele
  segue o mockData corrente; o relatório versionado em `docs/` é da v9).
* Tabela de álbuns (slug, capa, nº de faixas, faixas sem áudio).

Se algo divergir, NÃO aplicar o seed — corrigir o catálogo e regenerar:

```bash
npm run migrate:report
```

## 5. Gravar o catálogo no Neon

```bash
npm run migrate:apply     # exige DATABASE_URL no .env
```

* Preserva todos os IDs (INSERT explícito + `setval` das sequências).
* Nunca apaga dados; sobre banco já populado exige `--force` (upsert por id).
* Ao final imprime as contagens gravadas.

## 6. Verificar no Neon

Rodar `server/db/migrations/004_verify.sql` no SQL Editor do Neon:

* Contagens = relatório (38/433/433/0/404 na v10).
* Zero linhas na consulta de posições duplicadas.
* Sequências `albums_id_seq`/`tracks_id_seq` acima do maior id preservado.

## 7. Subir a API

```bash
npm run server           # ou: cd server && npm start
# → http://localhost:8787/api/health
```

Endpoints principais:

| Rota | Acesso | Função |
| --- | --- | --- |
| `GET /api/health` | público | status do serviço e do banco |
| `GET /api/albums`, `GET /api/tracks` | público | catálogo publicado |
| `GET /api/stream/:trackId` | matriz §21 | URL assinada do R2 (prévia ou completa) |
| `POST /api/tracks/:id/plays` | público | histórico de reprodução |
| `GET/POST/DELETE /api/favorites` | usuário | favoritos no banco |
| `GET/POST/DELETE /api/playlists` | usuário | playlists |
| `GET /api/subscriptions/me` + `/checkout` | usuário | assinaturas |
| `GET /api/rentals/me` + `/checkout` | usuário | aluguéis (validade no servidor) |
| `/api/auth/sign-up`, `/api/auth/sign-in` | público | Better Auth |
| `POST /api/webhooks/payments` | gateway | ativa assinatura/aluguel |
| `GET /api/admin/stats`, `/api/admin/users`, CRUD do catálogo | admin | painel |

## 8. Decisão de autenticação (Better Auth)

Implementado: **Better Auth como biblioteca dentro da API Node** — a
integração documentada pelo Neon para apps com backend próprio. Tabelas
`user`, `session`, `account`, `verification` ficam no Neon; cada cadastro
gera automaticamente o perfil em `profiles` (com `role`).

* Para ativar OAuth depois: `socialProviders` em `server/auth/auth.js`.
* Se no futuro optar pela integração gerenciada (Neon Auth no painel), a
  troca fica isolada em `server/auth/auth.js` — rotas e middlewares não mudam.

## 9. Bucket privado no R2 (migração da mídia)

1. No Cloudflare, criar bucket **privado** `jm-music-media` (mesma conta).
2. Criar API Token R2 (Object Read) e preencher `R2_*` no `.env`.
3. Copiar os MP3 do domínio público para o bucket privado mantendo os
   caminhos (`premium/<álbum>/<faixa>.mp3`) — 404 arquivos distintos hoje.
4. Capas/imagens seguem no domínio público atual (`assets/img/…`).
5. Prévias de 30 s (opcional, Fase 3): bucket `previas/<álbum>/<faixa>.mp3`
   → coluna `preview_key` já existe.

## 10. Ordem das fases seguintes (resumo)

1. **Agora**: schema + seed + conferência (passos 1–6).
2. **Fase B (interface)**: front consome `/api` (base configurável por `VITE_API_BASE_URL`);
   localStorage continua como fallback/offline até validar.
3. **Fase C (monetização)**: gateway real no lugar do stub
   (`server/services/payments.js`), webhook ativa assinatura/aluguel com
   validade calculada no servidor (6 níveis §22 já implementados).
4. **Fase D (produção)**: API na Vercel/Render/Fly com as mesmas variáveis
   de ambiente; domínio próprio na frente.

---

### Checklist final antes de trocar a fonte do catálogo

- [ ] Relatório de conferência revisado e aprovado.
- [ ] `004_verify.sql` batendo linha a linha no Neon.
- [ ] `/api/health` com `database: "ok"`.
- [ ] Cadastro/login via Better Auth funcionando (perfil criado em `profiles`).
- [ ] Streaming de uma faixa real pelo `curl -L` seguindo o 302.
- [ ] Aluguel `24h` concedido manualmente no banco e respeitado (e bloqueado
      após `expires_at`).
- [ ] Backup inicial do Neon (ponto de restauração antes do front migrar).
