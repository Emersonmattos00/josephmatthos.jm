// server/routes/streaming.js
// ----------------------------------------------------------------------------
// Rota central de streaming — aplica TODA a matriz de acesso (seção 21):
//
//   Visitante            → ouve apenas a PRÉVIA autorizada (preview_key)
//   Usuário cadastrado   → prévia; sem prévia, 403 com orientação
//   Assinante ativo      → faixa COMPLETA (assinatura validada NO SERVIDOR)
//   Assinatura vencida   → perde o premium (403, código SUBSCRIPTION_EXPIRED)
//   Aluguel válido       → completo até expires_at (aluguel deste usuário+faixa)
//   Aluguel vencido      → bloqueado (403, código RENTAL_EXPIRED)
//   Administrador        → completo (gestão do catálogo)
//
// Autorizado → URL ASSINADA do R2 (GET, 60 s) via redirecionamento 302.
// A URL assinada aceita cabeçalho HTTP Range (S3-compatível): arrastar a
// barra de progresso (avançar/retroceder) funciona. A validade curta evita
// compartilhamento de links.
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { auth } from '../auth/auth.js';
import { query } from '../db/neon.js';
import { presignedMediaUrl, AUDIO_PREFIX } from '../services/r2.js';

const router = Router();

async function getSessionUser(req) {
  // Fail-closed: erro ao verificar sessão → tratado como visitante
  // (só recebe prévia, se existir; nunca a faixa completa).
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) return null;
    const { rows } = await query('SELECT role FROM profiles WHERE id = $1', [session.user.id]);
    return { id: session.user.id, role: rows[0]?.role ?? 'listener' };
  } catch (err) {
    console.error('[streaming] falha ao verificar sessão:', err.message);
    return null;
  }
}

router.get('/:trackId', async (req, res, next) => {
  try {
    const trackId = Number(req.params.trackId);
    if (!Number.isSafeInteger(trackId) || trackId <= 0) {
      return res.status(400).json({ error: 'Id de faixa inválido.' });
    }

    const { rows } = await query(
      `SELECT id, title, audio_key, preview_key, published
         FROM tracks WHERE id = $1`,
      [trackId]
    );
    const track = rows[0];
    if (!track || !track.published) {
      return res.status(404).json({ error: 'Faixa não encontrada.' });
    }

    const user = await getSessionUser(req);
    const isAdmin = user?.role === 'admin';

    let fullAccess = isAdmin;
    let denialCode = null;

    if (user && !isAdmin) {
      // Assinatura ativa — validade calculada no SERVIDOR (reloogio do browser nunca decide)
      const sub = await query(
        `SELECT status, expires_at FROM subscriptions
          WHERE user_id = $1 AND status = 'active'
          ORDER BY expires_at DESC LIMIT 1`,
        [user.id]
      );
      const activeSub = !!sub.rows[0] && new Date(sub.rows[0].expires_at) > new Date();
      if (sub.rows[0] && !activeSub) denialCode = 'SUBSCRIPTION_EXPIRED';

      // Aluguel válido deste usuário para ESTA faixa
      const rental = await query(
        `SELECT status, expires_at FROM rentals
          WHERE user_id = $1 AND track_id = $2 AND status = 'active'
          ORDER BY expires_at DESC LIMIT 1`,
        [user.id, trackId]
      );
      const activeRental = !!rental.rows[0] && new Date(rental.rows[0].expires_at) > new Date();
      if (rental.rows[0] && !activeRental && !denialCode) denialCode = 'RENTAL_EXPIRED';

      fullAccess = activeSub || activeRental;
    }

    const audioKey = track.audio_key ? AUDIO_PREFIX + track.audio_key : null;
    const previewKey = track.preview_key ? 'previas/' + track.preview_key : null;

    if (!fullAccess) {
      // Prévia autorizada é o único caminho do visitante/usuário sem direito
      if (previewKey) {
        const url = await presignedMediaUrl(previewKey, 300);
        res.setHeader('Cache-Control', 'no-store');
        return res.redirect(302, url);
      }
      return res.status(user ? 403 : 401).json({
        error: user
          ? 'Esta faixa requer assinatura ativa ou aluguel válido.'
          : 'Entre com uma conta para ouvir esta faixa.',
        code: denialCode ?? (user ? 'NOT_AUTHORIZED' : 'AUTH_REQUIRED'),
      });
    }

    if (!audioKey) {
      // Faixa sem arquivo (as 29 do modo simulado) — administrador cedo descobre
      return res.status(404).json({ error: 'Faixa ainda sem arquivo de áudio.', code: 'NO_AUDIO' });
    }

    const url = await presignedMediaUrl(audioKey, 300);
    res.setHeader('Cache-Control', 'no-store');
    return res.redirect(302, url);
  } catch (err) {
    next(err);
  }
});

export default router;
