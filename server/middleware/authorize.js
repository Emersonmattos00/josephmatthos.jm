// server/middleware/authorize.js
// ----------------------------------------------------------------------------
// Controle de nível de acesso (seção 21 da auditoria):
//   Visitante           → sem sessão (não passa do authenticate)
//   Usuário cadastrado  → role 'listener'
//   Administrador       → role 'admin'   (gerencia catálogo e usuários)
// O nível de assinante/aluguel é resolvido por rota (streaming.js), pois
// depende de tempo de validade no servidor.
// ----------------------------------------------------------------------------

import { query } from '../db/neon.js';

export const requireRole = (role) => async (req, res, next) => {
  try {
    const { rows } = await query('SELECT role FROM profiles WHERE id = $1', [req.user.id]);
    if (rows[0]?.role !== role) {
      return res.status(403).json({ error: 'Acesso negado.' });
    }
    next();
  } catch (err) {
    next(err);
  }
};

export const requireAdmin = requireRole('admin');
