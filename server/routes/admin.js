// server/routes/admin.js
// ----------------------------------------------------------------------------
// Rotas administrativas — exigem role 'admin' em TODAS (seção 21: admin
// gerencia catálogo e usuários). Autenticação + autorização explícitas.
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { query, tx } from '../db/neon.js';
import { positiveInt, boundedString, isSafeObjectKey } from '../services/validate.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/authorize.js';
import { slugify } from '../services/slug.js';

const router = Router();

router.use(authenticate, requireAdmin);

// --- Validação de campos (admin também erra / conta admin comprometida) ---
const bad = (res, msg) => res.status(400).json({ error: msg });
const isBool = (v) => typeof v === 'boolean';
const validYear = (v) => v === null || (Number.isInteger(v) && v >= 1900 && v <= 2100);
// Capa é pública: nunca pode apontar para as áreas privadas do bucket.
const validCoverKey = (v) =>
  v === null || (isSafeObjectKey(v) && !v.startsWith('premium/') && !v.startsWith('previas/'));
// audio_key/preview_key são relativos ao prefixo (premium/ resp. previas/):
// rejeita prefixo repetido e qualquer traversal.
const validMediaKey = (v, prefix) =>
  v === null || (isSafeObjectKey(v) && !v.startsWith(prefix));

