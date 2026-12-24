// server/middleware/authenticate.js
// ----------------------------------------------------------------------------
// Exige sessão válida (cookie do Better Auth). Popula req.user e req.session.
// Visitantes (sem sessão) recebem 401.
// ----------------------------------------------------------------------------

import { auth } from '../auth/auth.js';

export async function authenticate(req, res, next) {
  // Fail-closed: se não for POSSÍVEL verificar a sessão (cookie inválido,
  // banco indisponível, erro no Better Auth), trata como não autenticado —
  // nunca abre acesso por falha técnica. Rotas públicas continuam no ar.
  let session = null;
  try {
    session = await auth.api.getSession({ headers: req.headers });
  } catch (err) {
    console.error('[auth] falha ao verificar sessão:', err.message);
    return res.status(401).json({ error: 'Autenticação necessária.' });
  }
  if (!session?.user) {
    return res.status(401).json({ error: 'Autenticação necessária.' });
  }
  req.user = session.user;
  req.session = session.session;
  next();
}

/**
 * Sessão opcional (rotas que aceitam visitante, ex.: registro de play):
 * popula req.user se houver sessão válida; visitante segue como null.
 * Nunca bloqueia — quem decide o acesso é a rota.
 */
export async function optionalAuthenticate(req, res, next) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    req.user = session?.user ?? null;
    req.session = session?.session ?? null;
  } catch (err) {
    console.error('[auth] falha ao verificar sessão (opcional):', err.message);
    req.user = null;
    req.session = null;
  }
  next();
}
