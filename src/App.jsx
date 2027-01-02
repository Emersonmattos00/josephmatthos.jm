import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Layout from './components/Layout';
import Login from './components/Login';
import Home from './components/Home';
const TracksPage = lazy(() => import('./components/TracksPage'));
const AlbumsPage = lazy(() => import('./components/AlbumsPage'));
const FavoritesPage = lazy(() => import('./components/FavoritesPage'));
const StorePage = lazy(() => import('./components/StorePage'));
const AccountPage = lazy(() => import('./components/AccountPage'));
const AdminPanel = lazy(() => import('./components/AdminPanel'));
const RadioPage = lazy(() => import('./components/RadioPage'));
const PlaylistsPage = lazy(() => import('./components/PlaylistsPage'));
import PlaylistPicker from './components/PlaylistPicker';
import RentModal from './components/RentModal';
const SubscribePage = lazy(() => import('./components/SubscribePage'));
const LegalPage = lazy(() => import('./components/LegalPage'));
const AboutPage = lazy(() => import('./components/AboutPage'));
import PlayerBar from './components/PlayerBar';
import Toast from './components/Toast';
import { useLocalStorage } from './hooks/useLocalStorage';
import { parseDuration, uid } from './utils/format';
import api, { ApiError, ApiUnavailableError, probeHealth } from './lib/api';
import {
  INITIAL_ALBUMS,
  INITIAL_TRACKS,
  INITIAL_PRODUCTS,
  INITIAL_SITE_CONFIG,
  CATALOG_VERSION,
} from './data/mockData';

export const albumSlug = (t) => String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const PAGES = ['home', 'tracks', 'albums', 'radio', 'favorites', 'playlists', 'store', 'subscribe', 'about', 'terms', 'privacy', 'account', 'login', 'admin'];

// ---- Sanitização do estado persistido ----
// localStorage pode conter formato de build antiga ou valor corrompido;
// sem isto, um tracks como objeto (não array) derrubava o site inteiro.
const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const sanitizeRecordList = (fallback) => (value) =>
  Array.isArray(value) ? value.filter(isRecord) : fallback;
const sanitizeIdList = (value) =>
  Array.isArray(value)
    ? Array.from(new Set(value.map(Number).filter((id) => Number.isInteger(id) && id > 0)))
    : [];
const sanitizePlaylists = (value) =>
  Array.isArray(value)
    ? value
        .filter((pl) => isRecord(pl) && pl.id != null && typeof pl.name === 'string')
        .map((pl) => ({ ...pl, trackIds: sanitizeIdList(pl.trackIds) }))
    : [];
const sanitizeJournal = (value, fallback) => ({
  tracks: sanitizeIdList(value?.tracks),
  albums: sanitizeIdList(value?.albums),
  products: sanitizeIdList(value?.products),
  ...(isRecord(value) ? {} : fallback),
});
const ADMIN_EMAIL = 'emerson.mattos00@gmail.com';
/** Tempo mínimo de execução (s) para uma faixa contabilizar 1 reprodução. */
const MIN_PLAY_SEC = 10;

/**
 * Fisher-Yates in-place — distribuição uniforme SEM repetição: a rádio
 * percorre a fila inteira antes de repetir alguma faixa (complementa o
 * shuffle do SERVIDOR, que embaralha a rotação inicial do assinante).
 */
