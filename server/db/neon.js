// server/db/neon.js
// ----------------------------------------------------------------------------
// Conexão com o Neon PostgreSQL.
//
//   DATABASE_URL  → conexão POOLED (host com -pooler): usada pela aplicação
//                   web — recomendação da documentação do Neon.
//   DIRECT_URL    → conexão DIRETA (sem pooler): migrações e tarefas
//                   administrativas (scripts/run-migrations.mjs).
//
// O navegador NUNCA fala com o Neon: só esta API fala.
// ----------------------------------------------------------------------------

import pg from 'pg';

const poolerUrl = process.env.DATABASE_URL;
const directUrl = process.env.DIRECT_URL || poolerUrl;

// TLS com verificação de certificado por padrão (o Neon apresenta cert válido).
// rejectUnauthorized:false aceitaria qualquer certificado (MITM na conexão com
// o banco). Só desative explicitamente para um Postgres local autoassinado:
// PGSSL_REJECT_UNAUTHORIZED=false.
const sslOption = (url) => {
  if (!url || url.includes('sslmode=disable')) return false;
  return { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== 'false' };
};

const poolOptions = (url) => ({
  connectionString: url,
  ssl: sslOption(url),
  max: 5,
  connectionTimeoutMillis: 10_000,
  idleTimeoutMillis: 30_000,
  query_timeout: 30_000,
});

export const pool = poolerUrl ? new pg.Pool(poolOptions(poolerUrl)) : null;
if (pool) pool.on('error', (err) => console.error('[db] erro em cliente ocioso:', err.message));

// Pool administrativo só é separado quando DIRECT_URL é distinta do pooler.
export const adminPool =
  directUrl && directUrl !== poolerUrl
    ? new pg.Pool(poolOptions(directUrl))
    : pool;

export function assertDatabaseUrl() {
  if (!poolerUrl) {
    console.error(
      [
        '',
        'DATABASE_URL não configurada. Exemplo de .env (raiz do projeto):',
        '  DATABASE_URL=postgresql://usuario:senha@ep-xxx-pooler.regiao.aws.neon.tech/neondb?sslmode=require',
        '  DIRECT_URL=postgresql://usuario:senha@ep-xxx.regiao.aws.neon.tech/neondb?sslmode=require',
        '',
      ].join('\n')
    );
    return false;
  }
  return true;
}

/** Consulta simples no pool da aplicação. */
export const query = (text, params) => {
  if (!pool) throw new Error('DATABASE_URL não configurada — API sem banco.');
  return pool.query(text, params);
};

/** Transação: fn(client) roda dentro de BEGIN … COMMIT (ROLLBACK no erro). */
export async function tx(fn) {
  if (!pool) throw new Error('DATABASE_URL não configurada — API sem banco.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    // Falha no ROLLBACK não pode mascarar o erro original; a conexão é
    // descartada (release com erro) para não voltar suja ao pool.
    try {
      await client.query('ROLLBACK');
    } catch {
      client.release(err);
      throw err;
    }
    throw err;
  } finally {
    // release() duplicado é ignorado pelo pg após release(err) acima.
    try { client.release(); } catch { /* já liberado */ }
  }
}
