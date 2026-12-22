// server/routes/playlists.js
// ----------------------------------------------------------------------------
// Playlists do usuário (CRUD básico + posições únicas por playlist).
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { query, tx } from '../db/neon.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.use(authenticate);

// GET /api/playlists
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.id, p.name, p.created_at, COUNT(pt.track_id)::int AS total
         FROM playlists p
         LEFT JOIN playlist_tracks pt ON pt.playlist_id = p.id
        WHERE p.user_id = $1
        GROUP BY p.id, p.name, p.created_at
        ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    res.json({ playlists: rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/playlists  { name }
router.post('/', async (req, res, next) => {
  try {
    const name = String(req.body?.name ?? '').trim().slice(0, 100);
    if (!name) return res.status(400).json({ error: 'Nome da playlist é obrigatório.' });
    const { rows } = await query(
      'INSERT INTO playlists (user_id, name) VALUES ($1, $2) RETURNING id, name, created_at',
      [req.user.id, name]
    );
    res.status(201).json({ playlist: rows[0] });
  } catch (err) {
    next(err);
  }
});

// POST /api/playlists/:id/tracks  { trackId, position? }
router.post('/:id/tracks', async (req, res, next) => {
  try {
    const playlistId = Number(req.params.id);
    const trackId = Number(req.body?.trackId);
    if (!Number.isInteger(playlistId) || !Number.isInteger(trackId)) {
      return res.status(400).json({ error: 'Ids inválidos.' });
    }
    const owned = await query('SELECT 1 FROM playlists WHERE id = $1 AND user_id = $2', [
      playlistId,
      req.user.id,
    ]);
    if (!owned.rows[0]) return res.status(404).json({ error: 'Playlist não encontrada.' });

    const nextPosition =
      req.body?.position ??
      (
        await query(
          'SELECT COALESCE(MAX(position), 0) + 1 AS p FROM playlist_tracks WHERE playlist_id = $1',
          [playlistId]
        )
      ).rows[0].p;

    await tx(async (client) => {
      await client.query(
        `INSERT INTO playlist_tracks (playlist_id, track_id, position)
         VALUES ($1, $2, $3)
         ON CONFLICT (playlist_id, track_id) DO UPDATE SET position = $3`,
        [playlistId, trackId, nextPosition]
      );
    });
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/playlists/:id/tracks/:trackId
router.delete('/:id/tracks/:trackId', async (req, res, next) => {
  try {
    const playlistId = Number(req.params.id);
    const trackId = Number(req.params.trackId);
    const owned = await query('SELECT 1 FROM playlists WHERE id = $1 AND user_id = $2', [
      playlistId,
      req.user.id,
    ]);
    if (!owned.rows[0]) return res.status(404).json({ error: 'Playlist não encontrada.' });
    await query('DELETE FROM playlist_tracks WHERE playlist_id = $1 AND track_id = $2', [
      playlistId,
      trackId,
    ]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/playlists/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const playlistId = Number(req.params.id);
    const { rowCount } = await query('DELETE FROM playlists WHERE id = $1 AND user_id = $2', [
      playlistId,
      req.user.id,
    ]);
    if (!rowCount) return res.status(404).json({ error: 'Playlist não encontrada.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
