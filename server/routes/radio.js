// server/routes/radio.js
// ----------------------------------------------------------------------------
// GET /api/radio — Rádio Joseph Matthos (v2.6.0).
//
// Devolve a sequência embaralhada de TODAS as faixas publicadas COM arquivo
// de áudio — a rotação completa da rádio. Regras:
//
//   * Exclusiva para ASSINANTES ATIVOS (qualquer plano: monthly, quarterly,
//     semiannual, annual) e administradores — a decisão é SEMPRE do servidor
//     (seção 21): status + expires_at recalculados aqui, nunca no navegador.
//   * Visitante → 401; logado sem assinatura ativa → 403 PREMIUM_REQUIRED.
//   * Fisher-Yates puro: sequência sem repetição até completar o ciclo —
//     o frontend percorre a fila inteira antes de repetir alguma faixa.
//   * Cada TOQUE segue autorizado individualmente por /api/stream/:id
//     (URL assinada R2, 60 s, HTTP Range). Esta rota não emite mídia —
//     apenas a ordem de execução; o áudio nunca sai sem autorização.
//   * Faixas simuladas (sem audio_key) ficam de fora: rádio toca só música
//     de verdade.
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { query } from '../db/neon.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

/** Fisher-Yates in-place — distribuição uniforme, sem vieses de sort(). */
function shuffleIds(ids) {
  for (let i = ids.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

router.get('/', authenticate, async (req, res, next) => {
  try {
    // Papel do perfil de negócio (não confundir com a sessão do Better Auth).
    const { rows: profile } = await query(
      'SELECT role FROM profiles WHERE id = $1',
      [req.user.id]
    );
    const isAdmin = (profile[0]?.role ?? 'listener') === 'admin';

    // Assinatura ativa: validade calculada NO SERVIDOR (relógio do navegador
    // nunca decide — mesma regra do streaming).
    let premium = isAdmin;
    if (!premium) {
      const { rows: subs } = await query(
        `SELECT status, expires_at
           FROM subscriptions
          WHERE user_id = $1 AND status = 'active'
          ORDER BY expires_at DESC
          LIMIT 1`,
        [req.user.id]
      );
      premium = Boolean(subs[0]) && new Date(subs[0].expires_at) > new Date();
    }

    if (!premium) {
      return res.status(403).json({
        error: 'A Rádio Joseph Matthos é exclusiva para assinantes com plano ativo.',
        code: 'PREMIUM_REQUIRED',
      });
    }

    // Rotação da rádio: publicadas COM áudio. Ids NUMERICOS do catálogo.
    const { rows } = await query(
      `SELECT id
         FROM tracks
        WHERE published = true AND audio_key IS NOT NULL
        LIMIT 5000`
    );
    const ids = shuffleIds(rows.map((r) => Number(r.id)));

    res.json({
      count: ids.length,
      ids,
      generatedAt: new Date().toISOString(),
      // A validade desta sequência é simbólica: cada faixa segue dependendo
      // da autorização de streaming no momento do toque.
      note: 'Cada faixa é autorizada individualmente por /api/stream/:id.',
    });
  } catch (err) {
    next(err);
  }
});

export default router;
