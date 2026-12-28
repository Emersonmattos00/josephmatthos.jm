// api/index.js — entrada SERVERLESS da API na Vercel (v2.9.0).
// ----------------------------------------------------------------------------
// A Vercel usa este arquivo como função Node para TODAS as rotas /api/*
// (vercel.json reescreve /api/(.*) para cá). O app Express completo —
// health, catálogo, plays, streaming, auth, rádio, playlists, assinaturas,
// aluguéis, admin e webhooks — vive em server/index.js e é compartilhado
// com o modo local (npm run server). O req.url original chega intacto ao
// Express, então nenhuma rota muda.
// ----------------------------------------------------------------------------

import app from '../server/index.js';

export default function handler(req, res) {
  return app.handle(req, res);
}
