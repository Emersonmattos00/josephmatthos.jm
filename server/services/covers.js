// server/services/covers.js
// ----------------------------------------------------------------------------
// Resolve a capa de uma coleção (playlist ou favoritos) para uma URL pronta
// de exibição. Upload no R2 → publicCoverUrl(cover_key); URL externa →
// cover_url; sem capa → null.
// ----------------------------------------------------------------------------

import { publicCoverUrl } from './r2.js';

/**
 * @param {{ cover_source?: string|null, cover_key?: string|null, cover_url?: string|null }} row
 * @returns {string|null}
 */
export function resolveCollectionCover(row) {
  if (!row) return null;
  if (row.cover_source === 'url') return row.cover_url || null;
  if (row.cover_source === 'r2') return publicCoverUrl(row.cover_key);
  return null;
}
