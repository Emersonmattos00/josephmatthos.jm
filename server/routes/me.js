// server/routes/me.js
// ----------------------------------------------------------------------------
// /api/me — sessão atual para o frontend (Fase 3).
//
// Devolve de uma vez o que o site precisa renderizar a interface logada:
//   * usuário (id, e-mail, nome) — da sessão Better Auth;
//   * papel (role) do perfil de negócio — decide se o menu mostra o Painel;
//   * assinatura ativa (plano e validade) — decide selo "Premium" e a oferta.
//
// Sem sessão → 401 (o front trata como visitante). Papel e validade são
// SEMPRE do servidor — o navegador nunca decide autorização (seção 21).
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { query } from '../db/neon.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { rows: profile } = await query(
      'SELECT role FROM profiles WHERE id = $1',
      [req.user.id]
    );
    // E-mail do administrador entra como administrador sempre — login
    // normal ou Google — mesmo se o perfil tiver sido criado como ouvinte.
    const adminEmail = (process.env.ADMIN_EMAIL || 'emerson.mattos00@gmail.com').trim().toLowerCase();
    const isOwner = String(req.user.email || '').trim().toLowerCase() === adminEmail;
    if (isOwner && profile[0]?.role !== 'admin') {
      await query(
        `INSERT INTO profiles (id, email, display_name, role) VALUES ($1, $2, $3, 'admin')
         ON CONFLICT (id) DO UPDATE SET role = 'admin'`,
        [req.user.id, req.user.email, req.user.name ?? null]
      ).catch(() => {});
    }
    const role = isOwner ? 'admin' : (profile[0]?.role ?? 'listener');

    const { rows: subs } = await query(
      `SELECT plan, status, starts_at, expires_at
         FROM subscriptions
        WHERE user_id = $1 AND status = 'active' AND expires_at > NOW()
        ORDER BY expires_at DESC
        LIMIT 1`,
      [req.user.id]
    );
    const { rows: rentals } = await query(
      `SELECT COUNT(*)::int AS ativos
         FROM rentals
        WHERE user_id = $1 AND status = 'active' AND expires_at > NOW()`,
      [req.user.id]
    );

    res.json({
      user: {
        id: req.user.id,
        email: req.user.email,
        name: req.user.name ?? null,
      },
      role,
      subscription: subs[0] ?? null,
      activeRentals: rentals[0]?.ativos ?? 0,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
