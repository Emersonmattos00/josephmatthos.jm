// server/routes/admin.js
// ----------------------------------------------------------------------------
// Rotas administrativas — exigem role 'admin' em TODAS (seção 21: admin
// gerencia catálogo e usuários). Autenticação + autorização explícitas.
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { query } from '../db/neon.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/authorize.js';
import { slugify } from '../services/slug.js';

const router = Router();

router.use(authenticate, requireAdmin);

// GET /api/admin/stats — visão geral
router.get('/stats', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT (SELECT COUNT(*) FROM albums) AS albums,
              (SELECT COUNT(*) FROM tracks) AS tracks,
              (SELECT COUNT(*) FROM tracks WHERE audio_key IS NULL) AS tracks_sem_audio,
              (SELECT COUNT(*) FROM profiles) AS usuarios,
              (SELECT COUNT(*) FROM subscriptions WHERE status = 'active' AND expires_at > NOW()) AS assinantes,
              (SELECT COUNT(*) FROM rentals WHERE status = 'active' AND expires_at > NOW()) AS alugueis_ativos`
    );
    res.json({ stats: rows[0] });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.id, p.email, p.display_name, p.role, p.created_at,
              (SELECT COUNT(*) FROM subscriptions s WHERE s.user_id = p.id AND s.status = 'active') AS assinaturas
         FROM profiles p
        ORDER BY p.created_at DESC
        LIMIT 200`
    );
    res.json({ users: rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/albums  { title, year?, coverKey?, description? }
router.post('/albums', async (req, res, next) => {
  try {
    const { title, year, coverKey, description } = req.body ?? {};
    if (!title) return res.status(400).json({ error: 'Título obrigatório.' });
    const { rows } = await query(
      `INSERT INTO albums (title, slug, description, cover_key, release_year, published)
       VALUES ($1, $2, $3, $4, $5, FALSE)
       RETURNING *`,
      [title, slugify(title), description ?? null, coverKey ?? null, year ?? null]
    );
    res.status(201).json({ album: rows[0] });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/albums/:id  { published?, featured?, title?, ... }
router.patch('/albums/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const fields = [];
    const params = [id];
    const map = {
      title: 'title',
      description: 'description',
      coverKey: 'cover_key',
      year: 'release_year',
      featured: 'featured',
      published: 'published',
    };
    for (const [bodyKey, column] of Object.entries(map)) {
      if (req.body?.[bodyKey] !== undefined) {
        params.push(req.body[bodyKey]);
        fields.push(`${column} = $${params.length}`);
      }
    }
    if (!fields.length) return res.status(400).json({ error: 'Nada para atualizar.' });
    if (req.body?.title) {
      params.push(slugify(req.body.title));
      fields.push(`slug = $${params.length}`);
    }
    const { rows } = await query(
      `UPDATE albums SET ${fields.join(', ')} WHERE id = $1 RETURNING *`,
      params
    );
    if (!rows[0]) return res.status(404).json({ error: 'Álbum não encontrado.' });
    res.json({ album: rows[0] });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/tracks  { albumId, title, order, durationSeconds?, audioKey? }
router.post('/tracks', async (req, res, next) => {
  try {
    const { albumId, title, order, durationSeconds, audioKey } = req.body ?? {};
    if (!Number.isInteger(Number(albumId)) || !title || !Number.isInteger(Number(order))) {
      return res.status(400).json({ error: 'albumId, title e order são obrigatórios.' });
    }
    const { rows } = await query(
      `INSERT INTO tracks (album_id, title, track_order, duration_seconds, audio_key, published)
       VALUES ($1, $2, $3, $4, $5, FALSE)
       RETURNING *`,
      [Number(albumId), title, Number(order), Number(durationSeconds) || 0, audioKey ?? null]
    );
    res.status(201).json({ track: rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Já existe faixa nesta ordem do álbum (UNIQUE album_id+track_order).' });
    }
    next(err);
  }
});

// PATCH /api/admin/tracks/:id  { published?, audioKey?, title?, ... }
router.patch('/tracks/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const fields = [];
    const params = [id];
    const map = {
      title: 'title',
      audioKey: 'audio_key',
      previewKey: 'preview_key',
      durationSeconds: 'duration_seconds',
      featured: 'featured',
      published: 'published',
    };
    for (const [bodyKey, column] of Object.entries(map)) {
      if (req.body?.[bodyKey] !== undefined) {
        params.push(req.body[bodyKey]);
        fields.push(`${column} = $${params.length}`);
      }
    }
    if (!fields.length) return res.status(400).json({ error: 'Nada para atualizar.' });
    const { rows } = await query(
      `UPDATE tracks SET ${fields.join(', ')} WHERE id = $1 RETURNING *`,
      params
    );
    if (!rows[0]) return res.status(404).json({ error: 'Faixa não encontrada.' });
    res.json({ track: rows[0] });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id/role  { role: 'listener' | 'admin' }
router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const role = String(req.body?.role ?? '');
    if (!['listener', 'admin'].includes(role)) {
      return res.status(400).json({ error: "Role deve ser 'listener' ou 'admin'." });
    }
    const { rows } = await query(
      'UPDATE profiles SET role = $2 WHERE id = $1 RETURNING id, email, role',
      [req.params.id, role]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Usuário não encontrado.' });
    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
