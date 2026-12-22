# Histórico (rascunhos SUPERSEDED — não usar em produção)

Estes arquivos foram entregues durante o desenvolvimento, mas já foram
substituídos por versões finais dentro do próprio projeto:

| Arquivo aqui | Substituído por | Motivo |
| --- | --- | --- |
| `jm-musica-schema-postgres-v1.sql` | `server/db/migrations/001_schema.sql` | rascunho inicial do schema |
| `jm-musica-schema-neon-v2.sql` | `server/db/migrations/001_schema.sql` | usa `providerAccountId` (modelo Better Auth v1.2); a versão final usa `"accountId"` (Better Auth v1.7, conferida com o gerador oficial) e timestamps com `NOT NULL DEFAULT NOW()` |
| `mockData-corrigido.js` | `src/data/mockData.js` | CATALOG_VERSION `2026-12-19-v5`; a versão do projeto é `2026-12-22-v9` (revalidação do bucket R2: 263/269 voltaram ao áudio real, 131/261/265 simuladas) |

Qualquer execução de schema deve usar `scripts/run-migrations.mjs`
(pasta `server/db/migrations/`), nunca os arquivos desta pasta.
