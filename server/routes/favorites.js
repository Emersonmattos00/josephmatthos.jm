// server/routes/favorites.js
// ----------------------------------------------------------------------------
// Favoritos — exigem sessão (usuário cadastrado). Persistência real no Neon,
// substituindo o localStorage quando o front migrar para a API.
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { query } from '../db/neon.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.use(authenticate);

// GET /api/favorites
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT t.id, t.title, t.duration_seconds, a.title AS album, f.created_at
         FROM favorites f
         JOIN tracks t ON t.id = f.track_id
         JOIN albums a ON a.id = t.album_id
        WHERE f.user_id = $1
        ORDER BY f.created_at DESC`,
      [req.user.id]
    );
    res.json({ favorites: rows.map((r) => r.id), tracks: rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/favorites/:trackId
router.post('/:trackId', async (req, res, next) => {
  try {
    const trackId = Number(req.params.trackId);
    if (!Number.isInteger(trackId)) return res.status(400).json({ error: 'Id inválido.' });
    await query(
      `INSERT INTO favorites (user_id, track_id) VALUES ($1, $2)
       ON CONFLICT (user_id, track_id) DO NOTHING`,
      [req.user.id, trackId]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/favorites/:trackId
router.delete('/:trackId', async (req, res, next) => {
  try {
    const trackId = Number(req.params.trackId);
    if (!Number.isInteger(trackId)) return res.status(400).json({ error: 'Id inválido.' });
    await query('DELETE FROM favorites WHERE user_id = $1 AND track_id = $2', [
      req.user.id,
      trackId,
    ]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
