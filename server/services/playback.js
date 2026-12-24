// server/services/playback.js
// ----------------------------------------------------------------------------
// Histórico de reprodução. A contagem de play só é registrada após 10 s
// contínuos (mesma regra da Fase 1 no front — o servidor registra o evento
// que o front manda APÓS validar o tempo; o front atual já só envia após 10 s).
// ----------------------------------------------------------------------------

import { query } from '../db/neon.js';

export async function recordPlay({ userId = null, trackId, completed = false }) {
  if (!Number.isSafeInteger(trackId) || trackId <= 0) throw new Error('trackId inválido.');
  const { rows } = await query(
    `INSERT INTO playback_history (user_id, track_id, played_at, completed)
     VALUES ($1, $2, NOW(), $3)
     RETURNING id, played_at`,
    [userId, trackId, completed]
  );
  return rows[0];
}

export async function recentHistory(userId, limit = 50) {
  const capped = Math.min(200, Math.max(1, Math.trunc(Number(limit)) || 50));
  const { rows } = await query(
    `SELECT h.id, h.track_id, h.played_at, h.completed, t.title, a.title AS album
       FROM playback_history h
       JOIN tracks t ON t.id = h.track_id
       JOIN albums a ON a.id = t.album_id
      WHERE h.user_id = $1
      ORDER BY h.played_at DESC
      LIMIT $2`,
    [userId, capped]
  );
  return rows;
}
