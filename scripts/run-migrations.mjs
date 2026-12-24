// scripts/run-migrations.mjs
// ============================================================================
// Aplica as migrações SQL (server/db/migrations/*.sql) no Neon, em ordem
// alfabética, registrando cada arquivo em schema_migrations.
//
//   * Usa DIRECT_URL (conexão direta, sem pooler) — recomendação do Neon
//     para migrações. Se DIRECT_URL não existir, cai para DATABASE_URL.
//   * Idempotente: arquivos já registrados são pulados.
//   * Idempotência dos próprios arquivos: 001_schema.sql usa IF NOT EXISTS;
//     os seeds (002/003) são controlados pelo migrate-catalog-to-neon.mjs.
//
// Uso:
//   node scripts/run-migrations.mjs
//   node scripts/run-migrations.mjs --reset   # reexecuta TUDO (cuidado: só
//                                             # em banco novo/vazio)
// ============================================================================

import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { loadEnv, confirmOrExit, maskedDbTarget, sslOption } from './_confirm.mjs';

// O .env da raiz precisa ser carregado ANTES de ler as variáveis (antes o
// script só enxergava variáveis exportadas no shell).
await loadEnv();

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const MIGRATIONS_DIR = join(ROOT, 'server', 'db', 'migrations');

const { DIRECT_URL, DATABASE_URL } = process.env;
const conn = DIRECT_URL || DATABASE_URL;

if (!conn) {
  console.error('Faltam DIRECT_URL e DATABASE_URL no ambiente (.env). Exemplo:');
  console.error('  DATABASE_URL=postgresql://usuario:senha@host-pooler/neondb?sslmode=require');
  console.error('  DIRECT_URL=postgresql://usuario:senha@host/neondb?sslmode=require');
  process.exit(1);
}

const { default: pg } = await import('pg');
const pool = new pg.Pool({
  connectionString: conn,
  ssl: sslOption(conn),
});

const RESET = process.argv.includes('--reset');
// 004_verify.sql é conferência (SELECTs), não migração: executá-lo aqui só
// registraria um "aplicado" enganoso. Rode-o manualmente no Neon.
const VERIFY_ONLY = new Set(['004_verify.sql']);

await confirmOrExit(
  `Aplicar migrações${RESET ? ' com --reset (REEXECUTA tudo)' : ''} em ${maskedDbTarget(conn)}?`
);

try {
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query(
    'ALTER TABLE schema_migrations ADD COLUMN IF NOT EXISTS checksum TEXT'
  );

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql') && /^\d{3}_/.test(f))
    .sort();

  const appliedRows = (await pool.query('SELECT filename, checksum FROM schema_migrations')).rows;
  const applied = new Map(appliedRows.map((r) => [r.filename, r.checksum]));

  for (const file of files) {
    const isSeed = file.startsWith('002') || file.startsWith('003');
    if (VERIFY_ONLY.has(file)) {
      console.log(`→ ${file}: arquivo de conferência (SELECTs) — não é migração, pulando`);
      continue;
    }
    if (isSeed) {
      console.log(`→ ${file}: seed do catálogo é aplicado por migrate-catalog-to-neon.mjs --apply (aqui só registrado se já existir)`);
      continue;
    }
    const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    if (applied.has(file) && !RESET) {
      const recorded = applied.get(file);
      if (recorded && recorded !== checksum) {
        // Arquivo já aplicado foi EDITADO depois: pular em silêncio deixaria
        // o banco divergindo do repositório sem ninguém perceber.
        console.error(`✗ ${file}: checksum diverge do aplicado — migração editada após aplicada. Crie uma nova migração em vez de editar esta.`);
        process.exitCode = 1;
        break;
      }
      console.log(`• ${file}: já aplicado, pulando`);
      continue;
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query(
        `INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)
         ON CONFLICT (filename) DO UPDATE SET applied_at = NOW(), checksum = EXCLUDED.checksum`,
        [file, checksum]
      );
      await client.query('COMMIT');
      console.log(`✓ ${file} aplicado`);
    } catch (err) {
      await client.query('ROLLBACK');
      console.error(`✗ ${file} falhou: ${err.message}`);
      process.exitCode = 1;
      break;
    } finally {
      client.release();
    }
  }
} finally {
  await pool.end();
}
