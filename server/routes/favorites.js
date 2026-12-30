// server/routes/favorites.js
// ----------------------------------------------------------------------------
// Favoritos — exigem sessão (usuário cadastrado). Persistência real no Neon,
// substituindo o localStorage quando o front migrar para a API.
//
//   GET    /api/favorites                  → lista + capa da coleção
//   GET    /api/favorites/cover            → capa da coleção "Favoritos"
//   PUT    /api/favorites/cover/url { url }→ capa por URL externa
//   POST   /api/favorites/cover/upload     → capa por upload no R2
//   DELETE /api/favorites/cover            → remove a capa
//   POST   /api/favorites/:trackId         → favorita
//   DELETE /api/favorites/:trackId         → desfavorita
//
// As rotas /cover vêm ANTES de /:trackId para não colidir com o parâmetro.
// ----------------------------------------------------------------------------

import { Router } from 'express';
import multer from 'multer';
import { query } from '../db/neon.js';
import { authenticate } from '../middleware/authenticate.js';
import { positiveInt } from '../services/validate.js';
import {
  uploadFavoritesCover,
  deleteFavoritesCover,
  publicCoverUrl,
} from '../services/r2.js';
import { resolveCollectionCover } from '../services/covers.js';

const router = Router();

router.use(authenticate);

// Upload em memória (limite 5 MB, só imagens)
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

async function loadFavCover(userId) {
  const { rows } = await query(
    'SELECT user_id, cover_key, cover_url, cover_source FROM favorites_covers WHERE user_id = $1',
    [userId]
  );
  return rows[0] ?? null;
}

// ---------------------------------------------------------------------------
// Capa da coleção "Favoritos" (antes de /:trackId)
// ---------------------------------------------------------------------------

// GET /api/favorites/cover
router.get('/cover', async (req, res, next) => {
  try {
    const row = await loadFavCover(req.user.id);
    res.json({
      cover: resolveCollectionCover(row),
      cover_source: row?.cover_source ?? null,
    });
  } catch (err) { next(err); }
});

// PUT /api/favorites/cover/url  { url }
router.put('/cover/url', async (req, res, next) => {
  try {
    const url = String(req.body?.url ?? '').trim();
    let parsed;
    try { parsed = new URL(url); } catch { return res.status(400).json({ error: 'URL inválida.' }); }
    if (!/^https?:$/.test(parsed.protocol)) return res.status(400).json({ error: 'Use http ou https.' });

    const prev = await loadFavCover(req.user.id);
    if (prev?.cover_source === 'r2' && prev.cover_key) await deleteFavoritesCover(prev.cover_key);

    await query(
      `INSERT INTO favorites_covers (user_id, cover_url, cover_key, cover_source, updated_at)
       VALUES ($1, $2, NULL, 'url', now())
       ON CONFLICT (user_id) DO UPDATE
         SET cover_url = EXCLUDED.cover_url, cover_key = NULL,
             cover_source = 'url', updated_at = now()`,
      [req.user.id, url]
    );
    res.json({ ok: true, cover_url: url, cover_source: 'url' });
  } catch (err) { next(err); }
});

// POST /api/favorites/cover/upload  (multipart, campo "file")
router.post('/cover/upload', uploadCover.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Arquivo ausente (campo "file").' });
    const prev = await loadFavCover(req.user.id);

    const key = await uploadFavoritesCover({
      userId: req.user.id,
      buffer: req.file.buffer,
      contentType: req.file.mimetype,
    });
    if (prev?.cover_source === 'r2' && prev.cover_key && prev.cover_key !== key) {
      await deleteFavoritesCover(prev.cover_key);
    }
    await query(
      `INSERT INTO favorites_covers (user_id, cover_key, cover_url, cover_source, updated_at)
       VALUES ($1, $2, NULL, 'r2', now())
       ON CONFLICT (user_id) DO UPDATE
         SET cover_key = EXCLUDED.cover_key, cover_url = NULL,
             cover_source = 'r2', updated_at = now()`,
      [req.user.id, key]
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

// DELETE /api/favorites/cover
router.delete('/cover', async (req, res, next) => {
  try {
    const prev = await loadFavCover(req.user.id);
    if (prev?.cover_source === 'r2' && prev.cover_key) await deleteFavoritesCover(prev.cover_key);

    await query(
      `UPDATE favorites_covers
          SET cover_key = NULL, cover_url = NULL, cover_source = NULL, updated_at = now()
        WHERE user_id = $1`,
      [req.user.id]
    );
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// ---------------------------------------------------------------------------
// Favoritos (CRUD)
// ---------------------------------------------------------------------------

// GET /api/favorites — lista + capa da coleção
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT t.id, t.title, t.duration_seconds, a.title AS album, f.created_at
         FROM favorites f
         JOIN tracks t ON t.id = f.track_id
         JOIN albums a ON a.id = t.album_id
        WHERE f.user_id = $1
        ORDER BY f.created_at DESC
        LIMIT 1000`,
      [req.user.id]
    );
    const coverRow = await loadFavCover(req.user.id);
    res.json({
      favorites: rows.map((r) => r.id),
      tracks: rows,
      cover: resolveCollectionCover(coverRow),
      cover_source: coverRow?.cover_source ?? null,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/favorites/:trackId
router.post('/:trackId', async (req, res, next) => {
  try {
    const trackId = positiveInt(req.params.trackId);
    if (!trackId) return res.status(400).json({ error: 'Id inválido.' });
    // Só faixa publicada pode ser favoritada (antes: FK estourava 500 para
    // id inexistente e faixa oculta entrava na lista).
    const { rowCount } = await query(
      `INSERT INTO favorites (user_id, track_id)
       SELECT $1, id FROM tracks WHERE id = $2 AND published = TRUE
       ON CONFLICT (user_id, track_id) DO NOTHING`,
      [req.user.id, trackId]
    );
    if (!rowCount) {
      const exists = await query('SELECT 1 FROM favorites WHERE user_id = $1 AND track_id = $2', [
        req.user.id, trackId,
      ]);
      if (!exists.rows[0]) return res.status(404).json({ error: 'Faixa não encontrada.' });
    }
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/favorites/:trackId
router.delete('/:trackId', async (req, res, next) => {
  try {
    const trackId = positiveInt(req.params.trackId);
    if (!trackId) return res.status(400).json({ error: 'Id inválido.' });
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
