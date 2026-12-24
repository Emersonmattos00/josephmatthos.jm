// server/routes/tracks.js
// ----------------------------------------------------------------------------
// Faixas — PÚBLICO (metadados), com busca e filtros. O ÁUDIO nunca sai daqui:
// o endereço real só existe na rota de streaming (URL assinada, pós-autorização).
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { query, tx } from '../db/neon.js';
import { optionalAuthenticate } from '../middleware/authenticate.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { positiveInt } from '../services/validate.js';

const router = Router();

// GET /api/tracks?album=14&busca=aprendizado&limite=50&pagina=1
router.get('/', async (req, res, next) => {
  try {
    const { album, busca, limite = '50', pagina = '1' } = req.query;
    const limit = Math.min(200, Math.max(1, parseInt(limite, 10) || 50));
    const page = Math.min(10_000, Math.max(1, parseInt(pagina, 10) || 1));
    const offset = (page - 1) * limit;

    const where = ['t.published = TRUE'];
    const params = [];
    if (album !== undefined && album !== '') {
      const albumId = positiveInt(String(album));
      if (!albumId) return res.status(400).json({ error: 'album inválido.' });
      params.push(albumId);
      where.push(`t.album_id = $${params.length}`);
    }
    if (busca && String(busca).trim()) {
      // Escapa curingas do LIKE: buscar '%' não pode virar "tudo".
      const term = String(busca).trim().slice(0, 100).replace(/[\\%_]/g, '\\$&');
      params.push(`%${term}%`);
      where.push(`t.title ILIKE $${params.length} ESCAPE '\\'`);
    }
    params.push(limit, offset);

    const { rows } = await query(
      `SELECT t.id, t.title, t.track_order, t.duration_seconds, t.featured, t.plays,
              a.id AS album_id, a.title AS album
         FROM tracks t
         JOIN albums a ON a.id = t.album_id
        WHERE ${where.join(' AND ')}
        ORDER BY a.id, t.track_order
        LIMIT $${params.length - 1} OFFSET $${params.length}`,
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
    const id = positiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Id inválido.' });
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
router.post('/:id/plays', rateLimit('plays'), optionalAuthenticate, async (req, res, next) => {
  try {
    const id = positiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Id inválido.' });
    const completed = req.body?.completed === true;
    // Visitante sem conta: histórico sem usuário (user_id NULL — seção do schema).
    // Com sessão, o histórico é do usuário (optionalAuthenticate popula req.user).
    const userId = req.user?.id ?? null;
    const historyId = await tx(async (client) => {
      const { rows: track } = await client.query(
        'SELECT 1 FROM tracks WHERE id = $1 AND published = TRUE',
        [id]
      );
      if (!track[0]) return null;
      const { rows } = await client.query(
        `INSERT INTO playback_history (user_id, track_id, played_at, completed)
         VALUES ($1, $2, NOW(), $3) RETURNING id`,
        [userId, id, completed]
      );
      await client.query('UPDATE tracks SET plays = plays + 1 WHERE id = $1', [id]);
      return rows[0].id;
    });
    if (historyId === null) return res.status(404).json({ error: 'Faixa não encontrada.' });
    res.status(201).json({ ok: true, historyId });
  } catch (err) {
    next(err);
  }
});

export default router;
