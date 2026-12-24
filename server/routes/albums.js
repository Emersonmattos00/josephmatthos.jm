// server/routes/albums.js
// ----------------------------------------------------------------------------
// Catálogo de álbuns — PÚBLICO (visitante navega; regra da seção 21).
// Áudio nunca é exposto aqui: só metadados + capa pública.
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { query } from '../db/neon.js';
import { publicCoverUrl } from '../services/r2.js';

const router = Router();

// GET /api/albums — publicados, na ordem do catálogo
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, title, slug, description, cover_key, release_year, featured, published
         FROM albums
        WHERE published = TRUE
        ORDER BY id
        LIMIT 500`
    );
    res.json({
      albums: rows.map((a) => ({
        id: a.id,
        title: a.title,
        slug: a.slug,
        description: a.description,
        year: a.release_year,
        featured: a.featured,
        coverUrl: publicCoverUrl(a.cover_key),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/albums/:idOrSlug — álbum + faixas publicadas, na ordem original
router.get('/:idOrSlug', async (req, res, next) => {
  try {
    const key = String(req.params.idOrSlug).slice(0, 200);
    const isNumeric = /^\d+$/.test(key);
    const { rows } = await query(
      `SELECT id, title, slug, description, cover_key, release_year, featured
         FROM albums
        WHERE ${isNumeric ? 'id = $1' : 'slug = $1'}
          AND published = TRUE`,
      [isNumeric ? Number(key) : key]
    );
    const album = rows[0];
    if (!album) return res.status(404).json({ error: 'Álbum não encontrado.' });

    const { rows: tracks } = await query(
      `SELECT id, title, track_order, duration_seconds, featured, plays
         FROM tracks
        WHERE album_id = $1 AND published = TRUE
        ORDER BY track_order
        LIMIT 1000`,
      [album.id]
    );
    res.json({
      album: {
        id: album.id,
        title: album.title,
        slug: album.slug,
        description: album.description,
        year: album.release_year,
        featured: album.featured,
        coverUrl: publicCoverUrl(album.cover_key),
      },
      tracks,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
