// server/routes/tracks.js
// ----------------------------------------------------------------------------
// Faixas — PÚBLICO (metadados), com busca e filtros. O ÁUDIO nunca sai daqui:
// o endereço real só existe na rota de streaming (URL assinada, pós-autorização).
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { query } from '../db/neon.js';

const router = Router();

// GET /api/tracks?album=14&busca=aprendizado&limite=50&pagina=1
router.get('/', async (req, res, next) => {
  try {
    const { album, busca, limite = '50', pagina = '1' } = req.query;
    const limit = Math.min(200, Math.max(1, parseInt(limite, 10) || 50));
    const offset = (Math.max(1, parseInt(pagina, 10) || 1) - 1) * limit;

    const where = ['t.published = TRUE'];
    const params = [];
    if (album && /^\d+$/.test(String(album))) {
      params.push(Number(album));
      where.push(`t.album_id = $${params.length}`);
    }
    if (busca && String(busca).trim()) {
      params.push(`%${String(busca).trim()}%`);
      where.push(`t.title ILIKE $${params.length}`);
    }

    const { rows } = await query(
      `SELECT t.id, t.title, t.track_order, t.duration_seconds, t.featured, t.plays,
              a.id AS album_id, a.title AS album
         FROM tracks t
         JOIN albums a ON a.id = t.album_id
        WHERE ${where.join(' AND ')}
        ORDER BY a.id, t.track_order
        LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ tracks: rows, limit, offset });
  } catch (err) {
    next(err);
  }
});

// GET /api/tracks/:id
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id inválido.' });
    const { rows } = await query(
      `SELECT t.id, t.title, t.track_order, t.duration_seconds, t.featured, t.plays,
              a.id AS album_id, a.title AS album
         FROM tracks t
         JOIN albums a ON a.id = t.album_id
        WHERE t.id = $1 AND t.published = TRUE`,
      [id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Faixa não encontrada.' });
    res.json({ track: rows[0] });
  } catch (err) {
    next(err);
  }
});

// POST /api/tracks/:id/plays — registra reprodução (front envia após 10 s)
router.post('/:id/plays', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id inválido.' });
    const completed = req.body?.completed === true;
    // Visitante sem conta: histórico sem usuário (user_id NULL — seção do schema)
    const userId = req.user?.id ?? null;
    const { rows } = await query(
      `INSERT INTO playback_history (user_id, track_id, played_at, completed)
       VALUES ($1, $2, NOW(), $3) RETURNING id`,
      [userId, id, completed]
    );
    res.status(201).json({ ok: true, historyId: rows[0].id });
  } catch (err) {
    next(err);
  }
});

export default router;
