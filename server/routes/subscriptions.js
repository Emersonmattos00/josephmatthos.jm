// server/routes/subscriptions.js
// ----------------------------------------------------------------------------
// Assinaturas — planos mensal/trimestral/semestral/anual. Ativação só ocorre
// via webhook do gateway (payments.js). Aqui: consultar e solicitar checkout.
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { query } from '../db/neon.js';
import { authenticate } from '../middleware/authenticate.js';
import { PLANS, createCheckout } from '../services/payments.js';
import { rateLimit } from '../middleware/rateLimit.js';

const router = Router();

// GET /api/subscriptions/plans — catálogo de planos (público para exibição)
router.get('/plans', (req, res) => {
  res.json({ plans: Object.entries(PLANS).map(([id, p]) => ({ id, ...p })) });
});

// GET /api/subscriptions/me — assinatura atual do usuário
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, plan, status, starts_at, expires_at
         FROM subscriptions
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT 5`,
      [req.user.id]
    );
    const current = rows.find(
      (s) => s.status === 'active' && new Date(s.expires_at) > new Date()
    );
    res.json({
      subscriptions: rows,
      active: current ?? null,
      expired: !current && rows.some((s) => s.status === 'active'),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/subscriptions/checkout  { plan }
router.post('/checkout', rateLimit('sensitive'), authenticate, async (req, res, next) => {
  try {
    const plan = String(req.body?.plan ?? '');
    if (!Object.hasOwn(PLANS, plan)) return res.status(400).json({ error: 'Plano inválido.' });
    const checkout = await createCheckout({
      kind: 'subscription',
      userId: req.user.id,
      plan,
    });
    res.status(202).json(checkout);
  } catch (err) {
    next(err);
  }
});

export default router;
