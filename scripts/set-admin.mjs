// scripts/set-admin.mjs
// Promove/demota o papel de um usuário em `profiles` (o papel é sempre do
// servidor — ver server/middleware/authorize.js).
//
// Uso:
//   npm run set-admin -- pessoa@exemplo.com            # promove a admin
//   npm run set-admin -- pessoa@exemplo.com --demote   # volta a listener
//   npm run set-admin -- pessoa@exemplo.com --yes      # sem prompt (automação)
//
// O usuário precisa já ter conta criada pelo site (profiles é criado no
// cadastro pelo Better Auth). Não demove o último administrador.

import { loadEnv, confirmOrExit, maskedDbTarget, sslOption } from './_confirm.mjs';

await loadEnv();

const args = process.argv.slice(2).filter((a) => a !== '--yes');
const demote = args.includes('--demote');
const email = args.find((a) => !a.startsWith('--'))?.trim().toLowerCase();

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Uso: npm run set-admin -- <email> [--demote] [--yes]');
  process.exit(1);
}

const conn = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!conn) {
  console.error('Faltam DIRECT_URL/DATABASE_URL no .env da raiz.');
  process.exit(1);
}

const role = demote ? 'listener' : 'admin';
await confirmOrExit(`Definir role='${role}' para ${email} em ${maskedDbTarget(conn)}?`);

const { default: pg } = await import('pg');
const pool = new pg.Pool({ connectionString: conn, ssl: sslOption(conn) });
try {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'SELECT id, email, role FROM profiles WHERE lower(email) = $1 FOR UPDATE',
      [email]
    );
    if (!rows[0]) {
      await client.query('ROLLBACK');
      console.error(`Nenhum perfil com e-mail ${email}. A conta já foi criada pelo site?`);
      process.exitCode = 1;
    } else if (rows[0].role === role) {
      await client.query('ROLLBACK');
      console.log(`${email} já tem role='${role}'. Nada a fazer.`);
    } else {
      if (demote) {
        const { rows: admins } = await client.query(
          "SELECT COUNT(*)::int AS n FROM profiles WHERE role = 'admin'"
        );
        if (admins[0].n <= 1) {
          await client.query('ROLLBACK');
          console.error('Abortado: este é o último administrador.');
          process.exitCode = 1;
          throw new Error('last-admin');
        }
      }
      const { rows: updated } = await client.query(
        'UPDATE profiles SET role = $2 WHERE id = $1 RETURNING email, role',
        [rows[0].id, role]
      );
      await client.query('COMMIT');
      console.log(`✓ ${updated[0].email} agora é '${updated[0].role}'. Recarregue o site para ver o Painel.`);
    }
  } catch (err) {
    if (err.message !== 'last-admin') {
      try { await client.query('ROLLBACK'); } catch { /* já encerrado */ }
      throw err;
    }
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
