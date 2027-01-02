// server/index.js
// ----------------------------------------------------------------------------
// API do JM Music — arquitetura decidida:
//
//   Navegador (React+Vite) → ESTA API (Node) → Neon (PostgreSQL)
//                                           → Cloudflare R2 (URLs assinadas)
//
// A API nunca expõe credenciais ao navegador; o streaming só sai por URL
// assinada após autorização (seção 21); assinaturas/aluguéis só são ativados
// por webhook (seção 22 — validade sempre no servidor).
//
// Execução:
//   cd server && npm install && npm start        (ou: npm run dev)
//   Variáveis em .env na RAIZ do projeto (ver .env.example).
// ----------------------------------------------------------------------------

// PRIMEIRO import: garante o .env da raiz carregado antes de qualquer módulo
// que leia variáveis na avaliação (db/neon.js, auth/auth.js). Ver env.js.
import './env.js';

import express from 'express';
import { toNodeHandler } from 'better-auth/node';
import { hashPassword } from 'better-auth/crypto';
import { timingSafeEqual } from 'node:crypto';

import { auth } from './auth/auth.js';
import { assertDatabaseUrl, query } from './db/neon.js';
import { rateLimit } from './middleware/rateLimit.js';
import albumsRouter from './routes/albums.js';
import tracksRouter from './routes/tracks.js';
import meRouter from './routes/me.js';
import streamingRouter from './routes/streaming.js';
import radioRouter from './routes/radio.js';
import favoritesRouter from './routes/favorites.js';
import playlistsRouter from './routes/playlists.js';
import subscriptionsRouter from './routes/subscriptions.js';
import rentalsRouter from './routes/rentals.js';
import storeRouter from './routes/store.js';
import { isAdminEmail } from './services/adminEmails.js';
import adminRouter from './routes/admin.js';
import webhooksRouter from './routes/webhooks.js';

const PORT = Number(process.env.PORT) || 8787;

// ---------------------------------------------------------------------------
// Diagnóstico de ambiente ANTES de subir (evita "sobe e quebra depois")
// ---------------------------------------------------------------------------
const missing = [];
if (!assertDatabaseUrl()) missing.push('DATABASE_URL');
if (!process.env.BETTER_AUTH_SECRET) missing.push('BETTER_AUTH_SECRET');
if (!process.env.R2_ACCOUNT_ID) missing.push('R2_ACCOUNT_ID (R2)');
if (!process.env.R2_ACCESS_KEY_ID) missing.push('R2_ACCESS_KEY_ID (R2)');
if (!process.env.R2_SECRET_ACCESS_KEY) missing.push('R2_SECRET_ACCESS_KEY (R2)');
if (!process.env.R2_BUCKET) missing.push('R2_BUCKET (R2)');
if (!process.env.PAYMENT_WEBHOOK_SECRET) {
  console.warn('[env] PAYMENT_WEBHOOK_SECRET ausente — webhook de pagamentos rejeitará chamadas.');
}
if (missing.length) {
  console.error('[env] Variáveis ausentes:', missing.join(', '));
  console.error('[env] Copie .env.example para .env e preencha (guia: docs/GUIA-MIGRACAO-NEON.md).');
  // Execução direta sem ambiente: não sobe. Importado (serverless): não
  // derruba a função — /api/health responde degradado e o front usa o local.
  if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) process.exit(1);
}

const app = express();
app.disable('x-powered-by');
// trust proxy: atrás de 1 proxy (Vercel/nginx) o req.ip vem do X-Forwarded-For.
// Se a API for exposta DIRETO à internet, defina TRUST_PROXY=0 — senão um
// cliente forja X-Forwarded-For e fura o rate limit por IP.
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1) || 0);

// Cabeçalhos de segurança + respostas da API nunca cacheáveis (sessão,
// assinaturas e redirects para URL assinada não podem ficar em cache).
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// ---------------------------------------------------------------------------
// Webhook PRIMEIRO, com corpo bruto (assinatura HMAC exige bytes exatos)
// ---------------------------------------------------------------------------
app.use('/api/webhooks', rateLimit('webhook'), express.raw({ type: '*/*', limit: '64kb' }), webhooksRouter);

