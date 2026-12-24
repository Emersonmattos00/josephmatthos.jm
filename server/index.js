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
  process.exit(1);
}

const app = express();
app.set('trust proxy', 1);

// ---------------------------------------------------------------------------
// Webhook PRIMEIRO, com corpo bruto (assinatura HMAC exige bytes exatos)
// ---------------------------------------------------------------------------
app.use('/api/webhooks', express.raw({ type: '*/*' }), webhooksRouter);

// ---------------------------------------------------------------------------
// Autenticação Better Auth (/api/auth/*)
// ---------------------------------------------------------------------------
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
api.use('/admin', adminRouter);

app.use('/api', api);

// ---------------------------------------------------------------------------
// 404 + tratamento de erros (nunca vazar stack para o cliente)
// ---------------------------------------------------------------------------
app.use('/api', (req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));
app.use((err, req, res, next) => {
  console.error('[erro]', err.message);
  if (err?.code === '23505') {
    return res.status(409).json({ error: 'Registro duplicado.' });
  }
  res.status(500).json({ error: 'Erro interno do servidor.' });
});

app.listen(PORT, () => {
  console.log(`\nJM Music API no ar em http://localhost:${PORT}`);
  console.log('  Saúde:      GET  /api/health');
  console.log('  Catálogo:   GET  /api/albums · /api/tracks');
  console.log('  Streaming:  GET  /api/stream/:trackId  (URL assinada R2, pós-autorização)');
  console.log('  Rádio:      GET  /api/radio (sequência embaralhada — assinantes ativos)');
  console.log('  Sessão:     GET  /api/me (usuário, papel, assinatura ativa)');
  console.log('  Auth:       /api/auth/sign-up · /api/auth/sign-in (Better Auth)\n');
});
