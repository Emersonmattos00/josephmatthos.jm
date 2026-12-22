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

const sslOption = (url) =>
  url && url.includes('sslmode=disable') ? false : { rejectUnauthorized: false };

export const pool = poolerUrl
  ? new pg.Pool({ connectionString: poolerUrl, ssl: sslOption(poolerUrl), max: 10 })
  : null;

// Pool administrativo só é separado quando DIRECT_URL é distinta do pooler.
export const adminPool =
  directUrl && directUrl !== poolerUrl
    ? new pg.Pool({ connectionString: directUrl, ssl: sslOption(directUrl) })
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
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
