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
  ssl: conn.includes('sslmode=disable') ? false : { rejectUnauthorized: false },
});

const RESET = process.argv.includes('--reset');

try {
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql') && /^\d{3}_/.test(f))
    .sort();

  const applied = new Set(
    (await pool.query('SELECT filename FROM schema_migrations')).rows.map((r) => r.filename)
  );

  for (const file of files) {
    const isSeed = file.startsWith('002') || file.startsWith('003');
    if (isSeed) {
      console.log(`→ ${file}: seed do catálogo é aplicado por migrate-catalog-to-neon.mjs --apply (aqui só registrado se já existir)`);
      continue;
    }
    if (applied.has(file) && !RESET) {
      console.log(`• ${file}: já aplicado, pulando`);
      continue;
    }
    const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      if (RESET) {
        await client.query(
          `INSERT INTO schema_migrations (filename) VALUES ($1)
           ON CONFLICT (filename) DO UPDATE SET applied_at = NOW()`,
          [file]
        );
      } else {
        await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
      }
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
