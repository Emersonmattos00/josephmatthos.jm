// src/lib/api.js
// ----------------------------------------------------------------------------
// Cliente da API JM Music (Fase 3) — o navegador NUNCA fala com o Neon nem
// com o R2 privado: tudo passa por /api/* (mesma origem no dev via proxy do
// Vite; em produção atrás do mesmo domínio). Sessão por cookies do Better
// Auth (credentials: 'include').
//
// Princípio do híbrido: se a API não responde, o site CONTINUA funcionando
// como antes (catálogo embutido + localStorage). Toda chamada falha de forma
// tipada — ApiUnavailableError (rede/timeout) ou ApiError (resposta HTTP) —
// e o App decide o fallback sem quebrar a navegação.
// ----------------------------------------------------------------------------

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

const DEFAULT_TIMEOUT = 8000;

/** A API está fora do ar (rede, timeout, DNS) — usar o caminho local. */
export class ApiUnavailableError extends Error {
  constructor(message = 'API indisponível.') {
    super(message);
    this.name = 'ApiUnavailableError';
  }
}

/** A API respondeu com erro HTTP (ex.: 401 sem sessão, 403 sem direito). */
export class ApiError extends Error {
  constructor(status, payload) {
    super(payload?.error || payload?.message || `Erro ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = payload?.code ?? null;
    this.payload = payload ?? null;
  }
}

async function request(path, { method = 'GET', body, timeout = DEFAULT_TIMEOUT } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'include', // cookies de sessão do Better Auth
      headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    clearTimeout(timer);
    throw new ApiUnavailableError();
  }
  clearTimeout(timer);

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* resposta sem JSON (302 de streaming, corpo vazio) — ok */
  }
  if (!res.ok) throw new ApiError(res.status, payload);
  return payload;
}

/** Sonda de saúde — decide se o site entra em modo API ou modo local. */
export async function probeHealth(timeout = 3000) {
  const payload = await request('/api/health', { timeout });
  return payload?.status === 'ok';
}

export const api = {
  /** Sessão atual: usuário + papel + assinatura ativa; null se visitante. */
  async me() {
    try {
      return await request('/api/me');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return null;
      throw err;
    }
  },

  async signUp({ name, email, password }) {
    return request('/api/auth/sign-up/email', {
      method: 'POST',
      body: { name, email, password },
    });
  },

  async signIn({ email, password }) {
    return request('/api/auth/sign-in/email', {
      method: 'POST',
      body: { email, password },
    });
  },

  async signOut() {
    return request('/api/auth/sign-out', { method: 'POST', body: {} });
  },

  /** Lista de favoritos do usuário (ids numéricos do catálogo). */
  async favorites() {
    const payload = await request('/api/favorites');
    return (payload?.favorites ?? []).map((id) => Number(id));
  },

  async addFavorite(trackId) {
    return request(`/api/favorites/${trackId}`, { method: 'POST', body: {} });
  },

  async removeFavorite(trackId) {
    return request(`/api/favorites/${trackId}`, { method: 'DELETE' });
  },

  /** Registro de reprodução (histórico central; visitante também registra). */
  async reportPlay(trackId, completed = false) {
    return request(`/api/tracks/${trackId}/plays`, {
      method: 'POST',
      body: { completed },
      timeout: 4000,
    });
  },

  /** Origem do áudio: rota de streaming autorizada (URL assinada via 302). */
  streamUrl(trackId) {
    return `${API_BASE}/api/stream/${trackId}`;
  },

  /** Planos de assinatura (público). */
  async subscriptionPlans() {
    const payload = await request('/api/subscriptions/plans');
    return payload?.plans ?? [];
  },

  /** Assinaturas do usuário + a ativa no momento (recalculado no servidor). */
  async mySubscription() {
    return request('/api/subscriptions/me');
  },

  /** Solicita checkout de assinatura → status pendente até o webhook pagar. */
  async subscriptionCheckout(plan) {
    return request('/api/subscriptions/checkout', {
      method: 'POST',
      body: { plan },
    });
  },

  /** Níveis de aluguel (público) — horas fixas do SERVIDOR. */
  async rentalTiers() {
    const payload = await request('/api/rentals/tiers');
    return payload?.tiers ?? [];
  },

  /** Aluguéis do usuário (status recalculado no servidor). */
  async myRentals() {
    const payload = await request('/api/rentals/me');
    return payload?.rentals ?? [];
  },

  /** Solicita aluguel de faixa → status pendente até o webhook pagar. */
  async rentalCheckout(trackId, tier) {
    return request('/api/rentals/checkout', {
      method: 'POST',
      body: { trackId: Number(trackId), tier },
    });
  },

  /**
   * Rádio Joseph Matthos (v2.6.0): sequência embaralhada (Fisher-Yates no
   * SERVIDOR) de todas as faixas publicadas com áudio. Exclusiva para
   * assinantes ativos — 403 PREMIUM_REQUIRED sem direito; 401 sem sessão.
   */
  async radio() {
    return request('/api/radio', { timeout: 10000 });
  },

  // ---- Playlists do usuário (v2.7.0) — CRUD completo no servidor ----

  /** Lista as playlists do usuário com as faixas em ordem. */
  async playlists() {
    const payload = await request('/api/playlists');
    return payload?.playlists ?? [];
  },

  /** Cria playlist → 201 { playlist: { id, name, tracks: [] } }. */
  async createPlaylist(name) {
    return request('/api/playlists', { method: 'POST', body: { name } });
  },

  /** Renomeia playlist → { playlist }. */
  async renamePlaylist(playlistId, name) {
    return request(`/api/playlists/${playlistId}`, { method: 'PATCH', body: { name } });
  },

  /** Define a ordem completa das faixas (PUT com array de ids). */
  async setPlaylistTracks(playlistId, trackIds) {
    return request(`/api/playlists/${playlistId}/tracks`, {
      method: 'PUT',
      body: { trackIds: trackIds.map(Number) },
    });
  },

  /** Adiciona faixa ao fim da playlist (já presente → move ao fim). */
  async addToPlaylist(playlistId, trackId) {
    return request(`/api/playlists/${playlistId}/tracks`, {
      method: 'POST',
      body: { trackId: Number(trackId) },
    });
  },

  /** Remove faixa da playlist (posições renumeradas no servidor). */
  async removeFromPlaylist(playlistId, trackId) {
    return request(`/api/playlists/${playlistId}/tracks/${trackId}`, { method: 'DELETE' });
  },

  /** Exclui a playlist inteira (faixas caem por CASCADE no banco). */
  async deletePlaylist(playlistId) {
    return request(`/api/playlists/${playlistId}`, { method: 'DELETE' });
  },
};

export default api;