function shuffleIds(ids) {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const RADIO_IDLE = {
  active: false,
  demo: false,
  queue: [],
  pos: -1,
  loading: false,
  error: null,
  denied: false,
};

/**
 * Aplicação principal. Centraliza todo o estado (antes espalhado/duplicado),
 * persiste os dados no localStorage (sobrevivem ao F5) e alimenta o player,
 * a loja e o painel administrativo.
 *
 * Acesso (Fase 3 — híbrido): com a API no ar, o site usa sessão real do
 * Better Auth, favoritos no banco (Neon), histórico central e streaming por
 * URL assinada. Sem API, tudo continua como nas Fases 1-2: catálogo embutido,
 * persistência local e acesso administrativo de demonstração.
 */
export default function App() {
  // ---- Estado persistido (localStorage) ----
  // Sessão de demonstração (modo local, API fora do ar). Com a API no ar o
  // App usa authUser (servidor) e esta cópia é limpa ao entrar/sair.
  const [legacyUser, setLegacyUser] = useLocalStorage('user', null, {
    sanitize: (v) => (isRecord(v) && typeof v.email === 'string' ? v : null),
  });
  const [page, setPage] = useLocalStorage(
    'page',
    typeof window !== 'undefined' && window.location.pathname === '/sobre' ? 'about' : 'home',
    { sanitize: (v) => (PAGES.includes(v) ? v : 'home') }
  );
  // Catálogo embutido + camada administrativa: em vez de descartar tudo quando
  // CATALOG_VERSION muda (perdia edições do painel), o catálogo novo é
  // incorporado por um "merge" que preserva edições, itens criados pelo admin
  // e exclusões (túmulos). Veja o efeito de incorporação mais abaixo.
  const [tracks, setTracks] = useLocalStorage('tracks', INITIAL_TRACKS, {
    sanitize: sanitizeRecordList(INITIAL_TRACKS),
  });
  const [albums, setAlbums] = useLocalStorage('albums', INITIAL_ALBUMS, {
    sanitize: sanitizeRecordList(INITIAL_ALBUMS),
  });
  const [products, setProducts] = useLocalStorage('products', INITIAL_PRODUCTS, {
    sanitize: sanitizeRecordList(INITIAL_PRODUCTS),
  });
  const [orders, setOrders] = useLocalStorage('orders', [], { sanitize: sanitizeRecordList([]) });
  const [favorites, setFavorites] = useLocalStorage('favorites', [], { sanitize: sanitizeIdList });
  // ---- Playlists (v2.7.0) — irmãs dos favoritos: base local + sync na conta.
  // Shape: [{ id, name, trackIds: [ids em ordem] }] — id numérico quando veio
  // do servidor, 'local-…' enquanto só existe neste navegador.
  const [playlists, setPlaylists] = useLocalStorage('playlists', [], { sanitize: sanitizePlaylists });
  // Fila ativa de playlist (contexto de reprodução) e modal "adicionar à playlist".
  const [playingPlaylist, setPlayingPlaylist] = useState(null);
  const [playlistPicker, setPlaylistPicker] = useState(null);
  const [siteConfig, setSiteConfig] = useLocalStorage('siteConfig', INITIAL_SITE_CONFIG, {
    sanitize: (v) => ({ ...INITIAL_SITE_CONFIG, ...(isRecord(v) ? v : {}) }),
  });
  // Itens criados no painel (sobrevivem à troca de CATALOG_VERSION).
  const [adminAdded, setAdminAdded] = useLocalStorage('adminAdded', { tracks: [], albums: [], products: [] }, { sanitize: sanitizeJournal });
  // Itens excluídos pelo admin — impedem que o catálogo novo os recrie.
  const [tombstones, setTombstones] = useLocalStorage('tombstones', { tracks: [], albums: [], products: [] }, { sanitize: sanitizeJournal });
  // Última versão do catálogo incorporada neste navegador.
  const [seededVersion, setSeededVersion] = useLocalStorage('catalogVersion', '', {
    sanitize: (v) => (typeof v === 'string' ? v : ''),
  });
  const [selectedAlbumId, setSelectedAlbumId] = useState(null);

  // ---- Incorporação do catálogo embutido (uma vez por CATALOG_VERSION) ----
  // Ao mudar a versão no código, os itens novos/renumerados entram SEM apagar
  // o trabalho do administrador: edições em itens existentes vencem (são mais
  // recentes), itens criados no painel permanecem e exclusões são respeitadas.
  const mergedRef = useRef(false);
  useEffect(() => {
    if (mergedRef.current) return;
    mergedRef.current = true;
    if (seededVersion === CATALOG_VERSION) return;
    // Formatos antigos gravavam { v, data } — desembrulha se necessário.
    const unwrapArr = (v) => (Array.isArray(v) ? v : Array.isArray(v?.data) ? v.data : []);
    setTracks((prev) => {
      const stored = unwrapArr(prev);
      const byId = new Map(stored.map((t) => [t.id, t]));
      const merged = INITIAL_TRACKS.map((t) => { const old = byId.get(t.id); return old ? { ...t, plays: Math.max(t.plays || 0, old.plays || 0) } : t; });
      const added = (adminAdded.tracks || []).map((id) => byId.get(id)).filter(Boolean);
      const seen = new Set(merged.map((item) => item.id));
      return [...merged, ...added.filter((item) => !seen.has(item.id))].filter(
        (item) => !(tombstones.tracks || []).includes(item.id)
      );
    });
    setAlbums((prev) => {
      const stored = unwrapArr(prev);
      const byId = new Map(stored.map((a) => [a.id, a]));
      const merged = INITIAL_ALBUMS.map((a) => a);
      const added = (adminAdded.albums || []).map((id) => byId.get(id)).filter(Boolean);
      const seen = new Set(merged.map((item) => item.id));
      return [...merged, ...added.filter((item) => !seen.has(item.id))].filter(
        (item) => !(tombstones.albums || []).includes(item.id)
      );
    });
    setProducts((prev) => {
      const stored = unwrapArr(prev);
      const byId = new Map(stored.map((p) => [p.id, p]));
      const merged = INITIAL_PRODUCTS.map((p) => byId.get(p.id) || p);
      const added = (adminAdded.products || []).map((id) => byId.get(id)).filter(Boolean);
      const seen = new Set(merged.map((item) => item.id));
      return [...merged, ...added.filter((item) => !seen.has(item.id))].filter(
        (item) => !(tombstones.products || []).includes(item.id)
      );
    });
    setSiteConfig((prev) => {
      const stored =
        prev && typeof prev === 'object' && 'data' in prev && prev.data && typeof prev.data === 'object'
          ? prev.data
          : prev;
      return { ...INITIAL_SITE_CONFIG, ...(stored && typeof stored === 'object' ? stored : {}) };
    });
    setSeededVersion(CATALOG_VERSION);
    // Executa uma única vez, na montagem — lê apenas o estado salvo no storage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const applyUrl = () => {
      if (window.location.pathname === '/sobre') { setPage('about'); return; }
      const m = window.location.pathname.match(/^\/album\/([^/]+)/);
      const q = new URLSearchParams(window.location.search).get('album');
      const slug = m ? decodeURIComponent(m[1]) : q;
      if (slug) {
        const found = INITIAL_ALBUMS.find((a) => albumSlug(a.title) === slug || String(a.id) === slug);
        if (found) { setSelectedAlbumId(found.id); setPage('albums'); }
      }
    };
    applyUrl();
    const onPop = applyUrl;
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Toast ----
  const [toast, setToast] = useState(null);
  // Contador monótono: dois toasts no mesmo milissegundo nunca dividem id.
  const toastIdRef = useRef(0);
  const showToast = useCallback((message, type = 'success') => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, message, type, onExpire: () => setToast(null) });
  }, []);

  // ---- API (Fase 3): sonda de saúde + sessão real ----
  // 'checking' → sondando /api/health; 'ok' → API no ar; 'off' → modo local.
  // A sonda roda uma única vez na montagem: se a API não respondeu, o site
  // segue 100% local (comportamento das Fases 1-2, sem regressão).
  const [apiStatus, setApiStatus] = useState('checking');
  const [authUser, setAuthUser] = useState(null); // sessão do servidor (/api/me)

  useEffect(() => {
    let alive = true;
    probeHealth()
      .then((ok) => {
        if (alive) setApiStatus(ok ? 'ok' : 'off');
      })
      .catch(() => {
        if (alive) setApiStatus('off');
      });
    return () => {
      alive = false;
    };
  }, []);

  // Geração da sessão: respostas antigas de /api/me (ex.: refresh disparado
  // antes do logout) nunca sobrescrevem o estado mais recente.
  const authGenRef = useRef(0);
  const authUserRef = useRef(null);

  /** Recarrega a sessão no servidor (/api/me): usuário, papel, assinatura. */
  const refreshMe = useCallback(async () => {
    const gen = (authGenRef.current += 1);
    try {
      const me = await api.me();
      if (gen !== authGenRef.current) return me;
      setAuthUser(
        me
          ? {
              ...me.user,
              role: me.role,
              subscription: me.subscription ?? null,
              activeRentals: me.activeRentals ?? 0,
            }
          : null
      );
      return me;
    } catch {
      // 401 → visitante; rede/timeout → segue como visitante até a próxima.
      // Não apaga uma sessão válida por falha transitória de rede.
      return null;
    }
  }, []);

  useEffect(() => {
    if (apiStatus === 'ok') refreshMe();
  }, [apiStatus, refreshMe]);

  useEffect(() => {
    authUserRef.current = authUser;
  }, [authUser]);

  // ---- Player ----
  const [currentTrackId, setCurrentTrackId] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  // Repetição em três modos: 'off' | 'all' (fila) | 'one' (faixa atual).
  const [repeatMode, setRepeatMode] = useState('off');
  // Volume e mudo persistidos — a preferência sobrevive ao refresh.
  const [volume, setVolume] = useLocalStorage('volume', 0.8, {
    // Fora de 0..1, audio.volume lança IndexSizeError e quebra o efeito.
    sanitize: (v) => (Number.isFinite(Number(v)) ? Math.min(1, Math.max(0, Number(v))) : 0.8),
  });
  const [muted, setMuted] = useLocalStorage('muted', false, { sanitize: (v) => v === true });
  const [audioFailed, setAudioFailed] = useState(false);
  const audioRef = useRef(null);
  // Gapless: dois elementos alternados. O reserva pré-carrega a próxima
  // faixa e começa a tocar ANTES de o atual parar — sem lapso de silêncio,
  // a notificação de mídia do Android não some na troca.
  const audioElsRef = useRef([null, null]);
  const activeAudioIdxRef = useRef(0);
  const standbyTrackIdRef = useRef(null);
  const standbyUrlRef = useRef('');
  const lastEndedRef = useRef({ id: null, at: 0 });
  // Continuidade em descanso: a próxima faixa é baixada inteira para a
  // memória (blob) a partir da metade da atual e o reserva entra ~0,5s
  // antes do fim, sobreposto. Sem instante sem áudio, o Chrome não solta
  // o serviço de mídia e a troca não depende de rede/foco em 2º plano.
  const nextTrackRef = useRef(null);
  const standbyBlobRef = useRef({ trackId: null, blobUrl: '' });
  const activeBlobTrackIdRef = useRef(null);
  const prefetchKeyRef = useRef('');
  const prefetchAbortRef = useRef(null);
  const overlapUntilRef = useRef(0);
  const setAudioEl0 = useCallback((el) => { audioElsRef.current[0] = el; if (activeAudioIdxRef.current === 0) audioRef.current = el; }, []);
  const setAudioEl1 = useCallback((el) => { audioElsRef.current[1] = el; if (activeAudioIdxRef.current === 1) audioRef.current = el; }, []);
  /** URL realmente atribuída ao elemento — usada para descartar erros antigos. */
  const srcRef = useRef('');
  /** Faixa cuja reprodução já foi contabilizada nesta sessão de execução. */
  const countedPlayRef = useRef(null);
  // Contagem REAL de plays: id embutido -> id do banco (álbum+ordem),
  // preenchido ao buscar /api/tracks; exibição vem do banco.
  const dbTrackIdRef = useRef(new Map());
  const playsLoadedRef = useRef(false);
  /** Duração real do MP3 carregado (pode divergir da duração cadastrada). */
  const [audioDurationSec, setAudioDurationSec] = useState(null);
  // Streaming autorizado (Fase 3): com sessão e API no ar, o áudio sai de
  // /api/stream/:id (URL assinada do R2 via 302 — prévia ou faixa completa
  // conforme a matriz de acesso validada NO SERVIDOR). Se essa origem falhar
  // (sem direito, prévia ausente, rede), volta para a URL pública — o catálogo
  // aberto atual permanece como base, sem regressão para o visitante.
  const [streamBlocked, setStreamBlocked] = useState(false);
  const audioSrcMode = apiStatus === 'ok' && authUser ? 'stream' : 'public';
  useEffect(() => {
    setStreamBlocked(false);
  }, [currentTrackId, audioSrcMode]);

  const currentTrack = tracks.find((t) => t.id === currentTrackId) || null;
  const isRealAudio = Boolean(currentTrack?.audioUrl) && !audioFailed;

  // ---- Identidade do usuário ----
  // API no ar: a sessão do servidor é a única verdade (papel e assinatura
  // vêm de /api/me — o navegador nunca decide autorização). API fora do ar:
  // mantém o acesso administrativo de demonstração das Fases 1-2.
  const legacyUserIsAdmin =
    Boolean(legacyUser) &&
    String(legacyUser?.email || '').trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const apiOn = apiStatus === 'ok';
  const isAdminUser = apiOn ? authUser?.role === 'admin' : legacyUserIsAdmin;
  const currentUser = apiOn
    ? authUser
      ? {
          email: authUser.email,
          name: authUser.name || String(authUser.email || '').split('@')[0],
          role: authUser.role,
        }
      : null
    : legacyUser && legacyUserIsAdmin
      ? legacyUser
      : null;
  const isLogged = Boolean(currentUser);

  useEffect(() => {
    if (!apiOn || playsLoadedRef.current) return;
    playsLoadedRef.current = true;
    api.catalogTracks()
      .then((rows) => {
        const norm = (v) => String(v || '').trim().toLowerCase();
        const byAlbumOrder = new Map(rows.map((r) => [`${norm(r.album)}|${Number(r.track_order)}`, r]));
        setTracks((prev) => prev.map((t) => {
          const row = byAlbumOrder.get(`${norm(t.album)}|${Number(t.order)}`);
          if (!row) return t;
          dbTrackIdRef.current.set(t.id, Number(row.id));
          return { ...t, plays: Number(row.plays) || 0 };
        }));
      })
      .catch(() => { playsLoadedRef.current = false; });
  }, [apiOn, setTracks]);

  // ---- Rádio Joseph Matthos (v2.6.0) ----
  // Sessão efêmera (não persistida): sequência embaralhada de TODAS as
  // faixas publicadas com áudio. Com API, a sequência vem do SERVIDOR
  // (GET /api/radio, Fisher-Yates) e o acesso é exclusivo de assinantes
  // ativos — decisão 100% do servidor (seção 21). Sem API, roda em modo
  // demonstração sobre o catálogo embutido (mesma honestidade do resto
  // do modo local). Cada toque segue autorizado por /api/stream/:id.
  const [radio, setRadio] = useState(RADIO_IDLE);
  const radioRef = useRef(radio);
  radioRef.current = radio;

  const subscriptionActive =
    apiOn && authUser?.subscription
      ? new Date(authUser.subscription.expires_at) > new Date()
      : false;
  const isPremiumUser = apiOn ? subscriptionActive || isAdminUser : false;
  // Regra do dono (2026-12-29): quem não é assinante ouve só 30s de cada
  // música gratuitamente. Admin e assinante ativo ouvem a faixa completa.
  const PREVIEW_SECONDS = 30;
  const [rentTrack, setRentTrack] = useState(null);
  const [rentScope, setRentScope] = useState('track');
  const openRent = (track, scope = 'track') => { setRentScope(scope); setRentTrack(track); };
  const [rentBusy, setRentBusy] = useState(false);
  const [rentedTrackIds, setRentedTrackIds] = useState(() => new Set());
  const previewOnly = !isPremiumUser && !(!apiOn && isAdminUser) && !rentedTrackIds.has(currentTrackId);
  const previewToastRef = useRef(null);
  useEffect(() => {
    if (!apiOn || !authUser) { setRentedTrackIds(new Set()); return; }
    api.myRentals()
      .then((r) => setRentedTrackIds(new Set((Array.isArray(r) ? r : r?.rentals || []).filter((x) => x.ativo).map((x) => Number(x.track_id)))))
      .catch(() => {});
  }, [apiOn, authUser]);

  // Trava do modo de demonstração: sessão salva que não seja do administrador
  // é descartada (só no modo local — com API quem decide é o servidor).
  useEffect(() => {
    if (apiStatus !== 'off') return;
    if (legacyUser && !legacyUserIsAdmin) {
      setLegacyUser(null);
      if (page === 'admin') setPage('home');
    }
  }, [apiStatus, legacyUser, legacyUserIsAdmin, setLegacyUser, page, setPage]);

  const albumCoverByTitle = useMemo(() => {
    const map = {};
    albums.forEach((album) => {
      map[album.title] = album.cover || null;
    });
    return map;
  }, [albums]);

  const coverFor = useCallback(
    (track) => track.coverUrl || albumCoverByTitle[track.album] || null,
    [albumCoverByTitle]
  );

  /** Faixa atual com a capa resolvida — alimenta o PlayerBar e a Media Session. */
  const playerTrack = currentTrack
    ? { ...currentTrack, coverUrl: coverFor(currentTrack) }
    : null;

  /**
   * Duração total exibida pelo player: quando o MP3 real carrega, usa a
   * duração do próprio arquivo (a cadastrada pode divergir do arquivo);
   * sem áudio real, usa a duração cadastrada no catálogo.
   */
  const totalSec = isRealAudio && audioDurationSec
    ? Math.max(1, Math.round(audioDurationSec))
    : parseDuration(currentTrack?.duration ?? 0);

  // Fila: faixas publicadas ordenadas por álbum e ordem no álbum.
  // Faixas de álbuns ocultados pelo admin também ficam de fora (15.1):
  // o relacionamento é por albumId, com fallback ao título para dados antigos.
  const playableQueue = useMemo(() => {
    const albumIndex = {};
    const hiddenAlbumIds = new Set();
    const hiddenAlbumTitles = new Set();
    albums.forEach((album, index) => {
      albumIndex[album.title] = index;
      if (album.published === false) {
        hiddenAlbumIds.add(album.id);
        hiddenAlbumTitles.add(album.title);
      }
    });
    const albumVisible = (t) =>
      t.albumId == null ? !hiddenAlbumTitles.has(t.album) : !hiddenAlbumIds.has(t.albumId);
    return [...tracks]
      .filter((t) => t.published !== false)
      .filter(albumVisible)
      .sort((a, b) => {
        const ia = albumIndex[a.album] ?? 999;
        const ib = albumIndex[b.album] ?? 999;
        if (ia !== ib) return ia - ib;
        return (a.order ?? 0) - (b.order ?? 0);
      });
  }, [tracks, albums]);

  /** Total da rotação da rádio: faixas publicadas e visíveis COM áudio.
   *  (fica aqui porque depende do playableQueue, definido acima). */
  const radioCatalogTotal = useMemo(
    () => playableQueue.filter((t) => t.audioUrl).length,
    [playableQueue]
  );

  /** Fila efetiva quando uma PLAYLIST está em reprodução (v2.7.0): resolve os
   *  ids na ordem salva, descartando ids inválidos. Rádio > playlist > fila
   *  geral — uma ativa substitui a anterior (exclusividade de contexto). */
  const playlistQueue = useMemo(() => {
    if (!playingPlaylist) return null;
    const resolved = (playingPlaylist.trackIds || [])
      .map((id) => tracks.find((t) => t.id === id))
      .filter((t) => t && t.published !== false);
    return resolved.length ? { ...playingPlaylist, tracks: resolved } : null;
  }, [playingPlaylist, tracks]);
  const playlistQueueRef = useRef(playlistQueue);
  playlistQueueRef.current = playlistQueue;

  /** Toca uma faixa: define a atual, reinicia o tempo e prepara a contagem.
   *  O play só é contabilizado após MIN_PLAY_SEC de execução (efeito abaixo). */
  const playTrack = useCallback(
    (track) => {
      if (!track) return;
      lastEndedRef.current = { id: null, at: 0 };
      // Troca gapless: se o elemento reserva já tem esta faixa carregada,
      // ele começa a tocar agora (síncrono, ainda no evento de fim/clique)
      // e só então o antigo pausa — nunca há silêncio entre as faixas.
      const standbyIdx = 1 - activeAudioIdxRef.current;
      const standby = audioElsRef.current[standbyIdx];
      let swapped = false;
      if (standby && standbyTrackIdRef.current === track.id && standby.readyState >= 2 && track.audioUrl) {
        const old = audioRef.current;
        try {
          standby.volume = old ? old.volume : 0.8;
          standby.currentTime = 0;
          const req = standby.play();
          if (req) req.catch(() => {});
          activeAudioIdxRef.current = standbyIdx;
          audioRef.current = standby;
          srcRef.current = standbyUrlRef.current;
          const swappedUrl = standbyUrlRef.current;
          standbyTrackIdRef.current = null;
          standbyUrlRef.current = '';
          activeBlobTrackIdRef.current = swappedUrl.startsWith('blob:') ? track.id : null;
          swapped = true;
          if (old && old !== standby && !old.paused && !old.ended) {
            overlapUntilRef.current = Date.now() + 550;
            const fading = old;
            setTimeout(() => { try { fading.pause(); } catch { /* ok */ } }, 550);
          } else if (old && old !== standby) old.pause();
        } catch { /* cai no caminho normal abaixo */ }
      }
      if (!swapped) activeBlobTrackIdRef.current = null;
      setCurrentTrackId(track.id);
      setPositionSec(0);
      setIsPlaying(true);
      // Reinicia o elemento ao reexecutar a mesma faixa (senão, quando o MP3
      // anterior terminou, o play() recomeçaria do fim e pularia de faixa).
      const audio = audioRef.current;
      if (audio && !swapped) {
        try {
          audio.currentTime = 0;
        } catch {
          /* metadados ainda não carregados */
        }
      }
      countedPlayRef.current = null;
    },
    []
  );


  const playTrackById = useCallback(
    (id) => {
      const track = tracks.find((t) => t.id === id);
      if (track) playTrack(track);
    },
    [tracks, playTrack]
  );