// ---------------------------------------------------------------------------
// Autenticação Better Auth (/api/auth/*)
// ---------------------------------------------------------------------------
// Rate limit reforçado só nas rotas de credencial (força bruta); get-session
// e demais rotas do Better Auth seguem no limite normal do próprio Better Auth.
app.use(
  ['/api/auth/sign-in', '/api/auth/sign-up'],
  rateLimit('sensitive')
);
// Recuperação do dono (sem provedor de e-mail): redefine a senha da conta
// ADMIN_EMAIL mediante ADMIN_RECOVERY_TOKEN definido nas variáveis da
// Vercel pelo próprio dono. Sem o token configurado, a rota não existe.
app.post('/api/auth/recover-owner', rateLimit('sensitive'), express.json({ limit: '16kb' }), async (req, res) => {
  const expected = process.env.ADMIN_RECOVERY_TOKEN || '';
  const adminEmail = String(req.body?.email || '').trim().toLowerCase();
  const { email, token, newPassword } = req.body ?? {};
  if (expected.length < 32) return res.status(404).json({ error: 'Recuperação não configurada.' });
  const given = Buffer.from(String(token || ''));
  const want = Buffer.from(expected);
  if (!isAdminEmail(adminEmail) || given.length !== want.length || !timingSafeEqual(given, want)) {
    return res.status(401).json({ error: 'E-mail ou token de recuperação incorretos.' });
  }
  if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
    return res.status(400).json({ error: 'A nova senha precisa de 8 a 128 caracteres.' });
  }
  try {
    let { rows } = await query('SELECT id FROM "user" WHERE lower(email) = $1', [adminEmail]);
    if (!rows[0]) {
      // Conta ainda não existe no banco: cria já com a nova senha e papel
      // admin (hook de cadastro promove o ADMIN_EMAIL).
      await auth.api.signUpEmail({
        body: { name: 'Emerson Mattos', email: adminEmail, password: newPassword }, headers: new Headers({ 'x-owner-recovery': '1' }),
      });
      ({ rows } = await query('SELECT id FROM "user" WHERE lower(email) = $1', [adminEmail]));
      if (!rows[0]) return res.status(500).json({ error: 'Não foi possível criar a conta do dono.' });
      await query(`UPDATE profiles SET role = 'admin' WHERE id = $1`, [rows[0].id]);
      return res.json({ ok: true, created: true });
    }
    const hashed = await hashPassword(newPassword);
    const upd = await query(
      `UPDATE "account" SET password = $2, "updatedAt" = now()
        WHERE "userId" = $1 AND "providerId" = 'credential'`,
      [rows[0].id, hashed]
    );
    if (!upd.rowCount) {
      await query(
        `INSERT INTO "account" (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
         VALUES (gen_random_uuid()::text, $1, 'credential', $1, $2, now(), now())`,
        [rows[0].id, hashed]
      );
    }
    await query('DELETE FROM "session" WHERE "userId" = $1', [rows[0].id]);
    await query(`UPDATE profiles SET role = 'admin' WHERE id = $1`, [rows[0].id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[recover-owner]', err.message);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  }
});

app.all('/api/auth/*', toNodeHandler(auth));

// ---------------------------------------------------------------------------
// API pública e autenticada
// ---------------------------------------------------------------------------
const api = express.Router();
api.use(rateLimit('normal'));
api.use(express.json({ limit: '1mb' }));

api.get('/health', async (req, res) => {
  let database = 'ok';
  try {
    await query('SELECT 1');
  } catch {
    database = 'indisponível';
  }
  res.json({
    status: 'ok',
    service: 'jm-music-api',
    database,
    auth: 'better-auth',
    time: new Date().toISOString(),
  });
});

api.use('/me', meRouter);
api.use('/albums', albumsRouter);
api.use('/tracks', tracksRouter);
api.use('/stream', streamingRouter);
api.use('/radio', radioRouter);
api.use('/favorites', favoritesRouter);
api.use('/playlists', playlistsRouter);
api.use('/subscriptions', subscriptionsRouter);
api.use('/rentals', rentalsRouter);
api.use('/store', storeRouter);
api.use('/admin', adminRouter);

app.use('/api', api);

// ---------------------------------------------------------------------------
// 404 + tratamento de erros (nunca vazar stack para o cliente)
// ---------------------------------------------------------------------------
app.use('/api', (req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));
app.use((err, req, res, next) => {
  // Erros do body-parser são do cliente (JSON inválido/corpo grande), não 500.
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Corpo da requisição muito grande.' });
  }
  if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({ error: 'JSON inválido.' });
  }
  console.error('[erro]', err.message);
  if (err?.code === '23505') {
    return res.status(409).json({ error: 'Registro duplicado.' });
  }
  if (err?.code === '23503') {
    return res.status(400).json({ error: 'Referência inexistente.' });
  }
  if (err?.code === '22P02' || err?.code === '22003') {
    return res.status(400).json({ error: 'Valor inválido.' });
  }
  res.status(500).json({ error: 'Erro interno do servidor.' });
});

// Serverless (Vercel): api/index.js importa este app sem abrir porta.
// Local (npm run server): execução direta abre a porta.
const executadoDireto = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (executadoDireto) app.listen(PORT, () => {
  console.log(`\nJM Music API no ar em http://localhost:${PORT}`);
  console.log('  Saúde:      GET  /api/health');
  console.log('  Catálogo:   GET  /api/albums · /api/tracks');
  console.log('  Streaming:  GET  /api/stream/:trackId  (URL assinada R2, pós-autorização)');
  console.log('  Rádio:      GET  /api/radio (sequência embaralhada — assinantes ativos)');
  console.log('  Sessão:     GET  /api/me (usuário, papel, assinatura ativa)');
  console.log('  Auth:       /api/auth/sign-up · /api/auth/sign-in (Better Auth)\n');
});

export default app;
