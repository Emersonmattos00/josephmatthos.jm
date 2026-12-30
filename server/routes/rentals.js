// server/routes/rentals.js
// ----------------------------------------------------------------------------
// Aluguéis independentes de assinatura (seção 22). O nível (24h/48h/3d/5d/
// 10d/15d) é validado aqui e a validade calculada SOMENTE NO SERVIDOR.
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { query } from '../db/neon.js';
import { authenticate } from '../middleware/authenticate.js';
import { RENTAL_TIERS, resolveTier, createCheckout } from '../services/rentalCheckout.js';
import { positiveInt } from '../services/validate.js';
import { rateLimit } from '../middleware/rateLimit.js';

const router = Router();

// GET /api/rentals/tiers — níveis disponíveis (público para exibição)
router.get('/tiers', (req, res) => {
  res.json({ tiers: RENTAL_TIERS });
});

// GET /api/rentals/me — aluguéis do usuário (status recalculado no servidor)
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT r.id, r.track_id, t.title, r.tier, r.starts_at, r.expires_at,
              (r.status = 'active' AND r.expires_at > NOW()) AS ativo
         FROM rentals r
         JOIN tracks t ON t.id = r.track_id
        WHERE r.user_id = $1
        ORDER BY r.created_at DESC
        LIMIT 200`,
      [req.user.id]
    );
    res.json({ rentals: rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/rentals/checkout  { trackId | albumId, tier }
router.post('/checkout', rateLimit('sensitive'), authenticate, async (req, res, next) => {
  try {
    const trackId = positiveInt(req.body?.trackId);
    const albumId = positiveInt(req.body?.albumId);
    const tierId = String(req.body?.tier ?? '');
    if (!trackId && !albumId) return res.status(400).json({ error: 'Informe a música ou o álbum.' });
    const tier = resolveTier(tierId);
    if (!tier) return res.status(400).json({ error: 'Nível de aluguel inválido.', tiers: RENTAL_TIERS.map((t) => t.id) });

    const exists = albumId
      ? await query('SELECT 1 FROM albums WHERE id = $1 AND published = TRUE', [albumId])
      : await query('SELECT 1 FROM tracks WHERE id = $1 AND published = TRUE', [trackId]);
    if (!exists.rows[0]) return res.status(404).json({ error: albumId ? 'Álbum não encontrado.' : 'Faixa não encontrada.' });

    const price = albumId ? tier.albumPrice : tier.trackPrice;
    const checkout = await createCheckout({
      kind: 'rental',
      userId: req.user.id,
      tier: tier.id,
      trackId: trackId ?? undefined,
      albumId: albumId ?? undefined,
      price,
    });
    res.status(202).json({ ...checkout, tier: tier.id, hours: tier.hours, price });
  } catch (err) {
    next(err);
  }
});

export default router;
