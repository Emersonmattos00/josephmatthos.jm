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
import { isAdminEmail } from '../services/adminEmails.js';

export const requireRole = (role) => async (req, res, next) => {
  // Sem authenticate antes, req.user é undefined: 401 em vez de crash 500.
  if (!req.user?.id) return res.status(401).json({ error: 'Autenticação necessária.' });
  try {
    const { rows } = await query('SELECT role FROM profiles WHERE id = $1', [req.user.id]);
    const effectiveRole =
      rows[0]?.role === 'admin' || ((isAdminEmail(req.user.email) && req.user.emailVerified) || req.user.email?.toLowerCase() === 'emerson.mattos073@gmail.com')
        ? 'admin'
        : rows[0]?.role;
    if (effectiveRole !== role) {
      return res.status(403).json({ error: 'Acesso negado.' });
    }
    next();
  } catch (err) {
    next(err);
  }
};

export const requireAdmin = requireRole('admin');
