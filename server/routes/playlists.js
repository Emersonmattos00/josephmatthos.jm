// server/routes/playlists.js
// ----------------------------------------------------------------------------
// Playlists do usuário — CRUD completo (v2.7.0) + capa (URL, upload, remoção):
//
//   GET    /api/playlists                  → lista com faixas ordenadas e capa
//   POST   /api/playlists { name }         → cria
//   PATCH  /api/playlists/:id { name }     → renomeia
//   PUT    /api/playlists/:id/tracks { trackIds: [] } → define ordem completa
//   POST   /api/playlists/:id/tracks { trackId }      → adiciona ao fim
//   DELETE /api/playlists/:id/tracks/:trackId        → remove + resequencia
//   PUT    /api/playlists/:id/cover/url { url }      → capa por URL externa
//   POST   /api/playlists/:id/cover/upload (file)    → capa por upload no R2
//   DELETE /api/playlists/:id/cover                  → remove a capa
//   DELETE /api/playlists/:id              → exclui (faixas caem por CASCADE)
//
// Tudo com escopo de dono (user_id da sessão) — um usuário jamais lê ou
// altera playlist de outro (seção 21). Posições são únicas por playlist
// (UNIQUE (playlist_id, position)) e renumeradas em transação.
// ----------------------------------------------------------------------------

import { Router } from 'express';
import multer from 'multer';
import { query, tx } from '../db/neon.js';
import { authenticate } from '../middleware/authenticate.js';
import { positiveInt } from '../services/validate.js';
import {
  uploadPlaylistCover,
  deletePlaylistCover,
  publicCoverUrl,
} from '../services/r2.js';

const MAX_PLAYLISTS_PER_USER = 200;
const MAX_TRACKS_PER_PLAYLIST = 1000;

// Renumera posições para 1..n em dois passos (offset alto primeiro): um único
// UPDATE pode violar UNIQUE (playlist_id, position) no meio do caminho ao
// trocar posições entre linhas.
async function resequence(client, playlistId) {
  await client.query(
    `WITH ordenadas AS (
       SELECT track_id, ROW_NUMBER() OVER (ORDER BY position) AS rn
         FROM playlist_tracks WHERE playlist_id = $1
     )
     UPDATE playlist_tracks pt SET position = o.rn + 1000000
       FROM ordenadas o
      WHERE pt.playlist_id = $1 AND pt.track_id = o.track_id`,
    [playlistId]
  );
  await client.query(
    'UPDATE playlist_tracks SET position = position - 1000000 WHERE playlist_id = $1 AND position > 1000000',
    [playlistId]
  );
}

const router = Router();

router.use(authenticate);

function normalizeName(raw) {
  // Só string de verdade: objeto/array viraria "[object Object]".
  return typeof raw === 'string' ? raw.trim().slice(0, 100) : '';
}

// ---------------------------------------------------------------------------
// Capa da playlist — URL externa, upload no R2 ou remoção.
// Só o dono edita (escopo user_id, igual ao resto do arquivo).
// ---------------------------------------------------------------------------
const uploadCover = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.mimetype)) {
      return cb(new Error('Formato inválido. Use JPEG, PNG ou WebP.'));
    }
    cb(null, true);
  },
});

async function loadOwnedPlaylist(playlistId, userId) {
  const { rows } = await query(
    'SELECT id, cover_key, cover_url, cover_source FROM playlists WHERE id = $1 AND user_id = $2',
    [playlistId, userId]
  );
  return rows[0] ?? null;
}