// POST /api/admin/sync-audio-keys { tracks: [{ id, audioKey }] }
// Preenche audio_key ausente a partir do catálogo embutido (ids preservados
// no seed). Só completa o que falta — nunca sobrescreve chave existente.
router.post('/sync-audio-keys', async (req, res, next) => {
  try {
    const rows = (Array.isArray(req.body?.tracks) ? req.body.tracks.slice(0, 2000) : [])
      .map((t) => ({
        id: positiveInt(String(t?.id ?? '')),
        key: typeof t?.audioKey === 'string' ? t.audioKey.trim().replace(/^premium\//, '') : '',
        title: String(t?.title || '').slice(0, 200),
        album: String(t?.album || '').slice(0, 200),
        order: Number(t?.order) || 0,
        duration: Number(t?.durationSeconds) || 0,
      }))
      .filter((t) => t.id && t.key && t.key.length <= 500 && !t.key.includes('..') && !t.key.startsWith('/') && t.title && t.album);
    if (!rows.length) return res.json({ ok: true, updated: 0 });
    // Álbum novo no catálogo (ex.: coletânea) ainda não existe no banco:
    // cria antes, senão o JOIN descarta as faixas dele.
    const albumTitles = [...new Set(rows.map((t) => t.album))];
    // Remove duplicados vazios criados por sync anterior e só cria o que falta.
    await query(
      `DELETE FROM albums a USING albums b
        WHERE lower(a.title) = lower(b.title) AND a.id > b.id
          AND NOT EXISTS (SELECT 1 FROM tracks t WHERE t.album_id = a.id)`
    );
    await query(
      `INSERT INTO albums (title, slug, published)
       SELECT t, trim(both '-' from lower(regexp_replace(t, '[^a-zA-Z0-9]+', '-', 'g'))), TRUE
         FROM unnest($1::text[]) AS t
        WHERE NOT EXISTS (SELECT 1 FROM albums a WHERE lower(a.title) = lower(t))`,
      [albumTitles]
    );
    // Uma consulta só (antes eram 443 em sequência e a rádio demorava):
    // insere o que falta e publica/preenche o áudio do que já existe.
    const values = rows.map((_, i) => {
      const b = i * 6;
      return `($${b + 1}::bigint, $${b + 2}, $${b + 3}, $${b + 4}::int, $${b + 5}::int, $${b + 6})`;
    }).join(',');
    const params = rows.flatMap((t) => [t.id, t.album, t.title, t.order, t.duration, t.key]);
    const { rowCount } = await query(
      `INSERT INTO tracks (id, album_id, title, track_order, duration_seconds, audio_key, published)
       SELECT v.id, a.id, v.title, v.ord, v.dur, v.key, TRUE
         FROM (VALUES ${values}) AS v(id, album, title, ord, dur, key)
         JOIN albums a ON lower(a.title) = lower(v.album)
       ON CONFLICT (album_id, track_order) DO UPDATE
         SET published = TRUE,
             audio_key = COALESCE(tracks.audio_key, EXCLUDED.audio_key)
       WHERE tracks.published = FALSE OR tracks.audio_key IS NULL`,
      params
    );
    await query(`SELECT setval(pg_get_serial_sequence('tracks', 'id'), (SELECT MAX(id) FROM tracks))`);
    res.json({ ok: true, updated: rowCount });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/stats — visão geral
router.get('/stats', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT (SELECT COUNT(*)::int FROM albums) AS albums,
              (SELECT COUNT(*)::int FROM tracks) AS tracks,
              (SELECT COUNT(*)::int FROM tracks WHERE audio_key IS NULL) AS tracks_sem_audio,
              (SELECT COUNT(*)::int FROM profiles) AS usuarios,
              (SELECT COUNT(*)::int FROM subscriptions WHERE status = 'active' AND expires_at > NOW()) AS assinantes,
              (SELECT COUNT(*)::int FROM rentals WHERE status = 'active' AND expires_at > NOW()) AS alugueis_ativos`
    );
    res.json({ stats: rows[0] });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 200));
    const offset = Math.min(100_000, Math.max(0, parseInt(req.query.offset, 10) || 0));
    const { rows } = await query(
      `SELECT p.id, p.email, p.display_name, p.role, p.created_at,
              (SELECT s.plan FROM subscriptions s
                WHERE s.user_id = p.id AND s.status = 'active' AND s.expires_at > NOW()
                ORDER BY s.expires_at DESC LIMIT 1) AS plano,
              (SELECT s.expires_at FROM subscriptions s
                WHERE s.user_id = p.id AND s.status = 'active' AND s.expires_at > NOW()
                ORDER BY s.expires_at DESC LIMIT 1) AS plano_expira
         FROM profiles p
        ORDER BY p.created_at DESC
        LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    res.json({ users: rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/albums  { title, year?, coverKey?, description? }
router.post('/albums', async (req, res, next) => {
  try {
    const { year, coverKey, description } = req.body ?? {};
    const title = boundedString(req.body?.title, 200);
    if (!title) return bad(res, 'Título obrigatório (texto até 200 caracteres).');
    if (!slugify(title)) return bad(res, 'Título não gera slug válido.');
    if (year !== undefined && !validYear(year)) return bad(res, 'Ano inválido.');
    if (coverKey !== undefined && !validCoverKey(coverKey)) return bad(res, 'coverKey inválida.');
    if (description !== undefined && description !== null && boundedString(description, 5000) === null) {
      return bad(res, 'Descrição inválida.');
    }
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
    const id = positiveInt(req.params.id);
    if (!id) return bad(res, 'Id inválido.');
    const b = req.body ?? {};
    if (b.title !== undefined && !boundedString(b.title, 200)) return bad(res, 'Título inválido.');
    if (b.title !== undefined && !slugify(b.title)) return bad(res, 'Título não gera slug válido.');
    if (b.description !== undefined && b.description !== null && boundedString(b.description, 5000) === null) return bad(res, 'Descrição inválida.');
    if (b.coverKey !== undefined && !validCoverKey(b.coverKey)) return bad(res, 'coverKey inválida.');
    if (b.year !== undefined && !validYear(b.year)) return bad(res, 'Ano inválido.');
    if (b.featured !== undefined && !isBool(b.featured)) return bad(res, 'featured deve ser booleano.');
    if (b.published !== undefined && !isBool(b.published)) return bad(res, 'published deve ser booleano.');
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
      params.push(slugify(boundedString(req.body.title, 200)));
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
    const { durationSeconds, audioKey } = req.body ?? {};
    const albumId = positiveInt(req.body?.albumId);
    const title = boundedString(req.body?.title, 300);
    const order = req.body?.order;
    if (!albumId || !title || !Number.isInteger(order) || order < 0 || order > 10000) {
      return bad(res, 'albumId, title e order (inteiro ≥ 0) são obrigatórios.');
    }
    if (durationSeconds !== undefined &&
        (!Number.isInteger(durationSeconds) || durationSeconds < 0 || durationSeconds > 86400)) {
      return bad(res, 'durationSeconds inválido.');
    }
    if (audioKey !== undefined && !validMediaKey(audioKey, 'premium/')) {
      return bad(res, 'audioKey inválida (relativa ao prefixo premium/).');
    }
    const album = await query('SELECT 1 FROM albums WHERE id = $1', [albumId]);
    if (!album.rows[0]) return res.status(404).json({ error: 'Álbum não encontrado.' });
    const { rows } = await query(
      `INSERT INTO tracks (album_id, title, track_order, duration_seconds, audio_key, published)
       VALUES ($1, $2, $3, $4, $5, FALSE)
       RETURNING *`,
      [albumId, title, order, durationSeconds ?? 0, audioKey ?? null]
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
    const id = positiveInt(req.params.id);
    if (!id) return bad(res, 'Id inválido.');
    const b = req.body ?? {};
    if (b.title !== undefined && !boundedString(b.title, 300)) return bad(res, 'Título inválido.');
    if (b.audioKey !== undefined && !validMediaKey(b.audioKey, 'premium/')) return bad(res, 'audioKey inválida (relativa ao prefixo premium/).');
    if (b.previewKey !== undefined && !validMediaKey(b.previewKey, 'previas/')) return bad(res, 'previewKey inválida (relativa ao prefixo previas/).');
    if (b.durationSeconds !== undefined &&
        (!Number.isInteger(b.durationSeconds) || b.durationSeconds < 0 || b.durationSeconds > 86400)) {
      return bad(res, 'durationSeconds inválido.');
    }
    if (b.featured !== undefined && !isBool(b.featured)) return bad(res, 'featured deve ser booleano.');
    if (b.published !== undefined && !isBool(b.published)) return bad(res, 'published deve ser booleano.');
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
    if (role === 'listener' && req.params.id === req.user.id) {
      return bad(res, 'Você não pode remover o próprio acesso de administrador.');
    }
    const updated = await tx(async (client) => {
      // Trava as linhas de admin: duas demissões simultâneas não podem
      // deixar o sistema sem nenhum administrador.
      const { rows: admins } = await client.query(
        "SELECT id FROM profiles WHERE role = 'admin' FOR UPDATE"
      );
      const targetIsAdmin = admins.some((a) => a.id === req.params.id);
      if (role === 'listener' && targetIsAdmin && admins.length <= 1) {
        return 'last-admin';
      }
      const { rows } = await client.query(
        'UPDATE profiles SET role = $2 WHERE id = $1 RETURNING id, email, role',
        [req.params.id, role]
      );
      return rows[0] ?? null;
    });
    if (updated === 'last-admin') {
      return bad(res, 'Não é possível demover o último administrador.');
    }
    if (!updated) return res.status(404).json({ error: 'Usuário não encontrado.' });
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id/plan  { plan: 'free'|'monthly'|'annual' }
// Controle do dono: concede/remove Premium manualmente.
router.patch('/users/:id/plan', async (req, res, next) => {
  try {
    const plan = String(req.body?.plan ?? '');
    if (!['free', 'monthly', 'annual'].includes(plan)) {
      return bad(res, "Plano deve ser 'free', 'monthly' ou 'annual'.");
    }
    const { rows: user } = await query('SELECT id FROM profiles WHERE id = $1', [req.params.id]);
    if (!user[0]) return res.status(404).json({ error: 'Usuário não encontrado.' });
    await tx(async (client) => {
      await client.query(
        "UPDATE subscriptions SET status = 'expired' WHERE user_id = $1 AND status = 'active'",
        [req.params.id]
      );
      if (plan !== 'free') {
        const months = plan === 'annual' ? 12 : 1;
        await client.query(
          `INSERT INTO subscriptions (user_id, plan, status, starts_at, expires_at, payment_ref)
           VALUES ($1, $2, 'active', NOW(), NOW() + ($3 || ' months')::interval, $4)`,
          [req.params.id, plan, String(months), `admin:${Date.now()}:${req.params.id}`]
        );
      }
    });
    res.json({ ok: true, plan });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/users/:id — exclui a conta e os dados dela.
router.delete('/users/:id', async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return bad(res, 'Você não pode excluir a própria conta de administrador.');
    }
    const result = await tx(async (client) => {
      const { rows: admins } = await client.query(
        "SELECT id FROM profiles WHERE role = 'admin' FOR UPDATE"
      );
      const { rows: target } = await client.query(
        'SELECT id, role FROM profiles WHERE id = $1',
        [req.params.id]
      );
      if (!target[0]) return 'not-found';
      if (target[0].role === 'admin' && admins.length <= 1) return 'last-admin';
      await client.query('DELETE FROM rentals WHERE user_id = $1', [req.params.id]);
      await client.query('DELETE FROM subscriptions WHERE user_id = $1', [req.params.id]);
      await client.query('DELETE FROM profiles WHERE id = $1', [req.params.id]);
      await client.query('DELETE FROM "user" WHERE id = $1', [req.params.id]);
      return 'deleted';
    });
    if (result === 'not-found') return res.status(404).json({ error: 'Usuário não encontrado.' });
    if (result === 'last-admin') return bad(res, 'Não é possível excluir o último administrador.');
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
