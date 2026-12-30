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

// Sem barra final: evita "//api/..." quando a env vem com "/" no fim.
const API_BASE = String(import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

/** Id em segmento de URL sempre escapado (nunca interpolar cru). */
const seg = (value) => encodeURIComponent(String(value));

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
    super(
      typeof payload?.error === 'string'
        ? payload.error
        : typeof payload?.message === 'string'
          ? payload.message
          : `Erro ${status}`
    );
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

  let payload = null;
  try {
    // O timeout continua valendo durante a leitura do corpo: uma resposta
    // que envia os headers e trava no body não pode pendurar a chamada.
    payload = await res.json();
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiUnavailableError();
    }
    /* resposta sem JSON (302 de streaming, corpo vazio) — ok */
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw new ApiError(res.status, payload);
  return payload;
}

/** Sonda de saúde — decide se o site entra em modo API ou modo local. */
export async function probeHealth(timeout = 3000) {
  const payload = await request('/api/health', { timeout });
  // O servidor responde status:'ok' mesmo com o banco fora (database:
  // 'indisponível'); nesse caso o modo local é o caminho honesto.
  return payload?.status === 'ok' && payload?.database !== 'indisponível';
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
      timeout: 60000,
    });
  },

  async recoverOwner({ email, token, newPassword }) {
    return request('/api/auth/recover-owner', {
      method: 'POST',
      body: { email, token, newPassword },
      timeout: 60000,
    });
  },

  async signInSocial(provider) {
    const r = await request('/api/auth/sign-in/social', {
      method: 'POST',
      body: { provider, callbackURL: window.location.origin + '/' },
      timeout: 30000,
    });
    if (r?.url) window.location.href = r.url;
    return r;
  },

  async signOut() {
    return request('/api/auth/sign-out', { method: 'POST', body: {} });
  },

  /** Lista de favoritos do usuário (ids numéricos do catálogo). */
  async favorites() {
    const payload = await request('/api/favorites');
    return (Array.isArray(payload?.favorites) ? payload.favorites : [])
      .map((id) => Number(id))
      .filter((id) => Number.isInteger(id) && id > 0);
  },

  async addFavorite(trackId) {
    return request(`/api/favorites/${seg(trackId)}`, { method: 'POST', body: {} });
  },

  async removeFavorite(trackId) {
    return request(`/api/favorites/${seg(trackId)}`, { method: 'DELETE' });
  },

  /** Registro de reprodução (histórico central; visitante também registra). */
  async reportPlay(trackId, completed = false) {
    return request(`/api/tracks/${seg(trackId)}/plays`, {
      method: 'POST',
      body: { completed },
      timeout: 4000,
    });
  },

  /** Origem do áudio: rota de streaming autorizada (URL assinada via 302). */
  streamUrl(trackId) {
    return `${API_BASE}/api/stream/${seg(trackId)}`;
  },

  /** Planos de assinatura (público). */
  async subscriptionPlans() {
    const payload = await request('/api/subscriptions/plans');
    return Array.isArray(payload?.plans) ? payload.plans : [];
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
    return Array.isArray(payload?.tiers) ? payload.tiers : [];
  },

  /** Aluguéis do usuário (status recalculado no servidor). */
  async myRentals() {
    const payload = await request('/api/rentals/me');
    return Array.isArray(payload?.rentals) ? payload.rentals : [];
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
  async rentalTiers() {
    return request('/api/rentals/tiers');
  },

  async myRentals() {
    return request('/api/rentals/me');
  },

  async rentalCheckout({ trackId, albumId, tier }) {
    return request('/api/rentals/checkout', {
      method: 'POST',
      body: { trackId, albumId, tier },
      timeout: 30000,
    });
  },

  async subscriptionPlans() {
    return request('/api/subscriptions/plans');
  },

  async subscriptionCheckout(plan) {
    return request('/api/subscriptions/checkout', {
      method: 'POST',
      body: { plan },
      timeout: 30000,
    });
  },

  async radio() {
    return request('/api/radio', { timeout: 10000 });
  },

  // ---- Playlists do usuário (v2.7.0) — CRUD completo no servidor ----

  /** Lista as playlists do usuário com as faixas em ordem. */
  async playlists() {
    const payload = await request('/api/playlists');
    return Array.isArray(payload?.playlists) ? payload.playlists : [];
  },

  /** Cria playlist → 201 { playlist: { id, name, tracks: [] } }. */
  async createPlaylist(name) {
    return request('/api/playlists', { method: 'POST', body: { name } });
  },

  /** Renomeia playlist → { playlist }. */
  async renamePlaylist(playlistId, name) {
    return request(`/api/playlists/${seg(playlistId)}`, { method: 'PATCH', body: { name } });
  },

  /** Define a ordem completa das faixas (PUT com array de ids). */
  async setPlaylistTracks(playlistId, trackIds) {
    return request(`/api/playlists/${seg(playlistId)}/tracks`, {
      method: 'PUT',
      body: { trackIds: trackIds.map(Number) },
    });
  },

  /** Adiciona faixa ao fim da playlist (já presente → move ao fim). */
  async addToPlaylist(playlistId, trackId) {
    return request(`/api/playlists/${seg(playlistId)}/tracks`, {
      method: 'POST',
      body: { trackId: Number(trackId) },
    });
  },

  /** Remove faixa da playlist (posições renumeradas no servidor). */
  async removeFromPlaylist(playlistId, trackId) {
    return request(`/api/playlists/${seg(playlistId)}/tracks/${seg(trackId)}`, { method: 'DELETE' });
  },

  /** Exclui a playlist inteira (faixas caem por CASCADE no banco). */
  async deletePlaylist(playlistId) {
    return request(`/api/playlists/${seg(playlistId)}`, { method: 'DELETE' });
  },

  // ---- Catálogo público + painel admin (unificação 29/12/2026) ----
  // O front ainda exibe o catálogo embutido; estes métodos ligam o painel
  // admin ao banco. O App traduz id embutido -> id do banco pelo mapa
  // (álbum + ordem da faixa), conferido contra a API de produção.

  async catalogAlbums() {
    const payload = await request('/api/albums');
    return Array.isArray(payload?.albums) ? payload.albums : [];
  },

  async catalogTracks() {
    const all = [];
    for (let pagina = 1; pagina <= 10; pagina += 1) {
      const payload = await request(`/api/tracks?limite=200&pagina=${pagina}`);
      const rows = Array.isArray(payload?.tracks) ? payload.tracks : [];
      all.push(...rows);
      if (rows.length < 200) break;
    }
    return all;
  },

  async adminUsers() {
    return request('/api/admin/users', { timeout: 30000 });
  },

  async adminSetUserPlan(id, plan) {
    return request(`/api/admin/users/${seg(id)}/plan`, {
      method: 'PATCH',
      body: { plan },
      timeout: 30000,
    });
  },

  async adminDeleteUser(id) {
    return request(`/api/admin/users/${seg(id)}`, { method: 'DELETE', timeout: 30000 });
  },

  async adminSyncAudioKeys(tracks) {
    return request('/api/admin/sync-audio-keys', {
      method: 'POST',
      body: { tracks },
      timeout: 60000,
    });
  },

  async adminCreateAlbum(data) {
    return request('/api/admin/albums', { method: 'POST', body: data });
  },

  async adminUpdateAlbum(id, data) {
    return request(`/api/admin/albums/${seg(id)}`, { method: 'PATCH', body: data });
  },

  async adminCreateTrack(data) {
    return request('/api/admin/tracks', { method: 'POST', body: data });
  },

  async adminUpdateTrack(id, data) {
    return request(`/api/admin/tracks/${seg(id)}`, { method: 'PATCH', body: data });
  },
};

export default api;