/** Seleção na fila do player: mantém a posição da rádio coerente. */
  const selectFromQueue = useCallback(
    (id) => {
      const r = radioRef.current;
      if (r.active) {
        const pos = r.queue.indexOf(id);
        if (pos !== -1) setRadio((prev) => ({ ...prev, pos }));
      }
      playTrackById(id);
    },
[playTrackById]
  );

  const handleSeek = useCallback(
    (rawSec) => {
      const audioEl = audioRef.current;
      const cap =
        audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0
          ? audioEl.duration
          : parseDuration(currentTrack?.duration ?? 0) || Infinity;
      const limit = previewOnly ? Math.min(cap, PREVIEW_SECONDS) : cap;
      const sec = Number.isFinite(Number(rawSec))
        ? Math.min(Math.max(0, Number(rawSec)), limit)
        : 0;
      setPositionSec(sec);
      const audio = audioRef.current;
      if (audio && currentTrack?.audioUrl && !audioFailed) {
        try {
          audio.currentTime = sec;
        } catch {
          /* áudio ainda não carregado */
        }
      }
    },
    [currentTrack, audioFailed, previewOnly]
  );

  /** Avança para a próxima faixa (com shuffle/repeat); auto=true encerra ao fim da fila.
   *  Prioridade de fila: RÁDIO (rotação embaralhada sem repetição) → PLAYLIST
   *  (ordem salva pelo usuário) → fila geral do catálogo. */
  const goToNext = useCallback(
    (auto = false) => {
      const r = radioRef.current;
      if (r.active) {
        const nextPos = r.pos + 1;
        if (nextPos < r.queue.length) {
          setRadio((prev) => ({ ...prev, pos: nextPos }));
          playTrackById(r.queue[nextPos]);
          return;
        }
        if (!r.queue.length) {
          setIsPlaying(false);
          return;
        }
        const fresh = shuffleIds(r.queue);
        setRadio((prev) => ({ ...prev, queue: fresh, pos: 0 }));
        playTrackById(fresh[0]);
        return;
      }
      const pq = playlistQueueRef.current;
      const current = playableQueue.find((t) => t.id === currentTrackId);
      const albumQueue = current ? playableQueue.filter((t) => t.album === current.album) : [];
      const queue = pq ? pq.tracks : albumQueue.length ? albumQueue : playableQueue;
      if (!queue.length) {
        setIsPlaying(false);
        return;
      }
      const idx = queue.findIndex((t) => t.id === currentTrackId);
      if (shuffle && queue.length > 1) {
        let nextId = currentTrackId;
        while (nextId === currentTrackId) {
          nextId = queue[Math.floor(Math.random() * queue.length)].id;
        }
        playTrackById(nextId);
        return;
      }
      const isLast = idx === -1 || idx === queue.length - 1;
      if (!isLast) {
        playTrackById(queue[idx + 1].id);
        return;
      }
      if (repeatMode === 'all') {
        playTrackById(queue[0].id);
        return;
      }
      if (auto) {
        setIsPlaying(false);
        setPositionSec(0);
      }
    },
    [playableQueue, currentTrackId, shuffle, repeatMode, playTrackById]
  );

  const goToPrev = useCallback(() => {
    // Rádio ativa: volta na rotação (antes do início, nova sequência e vai
    // para a última faixa — a rotação nunca para).
    const r = radioRef.current;
    if (r.active) {
      const prevPos = r.pos - 1;
      if (prevPos >= 0) {
        setRadio((prev) => ({ ...prev, pos: prevPos }));
        playTrackById(r.queue[prevPos]);
      } else if (r.queue.length) {
        const fresh = shuffleIds(r.queue);
        setRadio((prev) => ({ ...prev, queue: fresh, pos: fresh.length - 1 }));
        playTrackById(fresh[fresh.length - 1]);
      }
      return;
    }
    // Comportamento padrão de players: mais de 3s, volta ao início da faixa.
    if (positionSec > 3) {
      handleSeek(0);
      return;
    }
    const pq = playlistQueueRef.current;
    const cur = playableQueue.find((t) => t.id === currentTrackId);
    const albumQ = cur ? playableQueue.filter((t) => t.album === cur.album) : [];
    const queue = pq ? pq.tracks : albumQ.length ? albumQ : playableQueue;
    if (!queue.length) return;
    const idx = queue.findIndex((t) => t.id === currentTrackId);
    if (idx <= 0) playTrackById(queue[queue.length - 1].id);
    else playTrackById(queue[idx - 1].id);
  }, [positionSec, handleSeek, playableQueue, currentTrackId, playTrackById]);

  // ---- Controles da rádio (v2.6.0) ----
  /** Inicia a rádio: sequência do SERVIDOR (assinante) ou demonstração local.
   *  403 PREMIUM_REQUIRED → estado 'denied' (a página mostra a oferta de planos). */
  const radioStartingRef = useRef(false);
  const startRadio = useCallback(async () => {
    // Regra do dono: rádio só para assinantes e o administrador.
    if (!isPremiumUser && !(!apiOn && isAdminUser)) {
      setRadio({ ...RADIO_IDLE, denied: true });
      showToast('A Rádio Joseph Matthos é exclusiva para assinantes.', 'info');
      return;
    }
    if (radioStartingRef.current) return; // clique duplo não dispara 2 sequências
    radioStartingRef.current = true;
    try {
    setPlayingPlaylist(null); // rádio e playlist não dividem a mesma fila
    setRadio((prev) => ({ ...prev, loading: true, error: null, denied: false }));
    let ids = null;
    let demo = false;
    if (apiOn) {
      // Antes de buscar a rotação, o admin sincroniza o catálogo com o
      // banco (publica/preenche áudio do que falta) — assim álbum novo
      // entra na rádio sem depender de recarregar a página.
      if (isAdminUser) {
        try {
          const payloadSync = INITIAL_TRACKS.filter((t) => t.audioUrl).map((t) => ({
            id: t.id, title: t.title, album: t.album, order: t.order,
            durationSeconds: parseDuration(t.duration),
            audioKey: String(t.audioUrl).split('/premium/')[1] || '',
          })).filter((t) => t.audioKey);
          const r = await api.adminSyncAudioKeys(payloadSync);
          if (r?.updated) showToast(`Servidor sincronizado: ${r.updated} faixas atualizadas no banco.`);
        } catch (err) { showToast(`Sincronização com o banco falhou: ${err?.message || 'erro desconhecido'}`, 'error'); }
      }
      try {
        const payload = await api.radio();
        ids = (payload?.ids ?? []).map(Number);
      } catch (err) {
        if (err instanceof ApiError && err.status === 403) {
          setRadio({ ...RADIO_IDLE, denied: true });
          showToast('A rádio é exclusiva para assinantes com plano ativo.', 'info');
          return;
        }
        if (err instanceof ApiError && err.status === 401) {
          setAuthUser(null);
          favSyncedForRef.current = null;
          setRadio({ ...RADIO_IDLE, denied: true });
          showToast('Sua sessão expirou — entre novamente para ouvir a rádio.', 'info');
          return;
        }
        if (err instanceof ApiUnavailableError) {
          // API caiu agora → híbrido: demonstração local, sem regressão.
          demo = true;
        } else {
          // Erro HTTP do servidor (500 etc.) não vira demonstração: isso
          // furaria a exclusividade premium sem o servidor autorizar.
          setRadio((prev) => ({
            ...prev,
            loading: false,
            error: 'Não foi possível iniciar a rádio agora. Tente novamente.',
          }));
          return;
        }
      }
    } else {
      demo = true;
    }
    if (demo && (!ids || !ids.length)) {
      ids = playableQueue.filter((t) => t.audioUrl).map((t) => t.id);
    }
    // Interseção com a fila visível (publicadas, álbum visível, com áudio),
    // sem duplicatas — proteção contra drift servidor × catálogo local.
    const visibleIds = new Set(playableQueue.filter((t) => t.audioUrl).map((t) => t.id));
    let mapped = ids || [];
    // IDs do banco podem diferir dos do catálogo (álbum novo): traduz
    // banco -> catálogo por álbum + ordem antes de conferir a fila.
    if (apiOn && mapped.some((id) => !visibleIds.has(id))) {
      try {
        const apiTracks = await api.catalogTracks();
        const norm = (v) => String(v || '').trim().toLowerCase();
        const localByAlbumOrder = new Map(
          playableQueue.map((t) => [`${norm(t.album)}|${Number(t.order)}`, t.id])
        );
        const dbToLocal = new Map(
          apiTracks.map((t) => [Number(t.id), localByAlbumOrder.get(`${norm(t.album)}|${Number(t.track_order)}`)])
        );
        mapped = mapped.map((id) => (visibleIds.has(id) ? id : dbToLocal.get(id))).filter(Boolean);
      } catch { /* segue com os ids que já casam */ }
    }
    const valid = Array.from(new Set(mapped.filter((id) => visibleIds.has(id))));
    if (!valid.length) {
      setRadio((prev) => ({
        ...prev,
        loading: false,
        error: 'Nenhuma faixa com áudio disponível neste momento.',
      }));
      return;
    }
    const queue = shuffleIds(valid);
    setRadio({ active: true, demo, queue, pos: 0, loading: false, error: null, denied: false });
    playTrackById(queue[0]);
    setIsPlaying(true);
    } finally {
      radioStartingRef.current = false;
    }
  }, [apiOn, playableQueue, playTrackById, showToast, isPremiumUser, isAdminUser]);

  /** Encerra a rádio; a faixa atual segue no player normal. */
  const stopRadio = useCallback(() => {
    setRadio(RADIO_IDLE);
    showToast('Você saiu da rádio.', 'info');
  }, [showToast]);

  /** Nova sequência: reembaralha a rotação inteira e toca a primeira. */
  const reshuffleRadio = useCallback(() => {
    const r = radioRef.current;
    if (!r.queue.length) return;
    const fresh = shuffleIds(r.queue);
    setRadio((prev) => ({ ...prev, queue: fresh, pos: 0 }));
    playTrackById(fresh[0]);
    setIsPlaying(true);
  }, [playTrackById]);

  /** Play/pause da rádio: se não há faixa no ar (ex.: fim manual), retoma. */
  const toggleRadioPlayback = useCallback(() => {
    if (radioRef.current.active && currentTrackId) {
      setIsPlaying((p) => !p);
    } else {
      startRadio();
    }
  }, [currentTrackId, startRadio]);

  /** Próximas da rotação (5) com metadados locais para a lista da página. */
  const upcomingRadio = useMemo(() => {
    if (!radio.active) return [];
    return radio.queue
      .slice(radio.pos + 1)
      .map((id, i) => {
        const t = tracks.find((x) => x.id === id);
        if (!t) return null;
        return { id, n: radio.pos + 2 + i, title: t.title, album: t.album, cover: coverFor(t) };
      })
      .filter(Boolean);
  }, [radio, tracks, coverFor]);

  /** Fim da faixa: na rádio segue a rotação; com repetição 'one' recomeça a
   *  própria faixa; senão segue a fila normal. */
  const handleEnded = useCallback(() => {
    // timeupdate antecipado + evento ended podem disparar juntos: um só avanço.
    const now = Date.now();
    if (lastEndedRef.current.id === currentTrackId && now - lastEndedRef.current.at < 1500) return;
    lastEndedRef.current = { id: currentTrackId, at: now };
    if (radioRef.current.active) {
      goToNext(true);
      return;
    }
    if (repeatMode === 'one' && currentTrackId) {
      if (standbyTrackIdRef.current === currentTrackId && currentTrack) {
        playTrack(currentTrack);
        return;
      }
      // Áudio real: reinicia o elemento diretamente — o efeito de controle não
      // roda de novo porque nem isPlaying nem currentTrackId mudaram.
      const audio = audioRef.current;
      if (currentTrack?.audioUrl && audio) {
        try {
          audio.currentTime = 0;
          const req = audio.play();
          if (req) req.catch(() => setAudioFailed(true));
        } catch {
          /* elemento indisponível */
        }
      }
      countedPlayRef.current = null;
      setPositionSec(0);
      setIsPlaying(true);
      return;
    }
    goToNext(true);
  }, [repeatMode, currentTrackId, currentTrack, goToNext, playTrack]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = setInterval(() => {
      const audio = audioRef.current;
      if (audio && audio.ended && !audio.paused === false) handleEnded();
      else if (audio && audio.ended) handleEnded();
    }, 2000);
    const onVisible = () => {
      const audio = audioRef.current;
      if (audio && audio.ended) handleEnded();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [isPlaying, handleEnded]);

  // Nova sessão de reprodução ao trocar de faixa (permite contar de novo).
  useEffect(() => {
    countedPlayRef.current = null;
  }, [currentTrackId]);

  // Contagem de reprodução válida: só depois de MIN_PLAY_SEC de execução
  // contínua (áudio real ou simulado) — clicar e trocar em 2s não conta.
  useEffect(() => {
    if (!currentTrackId || !isPlaying) return;
    if (countedPlayRef.current === currentTrackId) return;
    if (positionSec >= MIN_PLAY_SEC) {
      countedPlayRef.current = currentTrackId;
      setTracks((prev) =>
        prev.map((t) => (t.id === currentTrackId ? { ...t, plays: (t.plays || 0) + 1 } : t))
      );
      // Contagem real: registra no banco com o ID traduzido (álbum+ordem);
      // a exibição já subiu +1 acima e recarrega do banco no próximo acesso.
      if (apiOn) {
        const dbId = dbTrackIdRef.current.get(currentTrackId);
        if (dbId) api.reportPlay(dbId).catch(() => {});
        else {
          api.catalogTracks().then((rows) => {
            const norm = (v) => String(v || '').trim().toLowerCase();
            const cur = tracks.find((t) => t.id === currentTrackId);
            const row = cur && rows.find((r) => norm(r.album) === norm(cur.album) && Number(r.track_order) === Number(cur.order));
            if (row) { dbTrackIdRef.current.set(currentTrackId, Number(row.id)); return api.reportPlay(Number(row.id)); }
          }).catch(() => {});
        }
      }
    }
  }, [positionSec, currentTrackId, isPlaying, setTracks, apiOn]);

  // Controle do áudio real: define a fonte e sincroniza play/pause num
  // único efeito (antes play() rodava antes do src ser trocado e o
  // AbortError da troca era tratado como falha de carregamento).
  // Erros assíncronos de faixas anteriores (404 etc.) são descartados
  // pelo srcRef — o usuário pode trocar de faixa antes do erro chegar.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return undefined;
    const publicUrl = currentTrack.audioUrl || '';
    const useStream = audioSrcMode === 'stream' && publicUrl !== '' && !streamBlocked;
    const url = useStream ? api.streamUrl(currentTrack.id) : publicUrl;
    const blobActive = srcRef.current.startsWith('blob:') && activeBlobTrackIdRef.current === currentTrack.id;
    if (!blobActive && srcRef.current !== url) {
      srcRef.current = url;
      setAudioFailed(false);
      setAudioDurationSec(null);
      if (url) audio.src = url;
      else audio.removeAttribute('src');
    }
    if ((!url && !blobActive) || audioFailed) return undefined;
    if (isPlaying) {
      const req = audio.play();
      if (req) {
        req.catch((err) => {
          // AbortError: a troca de faixa interrompeu o play() — não é falha.
          if (err?.name === 'AbortError' || srcRef.current !== url) return;
          // Stream autorizado falhou → URL pública silenciosamente (o
          // onError faz o mesmo); erro só se a pública também falhar.
          if (useStream) { setStreamBlocked(true); return; }
          setAudioFailed(true);
          showToast('Falha ao reproduzir o áudio — faixa em modo simulado.', 'error');
        });
      }
    } else {
      audio.pause();
    }
    return undefined;
  }, [isPlaying, currentTrackId, audioFailed, currentTrack, audioSrcMode, streamBlocked, showToast]);

  // Pré-carrega a próxima faixa no elemento reserva (gapless). Mesma fila
  // do goToNext: rádio > playlist > álbum; shuffle não tem próxima fixa.
  useEffect(() => {
    const standby = audioElsRef.current[1 - activeAudioIdxRef.current];
    if (!standby || !currentTrack || previewOnly) return undefined;
    let next = null;
    if (radio.active) {
      const id = radio.queue[radio.pos + 1];
      next = tracks.find((t) => t.id === id) || null;
    } else if (repeatMode === 'one') {
      next = currentTrack;
    } else if (!shuffle) {
      const pq = playlistQueue;
      const albumQueue = playableQueue.filter((t) => t.album === currentTrack.album);
      const queue = pq ? pq.tracks : albumQueue.length ? albumQueue : playableQueue;
      const idx = queue.findIndex((t) => t.id === currentTrackId);
      next = idx >= 0 && idx < queue.length - 1 ? queue[idx + 1] : repeatMode === 'all' && queue.length ? queue[0] : null;
    }
    nextTrackRef.current = next?.audioUrl ? next : null;
    if (!next?.audioUrl) { standbyTrackIdRef.current = null; return undefined; }
    const url = audioSrcMode === 'stream' && !streamBlocked ? api.streamUrl(next.id) : next.audioUrl;
    const waitOverlap = overlapUntilRef.current - Date.now();
    if (waitOverlap > 0 && standbyTrackIdRef.current !== next.id) {
      const timer = setTimeout(() => {
        const el = audioElsRef.current[1 - activeAudioIdxRef.current];
        if (!el || standbyTrackIdRef.current === next.id) return;
        standbyTrackIdRef.current = next.id;
        standbyUrlRef.current = url;
        try { el.pause(); el.src = url; el.load(); } catch { /* ok */ }
      }, waitOverlap + 50);
      return () => clearTimeout(timer);
    }
    if (standbyTrackIdRef.current !== next.id || (standbyUrlRef.current !== url && !standbyUrlRef.current.startsWith('blob:'))) {
      standbyTrackIdRef.current = next.id;
      standbyUrlRef.current = url;
      try { standby.pause(); standby.src = url; standby.load(); } catch { /* reserva indisponível */ }
    }
    return undefined;
  }, [currentTrack, currentTrackId, radio, playlistQueue, playableQueue, tracks, shuffle, repeatMode, previewOnly, audioSrcMode, streamBlocked]);

  // Pré-busca da próxima faixa inteira para a memória (blob), a partir da
  // metade da atual. Prévia de 30s não pré-busca. Falha (CORS/rede) mantém
  // o pré-carregamento direto no reserva como reserva.
  useEffect(() => {
    if (!isPlaying || previewOnly || !currentTrack) return undefined;
    const dur = audioDurationSec || parseDuration(currentTrack.duration ?? 0);
    if (!dur || positionSec < dur / 2) return undefined;
    const next = nextTrackRef.current;
    if (!next?.audioUrl) return undefined;
    const key = `${currentTrackId}->${next.id}`;
    if (prefetchKeyRef.current === key) return undefined;
    prefetchKeyRef.current = key;
    const url = audioSrcMode === 'stream' && !streamBlocked ? api.streamUrl(next.id) : next.audioUrl;
    const ctrl = new AbortController();
    prefetchAbortRef.current?.abort();
    prefetchAbortRef.current = ctrl;
    fetch(url, { credentials: 'include', signal: ctrl.signal })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })
      .then((blob) => {
        if (ctrl.signal.aborted || standbyTrackIdRef.current !== next.id) return;
        const standby = audioElsRef.current[1 - activeAudioIdxRef.current];
        if (!standby || !standby.paused) return;
        const blobUrl = URL.createObjectURL(blob);
        const oldBlob = standbyBlobRef.current;
        standbyBlobRef.current = { trackId: next.id, blobUrl };
        standbyUrlRef.current = blobUrl;
        try { standby.src = blobUrl; standby.load(); } catch { /* mantém direto */ }
        if (oldBlob.blobUrl && oldBlob.blobUrl !== blobUrl && activeBlobTrackIdRef.current !== oldBlob.trackId) {
          setTimeout(() => URL.revokeObjectURL(oldBlob.blobUrl), 1000);
        }
      })
      .catch(() => { /* sem blob: reserva direto continua valendo */ });
    return undefined;
  }, [positionSec, isPlaying, previewOnly, currentTrack, currentTrackId, audioDurationSec, audioSrcMode, streamBlocked]);

  // Media Session: continua tocando com a tela apagada/em descanso e
  // mostra controles (play/pause/próxima/anterior) na tela bloqueada e
  // na central de mídia do Android/Windows/macOS.
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return undefined;
    const album = albums.find((a) => a.title === currentTrack.album);
    try {
      const artist = siteConfig.artistName || 'Joseph Matthos';
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        // Álbum junto do artista: a tela bloqueada do Android mostra
        // título + artista; assim o álbum aparece sempre.
        artist: currentTrack.album ? `${artist} • ${currentTrack.album}` : artist,
        album: currentTrack.album || '',
        artwork: album?.cover
          ? [{
              // Capas originais são 3000x3000 e o Chrome rejeita na tela
              // bloqueada (caía no avatar). Redimensiona para 512.
              src: `https://wsrv.nl/?url=${encodeURIComponent(album.cover)}&w=512&h=512&fit=cover&output=jpg`,
              sizes: '512x512',
              type: 'image/jpeg',
            }]
          : [],
      });
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      try { navigator.mediaSession.setPositionState({ duration: Math.max(1, totalSec || 1), playbackRate: 1, position: Math.min(positionSec || 0, Math.max(1, totalSec || 1)) }); } catch {}
      navigator.mediaSession.setActionHandler('play', () => { setIsPlaying(true); audioRef.current?.play?.().catch(()=>{}); });
      navigator.mediaSession.setActionHandler('pause', () => { setIsPlaying(false); audioRef.current?.pause?.(); });
      navigator.mediaSession.setActionHandler('nexttrack', () => goToNext(false));
      navigator.mediaSession.setActionHandler('previoustrack', () => goToPrev());
      navigator.mediaSession.setActionHandler('seekto', (d) => {
        if (Number.isFinite(d.seekTime)) handleSeek(d.seekTime);
      });
      // Botões extras da tela bloqueada (ícones são do sistema):
      // voltar 10s = ordem aleatória liga/desliga; avançar 10s = repetir;
      // parar = fechar o player.
      navigator.mediaSession.setActionHandler('seekbackward', () => {
        setShuffle((v) => !v);
      });
      navigator.mediaSession.setActionHandler('seekforward', () => {
        setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'));
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        audioElsRef.current.forEach((el) => { if (el) { try { el.pause(); } catch { /* já descartado */ } } });
        setCurrentTrackId(null);
        setIsPlaying(false);
        setPositionSec(0);
        if ('mediaSession' in navigator) {
          navigator.mediaSession.metadata = null;
          navigator.mediaSession.playbackState = 'none';
        }
      });
    } catch { /* navegador sem suporte completo */ }
    return undefined;
  }, [currentTrack, isPlaying, albums, siteConfig.artistName, goToNext, goToPrev, handleSeek, coverFor]);

  // Volume sincronizado com o elemento de áudio.
  useEffect(() => {
    const safe = Number.isFinite(Number(volume)) ? Math.min(1, Math.max(0, Number(volume))) : 0.8;
    audioElsRef.current.forEach((el) => { if (el) el.volume = muted ? 0 : safe; });
  }, [volume, muted]);

  // Modo simulado: o tempo avança 1s por segundo (sem arquivo de áudio).
  useEffect(() => {
    if (!isPlaying || !currentTrack || isRealAudio) return undefined;
    const timer = setInterval(() => setPositionSec((pos) => {
      const next = pos + 1;
      if (previewOnly && next >= PREVIEW_SECONDS) {
        setIsPlaying(false);
        showToast('Prévia de 30s encerrada — assine para ouvir a música completa.', 'info');
        return PREVIEW_SECONDS;
      }
      return next;
    }), 1000);
    return () => clearInterval(timer);
  }, [isPlaying, currentTrackId, isRealAudio]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fim da faixa (simulada): encadeia a próxima conforme repeat/shuffle.
  // No modo de áudio real quem detecta o fim é o evento "ended" do elemento —
  // a duração cadastrada pode ser menor que a do arquivo e pularia antes da hora.
  useEffect(() => {
    if (!currentTrack || !isPlaying || isRealAudio) return;
    const dur = parseDuration(currentTrack.duration);
    // Duração zerada/inválida não encadeia instantaneamente (evita cascata).
    if (dur <= 0) return;
    if (positionSec >= dur) handleEnded();
  }, [positionSec, currentTrackId, isPlaying, isRealAudio, handleEnded]); // eslint-disable-line react-hooks/exhaustive-deps

  const closePlayer = () => {
    // Pausa direto no elemento: ao limpar a faixa atual o efeito de áudio
    // sai antes de chamar pause() e o som continuaria tocando escondido.
    audioElsRef.current.forEach((el) => {
      if (el) { try { el.pause(); } catch { /* elemento já descartado */ } }
    });
    setCurrentTrackId(null);
    setIsPlaying(false);
    setPositionSec(0);
    setRadio((prev) => ({ ...prev, active: false }));
    setPlayingPlaylist(null);
    setAudioFailed(false);
    setAudioDurationSec(null);
  };


  const handleToggleMute = () => setMuted((m) => !m);
  const handleVolumeChange = (value) => {
    const v = Math.min(1, Math.max(0, Number(value) || 0));
    setVolume(v);
    if (v > 0) setMuted(false);
  };

  // Login local de demonstração (só sem API): guarda o e-mail do dono.
  const handleLogin = (email) => {
    setLegacyUser({ email: String(email || '').trim().toLowerCase(), name: 'Emerson Mattos', role: 'admin' });
    setPage('admin');
  };

  // Login real (Better Auth/Google): confirma a sessão no servidor antes
  // de navegar — sem sessão confirmada, fica no login com aviso.
  const handleAuthSuccess = async () => {
    const me = await refreshMe();
    if (!me) {
      showToast('Não foi possível confirmar a sessão. Tente entrar novamente.', 'error');
      return;
    }
    setPage(me.role === 'admin' ? 'admin' : 'account');
  };

  const handleLogout = async () => {
    authGenRef.current += 1;
    if (apiOn) {
      try { await api.signOut(); } catch { /* sessão já encerrada */ }
    }
    setAuthUser(null);
    setLegacyUser(null);
    setRentedTrackIds(new Set());
    favSyncedForRef.current = null;
    setPage('home');
    showToast('Você saiu da conta.', 'info');
  };

  // ---- Favoritos ----
  // Cópia corrente para os efeitos (sincronização lê o valor mais recente).
  const favoritesRef = useRef(favorites);
  favoritesRef.current = favorites;
  /** Usuário já sincronizado nesta sessão (evita re-merge a cada render). */
  const favSyncedForRef = useRef(null);

  const toggleFavorite = (id) => {
    const has = favoritesRef.current.includes(id);
    setFavorites((prev) => (has ? prev.filter((f) => f !== id) : [...new Set([...prev, id])]));
    showToast(has ? 'Removido dos favoritos.' : 'Adicionado aos favoritos!', has ? 'info' : 'success');
    // Persistência real no banco quando há sessão (Fase 3). A cópia local
    // segue como base: offline, o favorito continua funcionando neste
    // navegador e sincroniza na próxima vez que entrar.
    if (apiOn && authUser) {
      const req = has ? api.removeFavorite(id) : api.addFavorite(id);
      req.catch((err) => {
        if (err instanceof ApiUnavailableError) {
          showToast('API indisponível — favorito salvo apenas neste navegador.', 'info');
        } else if (err instanceof ApiError && err.status === 401) {
          setAuthUser(null);
          favSyncedForRef.current = null;
          showToast('Sua sessão expirou — favorito mantido neste navegador. Entre novamente para sincronizar.', 'info');
        } else {
          showToast('Favorito salvo localmente — sincronização com a conta falhou.', 'info');
        }
      });
    }
  };

  // Sincronização ao entrar (Fase 3): une o que estava no navegador com o que
  // está no banco e envia os itens só-locais para a API (união — nada é
  // apagado em silêncio; remoções são explícitas pelo próprio usuário).
  useEffect(() => {
    if (!apiOn || !authUser?.id) {
      favSyncedForRef.current = null;
      return;
    }
    if (favSyncedForRef.current === authUser.id) return;
    favSyncedForRef.current = authUser.id;
    const syncUserId = authUser.id;
    (async () => {
      try {
        const serverIds = await api.favorites();
        if (authUserRef.current?.id !== syncUserId) return; // trocou de conta no meio
        const local = (favoritesRef.current || []).map(Number);
        const union = Array.from(new Set([...serverIds, ...local]));
        const onlyLocal = local.filter((id) => !serverIds.includes(id));
        setFavorites(union);
        for (const id of onlyLocal) {
          try {
            await api.addFavorite(id);
          } catch {
            /* segue local; tentará de novo no próximo login */
          }
        }
        if (onlyLocal.length > 0) {
          showToast(
            `${onlyLocal.length} ${onlyLocal.length === 1 ? 'favorito do navegador sincronizado' : 'favoritos do navegador sincronizados'} na conta.`,
            'info'
          );
        }
      } catch {
        /* API falhou após o login — favoritos permanecem locais */
      }
    })();
  }, [apiOn, authUser, setFavorites, showToast]);

  // Poda de órfãos: remove dos favoritos ids que não existem mais no catálogo
  // (faixa excluída ou renumerada em uma nova versão do catálogo).
  useEffect(() => {
    setFavorites((prev) => {
      const valid = new Set(tracks.map((t) => t.id));
      const pruned = prev.filter((id) => valid.has(id));
      return pruned.length === prev.length ? prev : pruned;
    });
  }, [tracks, setFavorites]);

  // ---- Playlists (v2.7.0) — CRUD híbrido: estado local sempre, banco quando
  // há sessão (mesma honestidade dos favoritos: falha da API avisa e mantém
  // a cópia local). Ids numéricos = servidor; 'local-…' = só neste navegador.
  const playlistsRef = useRef(playlists);
  playlistsRef.current = playlists;
  const plSyncedForRef = useRef(null);

  const playlistIsServerId = (id) =>
    Number.isInteger(Number(id)) && Number(id) > 0 && !String(id).startsWith('local-');

  /** Cria playlist (local otimista; servidor troca o id quando confirma).
   *  Devolve o objeto criado para cadeias tipo "criar e adicionar". */
  const createPlaylist = (name) => {
    const trimmed = String(name || '').trim().slice(0, 100);
    if (!trimmed) return null;
    const local = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: trimmed,
      trackIds: [],
    };
    setPlaylists((prev) => [...prev, local]);
    showToast(`Playlist "${trimmed}" criada.`, 'success');
    if (apiOn && authUser) {
      api
        .createPlaylist(trimmed)
        .then((res) => {
          const serverId = res?.playlist?.id;
          if (!serverId) return;
          const current = playlistsRef.current.find((p) => p.id === local.id);
          const trackIds = current?.trackIds || [];
          setPlaylists((prev) => prev.map((p) => (p.id === local.id ? { ...p, id: serverId } : p)));
          // Reenvia as faixas já colocadas enquanto o id era local.
          for (const tid of trackIds) {
            api.addToPlaylist(serverId, tid).catch(() => {});
          }
        })
        .catch(() => {
          showToast('Playlist criada apenas neste navegador — API não confirmou.', 'info');
        });
    }
    return local;
  };

  const setPlaylistCover = (playlistId, cover) => {
    setPlaylists((prev) => prev.map((p) => (p.id === playlistId ? { ...p, cover: cover || '' } : p)));
    showToast(cover ? 'Capa da playlist atualizada.' : 'Capa da playlist removida.');
  };

  const renamePlaylist = (playlistId, name) => {
    const trimmed = String(name || '').trim().slice(0, 100);
    if (!trimmed) return;
    setPlaylists((prev) => prev.map((p) => (p.id === playlistId ? { ...p, name: trimmed } : p)));
    if (playingPlaylist?.id === playlistId) {
      setPlayingPlaylist((prev) => (prev ? { ...prev, name: trimmed } : prev));
    }
    showToast('Playlist renomeada.');
    if (apiOn && authUser && playlistIsServerId(playlistId)) {
      api.renamePlaylist(playlistId, trimmed).catch(() => {
        showToast('Nome salvo apenas neste navegador — API não confirmou.', 'info');
      });
    }
  };

  const deletePlaylist = (playlistId) => {
    setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
    if (playingPlaylist?.id === playlistId) setPlayingPlaylist(null);
    showToast('Playlist excluída.', 'info');
    if (apiOn && authUser && playlistIsServerId(playlistId)) {
      api.deletePlaylist(playlistId).catch(() => {
        showToast('Excluída neste navegador — o servidor não confirmou e ela pode voltar ao sincronizar.', 'info');
      });
    }
  };

  /** Adiciona faixa à playlist (otimista; servidor confirma e reordena ao fim). */
  const addToPlaylist = (playlistId, trackId) => {
    const pl = playlistsRef.current.find((p) => p.id === playlistId);
    const already = Boolean(pl?.trackIds?.includes(trackId));
    // Já presente → move para o fim (mesma regra do servidor e do toast).
    const moveToEnd = (ids) => [...ids.filter((t) => t !== trackId), trackId];
    setPlaylists((prev) =>
      prev.map((p) => (p.id === playlistId ? { ...p, trackIds: moveToEnd(p.trackIds) } : p))
    );
    if (playingPlaylist?.id === playlistId) {
      setPlayingPlaylist((prev) =>
        prev ? { ...prev, trackIds: moveToEnd(prev.trackIds) } : prev
      );
    }
    showToast(
      already ? 'A faixa já estava na playlist — movida para o fim.' : 'Faixa adicionada à playlist.',
      already ? 'info' : 'success'
    );
    if (apiOn && authUser && playlistIsServerId(playlistId)) {
      api.addToPlaylist(playlistId, trackId).catch(() => {
        showToast('Salvo apenas neste navegador — API não confirmou.', 'info');
      });
    }
  };

  const removeFromPlaylist = (playlistId, trackId) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlistId ? { ...p, trackIds: p.trackIds.filter((t) => t !== trackId) } : p
      )
    );
    if (playingPlaylist?.id === playlistId) {
      setPlayingPlaylist((prev) =>
        prev ? { ...prev, trackIds: prev.trackIds.filter((t) => t !== trackId) } : prev
      );
    }
    showToast('Faixa removida da playlist.', 'info');
    if (apiOn && authUser && playlistIsServerId(playlistId)) {
      api.removeFromPlaylist(playlistId, trackId).catch(() => {
        showToast('Removida neste navegador — o servidor não confirmou.', 'info');
      });
    }
  };

  /** Reordena (↑/↓ no editor) — envia a ordem COMPLETA ao servidor (PUT). */
  const moveInPlaylist = (playlistId, trackId, direction) => {
    const pl = playlistsRef.current.find((p) => p.id === playlistId);
    if (!pl) return;
    const ids = [...pl.trackIds];
    const i = ids.indexOf(trackId);
    const j = direction === 'up' ? i - 1 : i + 1;
    if (i === -1 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setPlaylists((prev) => prev.map((p) => (p.id === playlistId ? { ...p, trackIds: ids } : p)));
    if (playingPlaylist?.id === playlistId) {
      setPlayingPlaylist((prev) => (prev ? { ...prev, trackIds: ids } : prev));
    }
    if (apiOn && authUser && playlistIsServerId(playlistId)) {
      api.setPlaylistTracks(playlistId, ids).catch(() => {
        showToast('Ordem salva apenas neste navegador — API não confirmou.', 'info');
      });
    }
  };

  /** Toca a playlist como fila (ordem salva). Rádio e playlist não dividem a
   *  fila: começar uma encerra a outra, sem toast — troca de contexto. */
  const playPlaylistTracks = (pl) => {
    if (playingPlaylist?.id === pl.id && currentTrackId) {
      setIsPlaying((playing) => !playing);
      return;
    }
    const resolved = (pl.trackIds || [])
      .map((id) => tracks.find((t) => t.id === id))
      .filter((t) => t && t.published !== false);
    if (!resolved.length) {
      showToast('A playlist está vazia.', 'info');
      return;
    }
    setRadio(RADIO_IDLE);
    setPlayingPlaylist({ id: pl.id, name: pl.name, trackIds: resolved.map((t) => t.id) });
    playTrack(resolved[0]);
    setIsPlaying(true);
  };

  /** Toque vindo das páginas do catálogo: muda o contexto para a fila geral
   *  (a fila da playlist fica só quando ela está em reprodução). */
  const playTrackCatalog = (track) => {
    setPlayingPlaylist(null);
    // Sem isto a rádio continuava "ativa" e a próxima faixa pulava para a
    // rotação, mesmo o usuário tendo escolhido uma faixa do catálogo.
    if (radioRef.current.active) setRadio(RADIO_IDLE);
    playTrack(track);
  };

  /** Toque dentro do detalhe de uma playlist: mantém a playlist como fila. */
  const playTrackFromPlaylist = (track, pl) => {
    if (radioRef.current.active) setRadio(RADIO_IDLE);
    if (pl) {
      setPlayingPlaylist({
        id: pl.id,
        name: pl.name,
        trackIds: (pl.trackIds || []).filter((id) =>
          tracks.some((t) => t.id === id && t.published !== false)
        ),
      });
    }
    playTrack(track);
  };

  // Sincronização de playlists ao entrar (espelho do bloco de favoritos):
  // une por NOME o que estava no navegador com o que está no banco; itens
  // só-locais são criados no servidor; nada é apagado em silêncio.
  useEffect(() => {
    if (!apiOn || !authUser?.id) {
      plSyncedForRef.current = null;
      return;
    }
    if (plSyncedForRef.current === authUser.id) return;
    plSyncedForRef.current = authUser.id;
    const syncUserId = authUser.id;
    (async () => {
      try {
        const server = await api.playlists(); // [{id, name, tracks}]
        if (authUserRef.current?.id !== syncUserId) return; // trocou de conta no meio
        const local = playlistsRef.current || [];
        const consumed = new Set();
        const merged = [];
        for (const sp of server) {
          // Casa primeiro pelo id do servidor; pelo nome só uma playlist
          // local ainda não consumida (duplicadas de nome não são descartadas).
          const localMatch =
            local.find((l) => l.id === sp.id && !consumed.has(l.id)) ||
            local.find((l) => l.name === sp.name && !consumed.has(l.id));
          if (localMatch) consumed.add(localMatch.id);
          const serverIds = (sp.tracks || []).map(Number);
          const union = localMatch
            ? Array.from(new Set([...serverIds, ...(localMatch.trackIds || [])]))
            : serverIds;
          merged.push({ id: sp.id, name: sp.name, trackIds: union, cover: localMatch?.cover });
          if (localMatch) {
            const onlyLocal = (localMatch.trackIds || []).filter((id) => !serverIds.includes(id));
            for (const id of onlyLocal) {
              try {
                await api.addToPlaylist(sp.id, id);
              } catch {
                /* segue local; tentará de novo no próximo login */
              }
            }
          }
        }
        for (const lo of local.filter((l) => !consumed.has(l.id))) {
          try {
            const created = await api.createPlaylist(lo.name);
            const newId = created?.playlist?.id;
            if (newId) {
              for (const id of lo.trackIds || []) {
                try {
                  await api.addToPlaylist(newId, id);
                } catch {
                  /* segue; próxima sincronização tenta de novo */
                }
              }
              merged.push({ id: newId, name: lo.name, trackIds: lo.trackIds || [] });
            } else {
              merged.push(lo);
            }
          } catch {
            merged.push(lo); // sem servidor para esta — permanece local
          }
        }
        if (authUserRef.current?.id !== syncUserId) return;
        // Preserva playlists criadas enquanto a sincronização rodava.
        const knownIds = new Set(merged.map((pl) => pl.id));
        const createdMeanwhile = (playlistsRef.current || []).filter(
          (pl) => !knownIds.has(pl.id) && !consumed.has(pl.id)
        );
        const deduped = [];
        const seenNames = new Set();
        for (const pl of [...merged, ...createdMeanwhile]) {
          const key = String(pl.name || '').trim().toLowerCase();
          if (seenNames.has(key)) continue;
          seenNames.add(key);
          deduped.push(pl);
        }
        setPlaylists(deduped);
        if (merged.length > 0) {
          showToast('Playlists sincronizadas com sua conta.', 'info');
        }
      } catch {
        /* API falhou após o login — playlists permanecem locais */
      }
    })();
  }, [apiOn, authUser, setPlaylists, showToast]);

  // Poda de órfãos nas playlists: ids que não existem mais no catálogo
  // (faixa excluída ou renumerada em uma nova versão do catálogo).
  useEffect(() => {
    // Só ids inexistentes: despublicar uma faixa não pode apagá-la das
    // playlists do usuário (ao republicar, ela volta a aparecer).
    const valid = new Set(tracks.map((t) => t.id));
    setPlaylists((prev) => {
      let changed = false;
      const next = prev.map((p) => {
        const pruned = p.trackIds.filter((id) => valid.has(id));
        if (pruned.length !== p.trackIds.length) {
          changed = true;
          return { ...p, trackIds: pruned };
        }
        return p;
      });
      return changed ? next : prev;
    });
  }, [tracks, setPlaylists]);

  // ---- Loja: fluxo de compra (estoque + pedido + feedback) ----
  // Proteção contra duplo clique/compra duplicada (15.5): um ref trava novas
  // compras do mesmo produto por 1s. No backend (Fase C) a reserva de estoque
  // e o id do pedido serão transacionais e únicos no banco de dados.
  const buyingRef = useRef(new Set());
  const buyProduct = async (product) => {
    if (!product || buyingRef.current.has(product.id)) return;
    const current = products.find((p) => p.id === product.id) || product;
    if (!(Number(current.stock) > 0)) { showToast('Produto esgotado.', 'error'); return; }
    if (!authUser) {
      showToast('Entre na sua conta para finalizar a compra.', 'info');
      setPage('login');
      return;
    }
    buyingRef.current.add(product.id);
    try {
      const res = await api.storeCheckout(current.id);
      if (res?.checkoutUrl) { window.location.href = res.checkoutUrl; return; }
      showToast(res?.message || 'Checkout indisponível agora — nada foi cobrado.', 'info');
    } catch (err) {
      showToast(err?.message || 'Não foi possível abrir o checkout agora.', 'error');
    } finally {
      buyingRef.current.delete(product.id);
    }
  };

  // ---- CRUD do painel ----
  // Relacionamento faixa→álbum por id: `albumId` é resolvido do título
  // escolhido no formulário; o texto segue para exibição.

  // ---- Painel admin -> API (unificação 29/12/2026) ----
  // O catálogo exibido ainda é o embutido; o banco tem ids próprios.
  // Mapa id embutido -> id do banco, casado por título do álbum e
  // (álbum + ordem) da faixa — conferido: 39/39 álbuns, 443/443 faixas.
  // Gravação dupla: local (imediata) + API (persistente). Se a API falhar,
  // o admin é avisado e nada é perdido localmente.
  const catalogMapRef = useRef(null);
  const loadCatalogMap = useCallback(async () => {
    if (catalogMapRef.current) return catalogMapRef.current;
    const [apiAlbums, apiTracks] = await Promise.all([api.catalogAlbums(), api.catalogTracks()]);
    const norm = (v) => String(v || '').trim().toLowerCase();
    const albumByTitle = new Map(apiAlbums.map((a) => [norm(a.title), Number(a.id)]));
    const trackByAlbumOrder = new Map(
      apiTracks.map((t) => [`${norm(t.album)}|${Number(t.track_order)}`, Number(t.id)])
    );
    catalogMapRef.current = { albumByTitle, trackByAlbumOrder };
    return catalogMapRef.current;
  }, []);

  const audioKeysSyncedRef = useRef(false);
  useEffect(() => {
    if (!apiOn || !isAdminUser || audioKeysSyncedRef.current) return;
    audioKeysSyncedRef.current = true;
    const payload = INITIAL_TRACKS.filter((t) => t.audioUrl).map((t) => ({
      id: t.id,
      title: t.title,
      album: t.album,
      order: t.order,
      durationSeconds: parseDuration(t.duration),
      audioKey: String(t.audioUrl).split('/premium/')[1] || '',
    })).filter((t) => t.audioKey);
    api.adminSyncAudioKeys(payload)
      .then((r) => {
        if (r?.updated) showToast(`Servidor sincronizado: ${r.updated} faixas ganharam áudio no banco.`);
      })
      .catch(() => { audioKeysSyncedRef.current = false; });
  }, [apiOn, isAdminUser, showToast]);

  const adminSync = useCallback(
    async (fn, okMsg) => {
      if (!apiOn || !isAdminUser) return;
      try {
        const map = await loadCatalogMap();
        await fn(map);
        showToast(okMsg);
      } catch (err) {
        showToast(
          `Salvo neste navegador, mas a API recusou: ${err?.message || 'erro de rede'}`,
          'error'
        );
      }
    },
    [apiOn, isAdminUser, loadCatalogMap, showToast]
  );

  const saveTrack = (data, id) => {
    const { id: _ignoredId, plays: _ignoredPlays, ...rest } = data || {};
    const payload = {
      ...rest,
      albumId: albums.find((a) => a.title === rest.album)?.id ?? null,
    };
    if (id) {
      if (!tracks.some((t) => t.id === id)) {
        showToast('Faixa não encontrada — nada foi alterado.', 'error');
        return;
      }
      setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, ...payload } : t)));
      showToast('Faixa atualizada.');
      const old = tracks.find((t) => t.id === id);
      adminSync(async (map) => {
        const apiId = map.trackByAlbumOrder.get(
          `${String(old?.album || '').trim().toLowerCase()}|${Number(old?.order)}`
        );
        if (!apiId) throw new Error('faixa não localizada no banco');
        await api.adminUpdateTrack(apiId, {
          title: payload.title,
          durationSeconds: Number(payload.duration) || 0,
          featured: Boolean(payload.featured),
          published: payload.published !== false,
        });
      }, 'Faixa gravada também no servidor.');
    } else {
      const newId = uid(tracks);
      setTracks((prev) => [...prev, { ...payload, id: newId, plays: 0 }]);
      // Journal de criação: o item sobrevive à próxima troca de CATALOG_VERSION.
      setAdminAdded((prev) => ({ ...prev, tracks: [...new Set([...prev.tracks, newId])] }));
      showToast('Faixa adicionada.');
      adminSync(async (map) => {
        const apiAlbumId = map.albumByTitle.get(String(payload.album || '').trim().toLowerCase());
        if (!apiAlbumId) throw new Error('álbum não localizado no banco');
        const created = await api.adminCreateTrack({
          albumId: apiAlbumId,
          title: payload.title,
          order: Number(payload.order) || 1,
          durationSeconds: Number(payload.duration) || 0,
        });
        if (created?.track?.id && payload.published !== false) {
          await api.adminUpdateTrack(created.track.id, { published: true });
        }
        catalogMapRef.current = null;
      }, 'Faixa criada também no servidor.');
    }
  };

  const deleteTrack = (track) => {
    setTracks((prev) => prev.filter((t) => t.id !== track.id));
    setFavorites((prev) => prev.filter((f) => f !== track.id));
    setPlaylists((prev) =>
      prev.map((pl) => ({ ...pl, trackIds: pl.trackIds.filter((tid) => tid !== track.id) }))
    );
    if (playingPlaylist?.trackIds?.includes(track.id)) {
      setPlayingPlaylist((prev) =>
        prev ? { ...prev, trackIds: prev.trackIds.filter((tid) => tid !== track.id) } : prev
      );
    }
    if (radioRef.current.queue.includes(track.id)) {
      setRadio((prev) => ({ ...prev, queue: prev.queue.filter((tid) => tid !== track.id) }));
    }
    // Túmulo: impede que uma futura versão do catálogo recrie a faixa.
    setTombstones((prev) => ({ ...prev, tracks: [...new Set([...prev.tracks, track.id])] }));
    if (currentTrackId === track.id) closePlayer();
    showToast(`Faixa "${track.title}" excluída.`, 'info');
    adminSync(async (map) => {
      const apiId = map.trackByAlbumOrder.get(
        `${String(track.album || '').trim().toLowerCase()}|${Number(track.order)}`
      );
      if (apiId) await api.adminUpdateTrack(apiId, { published: false });
    }, 'Faixa despublicada também no servidor.');
  };

  const saveAlbum = (rawData, id) => {
    const { id: _ignoredId, ...data } = rawData || {};
    if (id) {
      if (!albums.some((a) => a.id === id)) {
        showToast('Álbum não encontrado — nada foi alterado.', 'error');
        return;
      }
      // Renomeação pelo id do álbum (estável); fallback ao título antigo para
      // dados locais criados antes de albumId existir.
      const old = albums.find((a) => a.id === id);
      setTracks((prev) =>
        prev.map((t) =>
          t.albumId === id || (t.albumId == null && t.album === old?.title)
            ? { ...t, album: data.title }
            : t
        )
      );
      setAlbums((prev) => prev.map((a) => (a.id === id ? { ...a, ...data } : a)));
      showToast('Álbum atualizado.');
      adminSync(async (map) => {
        const apiId = map.albumByTitle.get(String(old?.title || '').trim().toLowerCase());
        if (!apiId) throw new Error('álbum não localizado no banco');
        await api.adminUpdateAlbum(apiId, {
          title: data.title,
          year: Number(data.year) || undefined,
          description: data.description || null,
          published: data.published !== false,
        });
        catalogMapRef.current = null;
      }, 'Álbum gravado também no servidor.');
    } else {
      const newId = uid(albums);
      setAlbums((prev) => [...prev, { ...data, id: newId }]);
      setAdminAdded((prev) => ({ ...prev, albums: [...new Set([...prev.albums, newId])] }));
      showToast('Álbum adicionado.');
      adminSync(async () => {
        const created = await api.adminCreateAlbum({
          title: data.title,
          year: Number(data.year) || undefined,
          description: data.description || null,
        });
        if (created?.album?.id && data.published !== false) {
          await api.adminUpdateAlbum(created.album.id, { published: true });
        }
        catalogMapRef.current = null;
      }, 'Álbum criado também no servidor.');
    }
  };

  const deleteAlbum = (album) => {
    setAlbums((prev) => prev.filter((a) => a.id !== album.id));
    setTracks((prev) =>
      prev.map((t) =>
        t.albumId === album.id || (t.albumId == null && t.album === album.title)
          ? { ...t, album: '', albumId: null }
          : t
      )
    );
    setTombstones((prev) => ({ ...prev, albums: [...new Set([...prev.albums, album.id])] }));
    if (selectedAlbumId === album.id) setSelectedAlbumId(null);
    showToast(`Álbum "${album.title}" excluído — as faixas ficaram sem álbum.`, 'info');
    adminSync(async (map) => {
      const apiId = map.albumByTitle.get(String(album.title || '').trim().toLowerCase());
      if (apiId) await api.adminUpdateAlbum(apiId, { published: false });
    }, 'Álbum despublicado também no servidor.');
  };

  const saveProduct = (rawData, id) => {
    const { id: _ignoredId, ...data } = rawData || {};
    if (id) {
      if (!products.some((p) => p.id === id)) {
        showToast('Produto não encontrado — nada foi alterado.', 'error');
        return;
      }
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
      showToast('Produto atualizado.');
    } else {
      const newId = uid(products);
      setProducts((prev) => [...prev, { ...data, id: newId }]);
      setAdminAdded((prev) => ({ ...prev, products: [...new Set([...prev.products, newId])] }));
      showToast('Produto adicionado.');
    }
  };

  const deleteProduct = (product) => {
    setProducts((prev) => prev.filter((p) => p.id !== product.id));
    setTombstones((prev) => ({ ...prev, products: [...new Set([...prev.products, product.id])] }));
    showToast(`Produto "${product.name}" excluído.`, 'info');
  };

  const updateOrderStatus = (orderId, status) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    showToast(`Pedido #${orderId} → ${status}.`);
  };

  const deleteOrder = (orderId) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    showToast(`Pedido #${orderId} excluído.`, 'info');
  };

  const updateSiteConfig = (data) => {
    setSiteConfig((prev) => ({ ...prev, ...data }));
    showToast('Configurações do site salvas.');
  };

  // ---- Navegação ----
  const navigate = useCallback(
    (nextPage) => {
      if (!PAGES.includes(nextPage)) return;
      setPage(nextPage);
      try {
        const path = nextPage === 'about' ? '/sobre' : nextPage === 'home' ? '/' : window.location.pathname;
        if (path !== window.location.pathname) window.history.pushState({}, '', path);
      } catch { /* sem histórico */ }
    },
    [setPage]
  );

  const openAlbum = (albumId) => {
    setSelectedAlbumId(albumId);
    navigate('albums');
    const alb = albums.find((a) => a.id === albumId);
    if (alb) { try { window.history.pushState({}, '', `/album/${albumSlug(alb.title)}`); document.title = `${alb.title} — Joseph Matthos`; } catch {} }
  };

  const safePage = PAGES.includes(page) ? page : 'home';

  // ---- Controle de acesso por página ----
  // Visitante (sem login): navega livremente por todo o site; o Painel exige
  // papel 'admin' (servidor, ou demonstração sem API) e a Conta exige sessão.
  // "login" leva à tela de acesso; para quem já está logado vira Conta
  // (ou Painel, no caso do administrador).
  const effectivePage =
    safePage === 'admin' && !isAdminUser
      ? 'home'
      : safePage === 'account' && !isLogged
        ? 'login'
        : safePage === 'login' && isLogged
          ? isAdminUser
            ? 'admin'
            : 'account'
          : safePage;
  const loginScreen = effectivePage === 'login' && !isLogged;

  // Elemento de áudio definido uma única vez e usado nos dois retornos abaixo —
  // assim a tela de login não desmonta o player e o som não é interrompido.
  const audioHandlers = {
    onTimeUpdate: (e) => {
      if (e.target !== audioRef.current) return;
      const t = e.target.currentTime;
      if (isPlaying && e.target.duration && e.target.duration - t < 0.5 && !previewOnly) { handleEnded(); return; }
      if (previewOnly && t >= PREVIEW_SECONDS) {
        e.target.pause();
        e.target.currentTime = PREVIEW_SECONDS;
        setIsPlaying(false);
        setPositionSec(PREVIEW_SECONDS);
        if (previewToastRef.current !== currentTrackId) {
          previewToastRef.current = currentTrackId;
          showToast('Prévia de 30s encerrada — assine para ouvir a música completa.', 'info');
        }
        return;
      }
      setPositionSec((prev) => (Math.abs(t - prev) >= 0.25 ? t : prev));
    },
    onLoadedMetadata: (e) => {
      if (e.target !== audioRef.current) return;
      const d = e.target.duration;
      setAudioDurationSec(Number.isFinite(d) && d > 0 ? d : null);
    },
    onEnded: (e) => { if (e.target === audioRef.current) handleEnded(); },
    onError: (e) => {
      if (e.target !== audioRef.current || !currentTrack?.audioUrl) return;
      const expectedSrc =
        audioSrcMode === 'stream' && !streamBlocked
          ? api.streamUrl(currentTrack.id)
          : currentTrack.audioUrl;
      if (srcRef.current !== expectedSrc) return;
      if (expectedSrc !== currentTrack.audioUrl) {
        setStreamBlocked(true);
        return;
      }
      setAudioFailed(true);
      showToast('Não foi possível carregar o áudio — player em modo simulado.', 'info');
    },
  };
  const audioElement = (
    <>
      <audio ref={setAudioEl0} hidden preload="auto" {...audioHandlers} />
      <audio ref={setAudioEl1} hidden preload="auto" {...audioHandlers} />
    </>
  );

  // ---- Render ----
  // Tela de acesso: sobreposta ao app, mantendo o elemento de áudio montado
  // para não interromper o que estava tocando. Com API: entrar/criar conta
  // (Better Auth). Sem API: acesso administrativo de demonstração.
  if (loginScreen) {
    return (
      <>
        {audioElement}
        <Login
          onLogin={handleLogin}
          onAuthSuccess={handleAuthSuccess}
          onSkip={() => setPage('home')}
          artistName={siteConfig.artistName}
          apiReady={apiOn}
          apiChecking={apiStatus === 'checking'}
        />
        <Toast toast={toast} playerActive={false} />
      </>
    );
  }

  // Fila efetiva para os indicadores do player: playlist em reprodução usa a
  // ordem dela (playlistQueue.tracks é o ARRAY; playlistQueue é o objeto de
  // contexto); sem playlist, a fila geral do catálogo.
  const radioQueueTracks = radio.active
    ? radio.queue.map((id) => tracks.find((t) => t.id === id)).filter(Boolean)
    : null;
  const albumQueueTracks = currentTrack
    ? playableQueue.filter((t) => t.album === currentTrack.album)
    : null;
  const effectiveQueue =
    radioQueueTracks ||
    (playlistQueue ? playlistQueue.tracks : albumQueueTracks?.length ? albumQueueTracks : playableQueue);
  const queueLabel = radio.active
    ? 'Rádio Joseph Matthos'
    : playlistQueue
      ? `Playlist — ${playlistQueue.name || ''}`.trim()
      : currentTrack?.album || 'Fila';
  const queueIdx = effectiveQueue.findIndex((t) => t.id === currentTrackId);
  const effectiveLen = effectiveQueue.length;
  const hasNext = radio.active
    ? true // rotação da rádio nunca para: sempre há próxima (nova sequência no fim)
    : shuffle
      ? effectiveLen > 1
      : queueIdx !== -1 && (queueIdx < effectiveLen - 1 || repeatMode === 'all');
  const hasPrev = radio.active ? radio.queue.length > 0 : effectiveLen > 0;

  const handleRentConfirm = async ({ scope, tier }) => {
    if (!authUser) {
      setRentTrack(null);
      showToast('Entre com sua conta para alugar.', 'info');
      navigate('login');
      return;
    }
    const album = albums.find((a) => a.title === rentTrack?.album);
    setRentBusy(true);
    try {
      const r = await api.rentalCheckout(
        scope === 'album' ? { albumId: album?.id, tier } : { trackId: rentTrack.id, tier }
      );
      if (r?.checkoutUrl) window.location.href = r.checkoutUrl;
      else showToast(r?.message || 'Pagamento ainda não configurado — aluguel registrado como pendente.', 'info');
      setRentTrack(null);
    } catch (err) {
      showToast(err?.payload?.error || 'Não foi possível iniciar o aluguel agora.', 'error');
    } finally {
      setRentBusy(false);
    }
  };

  const handleSubscribe = async (plan) => {
    if (!authUser) {
      showToast('Entre com sua conta para assinar.', 'info');
      navigate('login');
      return;
    }
    try {
      const r = await api.subscriptionCheckout(plan);
      if (r?.checkoutUrl) window.location.href = r.checkoutUrl;
      else showToast(r?.message || 'Pagamento ainda não configurado — assinatura registrada como pendente.', 'info');
    } catch (err) {
      showToast(err?.payload?.error || 'Não foi possível iniciar a assinatura agora.', 'error');
    }
  };

  const renderPage = () => {
    switch (effectivePage) {
      case 'tracks':
        return (
          <TracksPage
            tracks={tracks}
            albums={albums}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onPlayTrack={playTrackCatalog}
            onAddToPlaylist={(id) => setPlaylistPicker(id)}
            onRent={isPremiumUser ? undefined : openRent}
            playingTrackId={currentTrackId}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
          />
        );
      case 'albums':
        return (
          <AlbumsPage
            albums={albums}
            tracks={tracks}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onPlayTrack={playTrackCatalog}
            onAddToPlaylist={(id) => setPlaylistPicker(id)}
            onRent={isPremiumUser ? undefined : openRent}
            playingTrackId={currentTrackId}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            selectedAlbumId={selectedAlbumId}
            onOpenAlbum={openAlbum}
            onCloseAlbum={() => { setSelectedAlbumId(null); try { window.history.pushState({}, '', '/'); } catch {} }}
          />
        );
      case 'radio':
        return (
          <RadioPage
            apiReady={apiOn}
            apiChecking={apiStatus === 'checking'}
            isLogged={isLogged}
            isPremium={isPremiumUser}
            radioState={radio}
            currentTrack={currentTrack}
            coverUrl={playerTrack?.coverUrl || null}
            isPlaying={isPlaying}
            onTogglePlayRadio={toggleRadioPlayback}
            onStartRadio={startRadio}
            onReshuffle={reshuffleRadio}
            onStopRadio={stopRadio}
            onNext={() => goToNext(false)}
            upcoming={upcomingRadio}
            onNavigate={navigate}
            catalogTotal={radioCatalogTotal}
          />
        );
      case 'favorites':
        return (
          <FavoritesPage
            tracks={tracks}
            albums={albums}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onPlayTrack={playTrackCatalog}
            onAddToPlaylist={(id) => setPlaylistPicker(id)}
            onRent={isPremiumUser ? undefined : openRent}
            playingTrackId={currentTrackId}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onNavigate={navigate}
          />
        );
      case 'playlists':
        return (
          <PlaylistsPage
            playlists={playlists}
            tracks={tracks}
            onPlayTrack={playTrackFromPlaylist}
            playingTrackId={currentTrackId}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onCreatePlaylist={createPlaylist}
            onRenamePlaylist={renamePlaylist}
            onSetCover={setPlaylistCover}
            onDeletePlaylist={deletePlaylist}
            onRemoveTrack={removeFromPlaylist}
            onMoveTrack={moveInPlaylist}
            onPlayPlaylist={playPlaylistTracks}
            playingPlaylistId={playingPlaylist?.id ?? null}
            getCover={coverFor}
            onNavigate={navigate}
            syncedToServer={Boolean(apiOn && authUser)}
          />
        );
      case 'store':
        return (
          <StorePage
            products={products}
            orders={orders}
            userEmail={currentUser?.email || ''}
            onBuy={buyProduct}
            onNavigate={navigate}
          />
        );
      case 'subscribe':
        return (
          <SubscribePage
            isPremium={isPremiumUser}
            hasSubscription={subscriptionActive}
            isLogged={isLogged}
            onSubscribe={handleSubscribe}
            onNavigate={navigate}
          />
        );
      case 'about':
        return <AboutPage onNavigate={navigate} isAdmin={isAdminUser} />;
      case 'terms':
        return <LegalPage kind="terms" onNavigate={navigate} />;
      case 'privacy':
        return <LegalPage kind="privacy" onNavigate={navigate} />;
      case 'account':
        return (
          <AccountPage
            user={currentUser}
            apiReady={apiOn}
            tracks={playableQueue}
            onNavigate={navigate}
            showToast={showToast}
          />
        );
      case 'admin':
        return (
          <AdminPanel
            tracks={tracks}
            albums={albums}
            products={products}
            orders={orders}
            siteConfig={siteConfig}
            favoritesCount={favorites.length}
            onSaveTrack={saveTrack}
            onDeleteTrack={deleteTrack}
            onSaveAlbum={saveAlbum}
            onDeleteAlbum={deleteAlbum}
            onSaveProduct={saveProduct}
            onDeleteProduct={deleteProduct}
            onUpdateOrderStatus={updateOrderStatus}
            onDeleteOrder={deleteOrder}
            onUpdateSiteConfig={updateSiteConfig}
          />
        );
      case 'home':
      default:
        return (
          <Home
            siteConfig={siteConfig}
            albums={albums}
            tracks={tracks}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onPlayTrack={playTrackCatalog}
            onAddToPlaylist={(id) => setPlaylistPicker(id)}
            onRent={isPremiumUser ? undefined : openRent}
            playingTrackId={currentTrackId}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onNavigate={navigate}
            onOpenAlbum={openAlbum}
          />
        );
    }
  };

  return (
    <>
      {audioElement}
      <Layout
        currentPage={effectivePage}
        setCurrentPage={navigate}
        onLogout={handleLogout}
        onNavigate={navigate}
        isAdmin={isAdminUser}
        artistName={siteConfig.artistName}
        userEmail={currentUser?.email || ''}
        isLogged={isLogged}
        apiReady={apiOn}
        hasPlayer={Boolean(playerTrack)}
        currentTrackTitle={currentTrack?.title || ''}
      >
        <Suspense fallback={<div className="p-8 text-zinc-400 text-sm">Carregando…</div>}>{renderPage()}</Suspense>
        <footer className="px-4 sm:px-6 lg:px-8 py-6 text-[11px] text-zinc-500 max-w-6xl mx-auto">
          <p>{siteConfig.footerText}</p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            <button type="button" onClick={() => navigate('terms')} className="hover:text-zinc-300 transition">
              Termos de Uso
            </button>
            <button type="button" onClick={() => navigate('privacy')} className="hover:text-zinc-300 transition">
              Política de Privacidade
            </button>
          </p>
        </footer>
      </Layout>

      {rentTrack && (
        <RentModal
          track={rentTrack}
          album={albums.find((a) => a.title === rentTrack.album) || null}
          busy={rentBusy}
          initialScope={rentScope}
          onClose={() => setRentTrack(null)}
          onConfirm={handleRentConfirm}
        />
      )}

      {playerTrack && (
        <PlayerBar
          track={playerTrack}
          queue={effectiveQueue}
          queueLabel={queueLabel}
          isPlaying={isPlaying}
          positionSec={positionSec}
          totalSec={totalSec}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onNext={() => goToNext(false)}
          onPrev={goToPrev}
          onSeek={handleSeek}
          onClose={closePlayer}
          hasNext={hasNext}
          hasPrev={hasPrev}
          isRealAudio={isRealAudio}
          shuffle={shuffle}
          onToggleShuffle={() => setShuffle((s) => !s)}
          repeatMode={repeatMode}
          onToggleRepeat={() =>
            setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'))
          }
          volume={volume}
          muted={muted}
          onVolumeChange={handleVolumeChange}
          onToggleMute={handleToggleMute}
          onSelectTrack={selectFromQueue}
          artistName={siteConfig.artistName || 'Joseph Matthos'}
        />
      )}

      <Toast toast={toast} playerActive={Boolean(playerTrack)} />

      {playlistPicker && tracks.some((t) => t.id === playlistPicker) && (
        <PlaylistPicker
          track={tracks.find((t) => t.id === playlistPicker)}
          playlists={playlists}
          onPick={(pl) => {
            addToPlaylist(pl.id, playlistPicker);
            setPlaylistPicker(null);
          }}
          onCreate={(name) => {
            const pl = createPlaylist(name);
            if (pl) addToPlaylist(pl.id, playlistPicker);
            setPlaylistPicker(null);
          }}
          onClose={() => setPlaylistPicker(null)}
        />
      )}
    </>
  );
}