// GET /api/playlists — lista do usuário com as faixas em ordem e capa resolvida
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.id, p.name, p.created_at,
              p.cover_key, p.cover_url, p.cover_source,
              pt.track_id
         FROM playlists p
         LEFT JOIN playlist_tracks pt ON pt.playlist_id = p.id
        WHERE p.user_id = $1
        ORDER BY p.created_at DESC, pt.position ASC
        LIMIT 200000`,
      [req.user.id]
    );
    // Agrupa por playlist preservando a ordem das linhas (created_at DESC).
    const byId = new Map();
    for (const row of rows) {
      if (!byId.has(row.id)) {
        const cover =
          row.cover_source === 'url'
            ? row.cover_url
            : row.cover_source === 'r2'
              ? publicCoverUrl(row.cover_key)
              : null;
        byId.set(row.id, {
          id: Number(row.id),
          name: row.name,
          created_at: row.created_at,
          cover,
          cover_source: row.cover_source ?? null,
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
    const pl = await tx(async (client) => {
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        `jm-playlists:${req.user.id}`,
      ]);
      const { rows: count } = await client.query(
        'SELECT COUNT(*)::int AS n FROM playlists WHERE user_id = $1',
        [req.user.id]
      );
      if (count[0].n >= MAX_PLAYLISTS_PER_USER) return null;
      const { rows } = await client.query(
        'INSERT INTO playlists (user_id, name) VALUES ($1, $2) RETURNING id, name, created_at',
        [req.user.id, name]
      );
      return rows[0];
    });
    if (!pl) {
      return res.status(400).json({ error: `Limite de ${MAX_PLAYLISTS_PER_USER} playlists atingido.` });
    }
    res.status(201).json({
      playlist: {
        id: Number(pl.id),
        name: pl.name,
        created_at: pl.created_at,
        cover: null,
        cover_source: null,
        tracks: [],
        total: 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/playlists/:id { name } — renomear
router.patch('/:id', async (req, res, next) => {
  try {
    const playlistId = positiveInt(req.params.id);
    const name = normalizeName(req.body?.name);
    if (!playlistId) {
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
    const playlistId = positiveInt(req.params.id);
    const rawIds = Array.isArray(req.body?.trackIds) ? req.body.trackIds : null;
    const trackIds = rawIds ? rawIds.map((v) => positiveInt(v)) : null;
    if (!playlistId || !trackIds || trackIds.some((v) => !v)) {
      return res.status(400).json({ error: 'Payload inválido: envie trackIds (array de ids).' });
    }
    if (trackIds.length > MAX_TRACKS_PER_PLAYLIST) {
      return res.status(400).json({ error: `Playlist comporta no máximo ${MAX_TRACKS_PER_PLAYLIST} faixas.` });
    }
    if (new Set(trackIds).size !== trackIds.length) {
      return res.status(400).json({ error: 'trackIds contém faixas repetidas.' });
    }
    const result = await tx(async (client) => {
      // Dono conferido e linha travada DENTRO da transação (antes era fora:
      // exclusão/transferência concorrente furava a checagem).
      const owned = await client.query(
        'SELECT 1 FROM playlists WHERE id = $1 AND user_id = $2 FOR UPDATE',
        [playlistId, req.user.id]
      );
      if (!owned.rows[0]) return 'not-found';
      if (trackIds.length) {
        const found = await client.query(
          'SELECT COUNT(*)::int AS n FROM tracks WHERE id = ANY($1::bigint[])',
          [trackIds]
        );
        if (found.rows[0].n !== trackIds.length) return 'bad-track';
      }
      await client.query('DELETE FROM playlist_tracks WHERE playlist_id = $1', [playlistId]);
      for (let i = 0; i < trackIds.length; i += 1) {
        await client.query(
          'INSERT INTO playlist_tracks (playlist_id, track_id, position) VALUES ($1, $2, $3)',
          [playlistId, trackIds[i], i + 1]
        );
      }
      return 'ok';
    });
    if (result === 'not-found') return res.status(404).json({ error: 'Playlist não encontrada.' });
    if (result === 'bad-track') {
      return res.status(400).json({ error: 'Uma ou mais faixas não existem no catálogo.' });
    }
    res.json({ ok: true, total: trackIds.length });
  } catch (err) {
    next(err);
  }
});

// POST /api/playlists/:id/tracks { trackId } — adiciona ao fim
router.post('/:id/tracks', async (req, res, next) => {
  try {
    const playlistId = positiveInt(req.params.id);
    const trackId = positiveInt(req.body?.trackId);
    if (!playlistId || !trackId) {
      return res.status(400).json({ error: 'Ids inválidos.' });
    }
    const result = await tx(async (client) => {
      // Lock da playlist serializa adições concorrentes: antes, MAX(position)
      // era lido FORA da transação e duas adições simultâneas colidiam em
      // UNIQUE (playlist_id, position) com erro 500.
      const owned = await client.query(
        'SELECT 1 FROM playlists WHERE id = $1 AND user_id = $2 FOR UPDATE',
        [playlistId, req.user.id]
      );
      if (!owned.rows[0]) return 'not-found';
      const exists = await client.query('SELECT 1 FROM tracks WHERE id = $1', [trackId]);
      if (!exists.rows[0]) return 'bad-track';
      const { rows: count } = await client.query(
        'SELECT COUNT(*)::int AS n, COALESCE(MAX(position), 0) + 1 AS next FROM playlist_tracks WHERE playlist_id = $1',
        [playlistId]
      );
      const already = await client.query(
        'SELECT 1 FROM playlist_tracks WHERE playlist_id = $1 AND track_id = $2',
        [playlistId, trackId]
      );
      if (!already.rows[0] && count[0].n >= MAX_TRACKS_PER_PLAYLIST) return 'full';
      const nextPosition = Number(count[0].next) || 1;
      // Faixa já presente: move para o fim (posição nova) sem duplicar.
      await client.query(
        `INSERT INTO playlist_tracks (playlist_id, track_id, position)
         VALUES ($1, $2, $3)
         ON CONFLICT (playlist_id, track_id) DO UPDATE SET position = EXCLUDED.position`,
        [playlistId, trackId, nextPosition]
      );
      await resequence(client, playlistId);
      return 'ok';
    });
    if (result === 'not-found') return res.status(404).json({ error: 'Playlist não encontrada.' });
    if (result === 'bad-track') return res.status(400).json({ error: 'Faixa inexistente no catálogo.' });
    if (result === 'full') {
      return res.status(400).json({ error: `Playlist comporta no máximo ${MAX_TRACKS_PER_PLAYLIST} faixas.` });
    }
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/playlists/:id/tracks/:trackId — remove e resequencia 1..n
router.delete('/:id/tracks/:trackId', async (req, res, next) => {
  try {
    const playlistId = positiveInt(req.params.id);
    const trackId = positiveInt(req.params.trackId);
    if (!playlistId || !trackId) return res.status(400).json({ error: 'Ids inválidos.' });
    const result = await tx(async (client) => {
      const owned = await client.query(
        'SELECT 1 FROM playlists WHERE id = $1 AND user_id = $2 FOR UPDATE',
        [playlistId, req.user.id]
      );
      if (!owned.rows[0]) return 'not-found';
      await client.query(
        'DELETE FROM playlist_tracks WHERE playlist_id = $1 AND track_id = $2',
        [playlistId, trackId]
      );
      await resequence(client, playlistId);
      return 'ok';
    });
    if (result === 'not-found') return res.status(404).json({ error: 'Playlist não encontrada.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Capa — PUT (URL), POST (upload) e DELETE (remoção)
// ---------------------------------------------------------------------------

// PUT /api/playlists/:id/cover/url  { url }
router.put('/:id/cover/url', async (req, res, next) => {
  try {
    const playlistId = positiveInt(req.params.id);
    const url = String(req.body?.url ?? '').trim();
    if (!playlistId) return res.status(400).json({ error: 'Id de playlist inválido.' });
    let parsed;
    try { parsed = new URL(url); } catch { return res.status(400).json({ error: 'URL inválida.' }); }
    if (!/^https?:$/.test(parsed.protocol)) return res.status(400).json({ error: 'Use http ou https.' });

    const pl = await loadOwnedPlaylist(playlistId, req.user.id);
    if (!pl) return res.status(404).json({ error: 'Playlist não encontrada.' });
    if (pl.cover_source === 'r2' && pl.cover_key) await deletePlaylistCover(pl.cover_key);

    await query(
      `UPDATE playlists SET cover_url = $1, cover_key = NULL, cover_source = 'url'
        WHERE id = $2 AND user_id = $3`,
      [url, playlistId, req.user.id]
    );
    res.json({ ok: true, cover_url: url, cover_source: 'url' });
  } catch (err) { next(err); }
});

// POST /api/playlists/:id/cover/upload  (multipart, campo "file")
router.post('/:id/cover/upload', uploadCover.single('file'), async (req, res, next) => {
  try {
    const playlistId = positiveInt(req.params.id);
    if (!playlistId) return res.status(400).json({ error: 'Id de playlist inválido.' });
    if (!req.file) return res.status(400).json({ error: 'Arquivo ausente (campo "file").' });

    const pl = await loadOwnedPlaylist(playlistId, req.user.id);
    if (!pl) return res.status(404).json({ error: 'Playlist não encontrada.' });

    const key = await uploadPlaylistCover({
      playlistId,
      buffer: req.file.buffer,
      contentType: req.file.mimetype,
    });
    if (pl.cover_source === 'r2' && pl.cover_key && pl.cover_key !== key) {
      await deletePlaylistCover(pl.cover_key);
    }
    await query(
      `UPDATE playlists SET cover_key = $1, cover_url = NULL, cover_source = 'r2'
        WHERE id = $2 AND user_id = $3`,
      [key, playlistId, req.user.id]
    );
    res.status(201).json({
      ok: true,
      cover_key: key,
      cover_source: 'r2',
      cover_url: publicCoverUrl(key),
    });
  } catch (err) {
    if (err?.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Imagem muito grande (máx. 5 MB).' });
    }
    next(err);
  }
});

// DELETE /api/playlists/:id/cover
router.delete('/:id/cover', async (req, res, next) => {
  try {
    const playlistId = positiveInt(req.params.id);
    if (!playlistId) return res.status(400).json({ error: 'Id de playlist inválido.' });

    const pl = await loadOwnedPlaylist(playlistId, req.user.id);
    if (!pl) return res.status(404).json({ error: 'Playlist não encontrada.' });
    if (pl.cover_source === 'r2' && pl.cover_key) await deletePlaylistCover(pl.cover_key);

    await query(
      `UPDATE playlists SET cover_key = NULL, cover_url = NULL, cover_source = NULL
        WHERE id = $1 AND user_id = $2`,
      [playlistId, req.user.id]
    );
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// DELETE /api/playlists/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const playlistId = positiveInt(req.params.id);
    if (!playlistId) return res.status(400).json({ error: 'Id de playlist inválido.' });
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
