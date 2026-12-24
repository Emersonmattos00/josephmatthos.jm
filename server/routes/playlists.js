// server/routes/playlists.js
// ----------------------------------------------------------------------------
// Playlists do usuário — CRUD completo (v2.7.0):
//
//   GET    /api/playlists                  → lista com faixas ordenadas
//   POST   /api/playlists { name }         → cria
//   PATCH  /api/playlists/:id { name }     → renomeia
//   PUT    /api/playlists/:id/tracks { trackIds: [] } → define ordem completa
//   POST   /api/playlists/:id/tracks { trackId }      → adiciona ao fim
//   DELETE /api/playlists/:id/tracks/:trackId        → remove + resequencia
//   DELETE /api/playlists/:id              → exclui (faixas caem por CASCADE)
//
// Tudo com escopo de dono (user_id da sessão) — um usuário jamais lê ou
// altera playlist de outro (seção 21). Posições são únicas por playlist
// (UNIQUE (playlist_id, position)) e renumeradas em transação.
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { query, tx } from '../db/neon.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.use(authenticate);

function normalizeName(raw) {
  return String(raw ?? '').trim().slice(0, 100);
}

// GET /api/playlists — lista do usuário com as faixas em ordem
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.id, p.name, p.created_at, pt.track_id
         FROM playlists p
         LEFT JOIN playlist_tracks pt ON pt.playlist_id = p.id
        WHERE p.user_id = $1
        ORDER BY p.created_at DESC, pt.position ASC`,
      [req.user.id]
    );
    // Agrupa por playlist preservando a ordem das linhas (created_at DESC).
    const byId = new Map();
    for (const row of rows) {
      if (!byId.has(row.id)) {
        byId.set(row.id, {
          id: Number(row.id),
          name: row.name,
          created_at: row.created_at,
          tracks: [],
          total: 0,
        });
      }
      const pl = byId.get(row.id);
      if (row.track_id !== null && row.track_id !== undefined) {
        pl.tracks.push(Number(row.track_id));
        pl.total += 1;
      }
    }
    res.json({ playlists: [...byId.values()] });
  } catch (err) {
    next(err);
  }
});

// POST /api/playlists { name }
router.post('/', async (req, res, next) => {
  try {
    const name = normalizeName(req.body?.name);
    if (!name) return res.status(400).json({ error: 'Nome da playlist é obrigatório.' });
    const { rows } = await query(
      'INSERT INTO playlists (user_id, name) VALUES ($1, $2) RETURNING id, name, created_at',
      [req.user.id, name]
    );
    const pl = rows[0];
    res.status(201).json({
      playlist: { id: Number(pl.id), name: pl.name, created_at: pl.created_at, tracks: [], total: 0 },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/playlists/:id { name } — renomear
router.patch('/:id', async (req, res, next) => {
  try {
    const playlistId = Number(req.params.id);
    const name = normalizeName(req.body?.name);
    if (!Number.isInteger(playlistId)) {
      return res.status(400).json({ error: 'Id de playlist inválido.' });
    }
    if (!name) return res.status(400).json({ error: 'Nome da playlist é obrigatório.' });
    const { rows } = await query(
      `UPDATE playlists SET name = $2
        WHERE id = $1 AND user_id = $3
        RETURNING id, name, created_at`,
      [playlistId, name, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Playlist não encontrada.' });
    res.json({ playlist: { ...rows[0], id: Number(rows[0].id) } });
  } catch (err) {
    next(err);
  }
});

// PUT /api/playlists/:id/tracks { trackIds: [...] } — define a ordem completa
router.put('/:id/tracks', async (req, res, next) => {
  try {
    const playlistId = Number(req.params.id);
    const trackIds = Array.isArray(req.body?.trackIds) ? req.body.trackIds.map(Number) : null;
    if (!Number.isInteger(playlistId) || !trackIds) {
      return res.status(400).json({ error: 'Payload inválido: envie trackIds (array).' });
    }
    if (new Set(trackIds).size !== trackIds.length) {
      return res.status(400).json({ error: 'trackIds contém faixas repetidas.' });
    }
    const owned = await query('SELECT 1 FROM playlists WHERE id = $1 AND user_id = $2', [
      playlistId,
      req.user.id,
    ]);
    if (!owned.rows[0]) return res.status(404).json({ error: 'Playlist não encontrada.' });

    // Validação antecipada de existência (senão a FK estoura com erro cru).
    if (trackIds.length) {
      const found = await query('SELECT COUNT(*)::int AS n FROM tracks WHERE id = ANY($1::bigint[])', [
        trackIds,
      ]);
      if (found.rows[0].n !== trackIds.length) {
        return res.status(400).json({ error: 'Uma ou mais faixas não existem no catálogo.' });
      }
    }

    await tx(async (client) => {
      await client.query('DELETE FROM playlist_tracks WHERE playlist_id = $1', [playlistId]);
      for (let i = 0; i < trackIds.length; i += 1) {
        await client.query(
          'INSERT INTO playlist_tracks (playlist_id, track_id, position) VALUES ($1, $2, $3)',
          [playlistId, trackIds[i], i + 1]
        );
      }
    });
    res.json({ ok: true, total: trackIds.length });
  } catch (err) {
    next(err);
  }
});

// POST /api/playlists/:id/tracks { trackId } — adiciona ao fim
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

    const exists = await query('SELECT 1 FROM tracks WHERE id = $1', [trackId]);
    if (!exists.rows[0]) return res.status(400).json({ error: 'Faixa inexistente no catálogo.' });

    const nextPosition =
      (
        await query(
          'SELECT COALESCE(MAX(position), 0) + 1 AS p FROM playlist_tracks WHERE playlist_id = $1',
          [playlistId]
        )
      ).rows[0].p || 1;

    await tx(async (client) => {
      // Faixa já presente: move para o fim (posição nova) sem duplicar.
      await client.query(
        `INSERT INTO playlist_tracks (playlist_id, track_id, position)
         VALUES ($1, $2, $3)
         ON CONFLICT (playlist_id, track_id) DO UPDATE SET position = EXCLUDED.position`,
        [playlistId, trackId, nextPosition]
      );
      // Renumerar em ordem estável: se a faixa já existia em posição anterior,
      // o UPDATE acima pode gerar conflito transitório de UNIQUE(position) —
      // renumerar resolve e deixa 1..n sem buracos.
      await client.query(
        `WITH ordenadas AS (
           SELECT track_id, ROW_NUMBER() OVER (ORDER BY position) AS rn
             FROM playlist_tracks
            WHERE playlist_id = $1
         )
         UPDATE playlist_tracks pt
            SET position = o.rn
           FROM ordenadas o
          WHERE pt.playlist_id = $1 AND pt.track_id = o.track_id`,
        [playlistId]
      );
    });
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/playlists/:id/tracks/:trackId — remove e resequencia 1..n
router.delete('/:id/tracks/:trackId', async (req, res, next) => {
  try {
    const playlistId = Number(req.params.id);
    const trackId = Number(req.params.trackId);
    const owned = await query('SELECT 1 FROM playlists WHERE id = $1 AND user_id = $2', [
      playlistId,
      req.user.id,
    ]);
    if (!owned.rows[0]) return res.status(404).json({ error: 'Playlist não encontrada.' });
    await tx(async (client) => {
      await client.query(
        'DELETE FROM playlist_tracks WHERE playlist_id = $1 AND track_id = $2',
        [playlistId, trackId]
      );
      await client.query(
        `WITH ordenadas AS (
           SELECT track_id, ROW_NUMBER() OVER (ORDER BY position) AS rn
             FROM playlist_tracks
            WHERE playlist_id = $1
         )
         UPDATE playlist_tracks pt
            SET position = o.rn
           FROM ordenadas o
          WHERE pt.playlist_id = $1 AND pt.track_id = o.track_id`,
        [playlistId]
      );
    });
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
