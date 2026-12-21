import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Layout from './components/Layout';
import Login from './components/Login';
import Home from './components/Home';
import TracksPage from './components/TracksPage';
import AlbumsPage from './components/AlbumsPage';
import FavoritesPage from './components/FavoritesPage';
import StorePage from './components/StorePage';
import AdminPanel from './components/AdminPanel';
import PlayerBar from './components/PlayerBar';
import Toast from './components/Toast';
import { useLocalStorage } from './hooks/useLocalStorage';
import { parseDuration, uid } from './utils/format';
import {
  INITIAL_ALBUMS,
  INITIAL_TRACKS,
  INITIAL_PRODUCTS,
  INITIAL_SITE_CONFIG,
  CATALOG_VERSION,
} from './data/mockData';

const PAGES = ['home', 'tracks', 'albums', 'favorites', 'store', 'login', 'admin'];
const ADMIN_EMAIL = 'emerson.mattos00@gmail.com';
/** Tempo mínimo de execução (s) para uma faixa contabilizar 1 reprodução. */
const MIN_PLAY_SEC = 10;

/**
 * Aplicação principal. Centraliza todo o estado (antes espalhado/duplicado),
 * persiste os dados no localStorage (sobrevivem ao F5) e alimenta o player,
 * a loja e o painel administrativo.
 *
 * Acesso: o site é público (visitante navega, ouve e favorita); apenas o
 * Painel exige o e-mail do administrador (autenticação de demonstração —
 * autenticação real com servidor fica para a Fase 2).
 */
export default function App() {
  // ---- Estado persistido (localStorage) ----
  const [user, setUser] = useLocalStorage('user', null);
  const [page, setPage] = useLocalStorage('page', 'home');
  // Catálogo embutido + camada administrativa: em vez de descartar tudo quando
  // CATALOG_VERSION muda (perdia edições do painel), o catálogo novo é
  // incorporado por um "merge" que preserva edições, itens criados pelo admin
  // e exclusões (túmulos). Veja o efeito de incorporação mais abaixo.
  const [tracks, setTracks] = useLocalStorage('tracks', INITIAL_TRACKS);
  const [albums, setAlbums] = useLocalStorage('albums', INITIAL_ALBUMS);
  const [products, setProducts] = useLocalStorage('products', INITIAL_PRODUCTS);
  const [orders, setOrders] = useLocalStorage('orders', []);
  const [favorites, setFavorites] = useLocalStorage('favorites', []);
  const [siteConfig, setSiteConfig] = useLocalStorage('siteConfig', INITIAL_SITE_CONFIG);
  // Itens criados no painel (sobrevivem à troca de CATALOG_VERSION).
  const [adminAdded, setAdminAdded] = useLocalStorage('adminAdded', { tracks: [], albums: [], products: [] });
  // Itens excluídos pelo admin — impedem que o catálogo novo os recrie.
  const [tombstones, setTombstones] = useLocalStorage('tombstones', { tracks: [], albums: [], products: [] });
  // Última versão do catálogo incorporada neste navegador.
  const [seededVersion, setSeededVersion] = useLocalStorage('catalogVersion', '');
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
      const merged = INITIAL_TRACKS.map((t) => byId.get(t.id) || t);
      const added = (adminAdded.tracks || []).map((id) => byId.get(id)).filter(Boolean);
      return [...merged, ...added].filter((t) => !(tombstones.tracks || []).includes(t.id));
    });
    setAlbums((prev) => {
      const stored = unwrapArr(prev);
      const byId = new Map(stored.map((a) => [a.id, a]));
      const merged = INITIAL_ALBUMS.map((a) => byId.get(a.id) || a);
      const added = (adminAdded.albums || []).map((id) => byId.get(id)).filter(Boolean);
      return [...merged, ...added].filter((a) => !(tombstones.albums || []).includes(a.id));
    });
    setProducts((prev) => {
      const stored = unwrapArr(prev);
      const byId = new Map(stored.map((p) => [p.id, p]));
      const merged = INITIAL_PRODUCTS.map((p) => byId.get(p.id) || p);
      const added = (adminAdded.products || []).map((id) => byId.get(id)).filter(Boolean);
      return [...merged, ...added].filter((p) => !(tombstones.products || []).includes(p.id));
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

  // ---- Toast ----
  const [toast, setToast] = useState(null);
  // Contador monótono: dois toasts no mesmo milissegundo nunca dividem id.
  const toastIdRef = useRef(0);
  const showToast = useCallback((message, type = 'success') => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, message, type, onExpire: () => setToast(null) });
  }, []);

  // ---- Player ----
  const [currentTrackId, setCurrentTrackId] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  // Repetição em três modos: 'off' | 'all' (fila) | 'one' (faixa atual).
  const [repeatMode, setRepeatMode] = useState('off');
  // Volume e mudo persistidos — a preferência sobrevive ao refresh.
  const [volume, setVolume] = useLocalStorage('volume', 0.8);
  const [muted, setMuted] = useLocalStorage('muted', false);
  const [audioFailed, setAudioFailed] = useState(false);
  const audioRef = useRef(null);
  /** URL realmente atribuída ao elemento — usada para descartar erros antigos. */
  const srcRef = useRef('');
  /** Faixa cuja reprodução já foi contabilizada nesta sessão de execução. */
  const countedPlayRef = useRef(null);
  /** Duração real do MP3 carregado (pode divergir da duração cadastrada). */
  const [audioDurationSec, setAudioDurationSec] = useState(null);

  const currentTrack = tracks.find((t) => t.id === currentTrackId) || null;
  const isRealAudio = Boolean(currentTrack?.audioUrl) && !audioFailed;

  // ---- Trava de acesso: descarta sessão salva que não seja do administrador ----
  const isAdminUser =
    Boolean(user) &&
    String(user?.email || '').trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

  useEffect(() => {
    if (user && !isAdminUser) {
      setUser(null);
      if (page === 'admin') setPage('home');
    }
  }, [user, isAdminUser, setUser, page, setPage]);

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

  /** Toca uma faixa: define a atual, reinicia o tempo e prepara a contagem.
   *  O play só é contabilizado após MIN_PLAY_SEC de execução (efeito abaixo). */
  const playTrack = useCallback(
    (track) => {
      if (!track) return;
      setCurrentTrackId(track.id);
      setPositionSec(0);
      setIsPlaying(true);
      // Reinicia o elemento ao reexecutar a mesma faixa (senão, quando o MP3
      // anterior terminou, o play() recomeçaria do fim e pularia de faixa).
      const audio = audioRef.current;
      if (audio) {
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

  const handleSeek = useCallback(
    (sec) => {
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
    [currentTrack, audioFailed]
  );

  /** Avança para a próxima faixa (com shuffle/repeat); auto=true encerra ao fim da fila. */
  const goToNext = useCallback(
    (auto = false) => {
      const queue = playableQueue;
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
    // Comportamento padrão de players: mais de 3s, volta ao início da faixa.
    if (positionSec > 3) {
      handleSeek(0);
      return;
    }
    const queue = playableQueue;
    if (!queue.length) return;
    const idx = queue.findIndex((t) => t.id === currentTrackId);
    if (idx <= 0) playTrackById(queue[queue.length - 1].id);
    else playTrackById(queue[idx - 1].id);
  }, [positionSec, handleSeek, playableQueue, currentTrackId, playTrackById]);

  /** Fim da faixa: com repetição 'one' recomeça a própria faixa; senão segue a fila. */
  const handleEnded = useCallback(() => {
    if (repeatMode === 'one' && currentTrackId) {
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
  }, [repeatMode, currentTrackId, currentTrack, goToNext]);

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
    }
  }, [positionSec, currentTrackId, isPlaying, setTracks]);

  // Controle do áudio real: define a fonte e sincroniza play/pause num
  // único efeito (antes play() rodava antes do src ser trocado e o
  // AbortError da troca era tratado como falha de carregamento).
  // Erros assíncronos de faixas anteriores (404 etc.) são descartados
  // pelo srcRef — o usuário pode trocar de faixa antes do erro chegar.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return undefined;
    const url = currentTrack.audioUrl || '';
    if (srcRef.current !== url) {
      srcRef.current = url;
      setAudioFailed(false);
      setAudioDurationSec(null);
      if (url) audio.src = url;
      else audio.removeAttribute('src');
    }
    if (!url || audioFailed) return undefined;
    if (isPlaying) {
      const req = audio.play();
      if (req) {
        req.catch((err) => {
          // AbortError: a troca de faixa interrompeu o play() — não é falha.
          if (err?.name === 'AbortError' || srcRef.current !== url) return;
          setAudioFailed(true);
          showToast('Falha ao reproduzir o áudio — faixa em modo simulado.', 'error');
        });
      }
    } else {
      audio.pause();
    }
    return undefined;
  }, [isPlaying, currentTrackId, audioFailed, currentTrack]);

  // Volume sincronizado com o elemento de áudio.
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = muted ? 0 : volume;
  }, [volume, muted]);

  // Modo simulado: o tempo avança 1s por segundo (sem arquivo de áudio).
  useEffect(() => {
    if (!isPlaying || !currentTrack || isRealAudio) return undefined;
    const timer = setInterval(() => setPositionSec((pos) => pos + 1), 1000);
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
    const audio = audioRef.current;
    if (audio) {
      try {
        audio.pause();
      } catch {
        /* elemento já descartado */
      }
    }
    setCurrentTrackId(null);
    setIsPlaying(false);
    setPositionSec(0);
    setAudioFailed(false);
    setAudioDurationSec(null);
  };

  // ---- Media Session: player nas notificações do celular (como o Spotify) ----
  // Publica título, artista, álbum, capa e controles para a tela de bloqueio,
  // barra de notificações e painel rápido do Android/iOS. Os handlers ficam
  // em um ref atualizado a cada render e são registrados uma única vez —
  // sempre enxergando o estado atual, sem re-registro a cada segundo.
  const msRef = useRef({});
  msRef.current = {
    togglePlay: () => setIsPlaying((p) => !p),
    next: () => goToNext(false),
    prev: goToPrev,
    seek: handleSeek,
    close: closePlayer,
    position: positionSec,
  };

  // Controles da notificação: anterior, tocar/pausar, próxima, buscar posição
  // e — no lugar do botão circular de confirmação dos players nativos — um
  // botão de fechar que encerra a reprodução e remove o player.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return undefined;
    const ms = navigator.mediaSession;
    const get = () => msRef.current || {};
    const set = (action, handler) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        /* ação não suportada neste navegador */
      }
    };
    set('play', () => get().togglePlay());
    set('pause', () => get().togglePlay());
    set('previoustrack', () => get().prev());
    set('nexttrack', () => get().next());
    set('seekbackward', (details) => {
      const offset = details?.seekOffset || 10;
      get().seek(Math.max(0, (get().position || 0) - offset));
    });
    set('seekforward', (details) => {
      const offset = details?.seekOffset || 10;
      get().seek((get().position || 0) + offset);
    });
    set('seekto', (details) => {
      if (typeof details?.seekTime === 'number') get().seek(details.seekTime);
    });
    set('stop', () => get().close());
    return () => {
      ['play', 'pause', 'previoustrack', 'nexttrack', 'seekbackward', 'seekforward', 'seekto', 'stop'].forEach((action) => {
        try {
          ms.setActionHandler(action, null);
        } catch {
          /* noop */
        }
      });
    };
  }, []);

  // Metadados da notificação (título/artista/álbum/capa) e estado de reprodução.
  const msTrackId = playerTrack?.id ?? null;
  const msTrackTitle = playerTrack?.title ?? '';
  const msTrackAlbum = playerTrack?.album ?? '';
  const msTrackCover = playerTrack?.coverUrl ?? '';
  const msArtistName = siteConfig.artistName || 'Joseph Matthos';
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      if (!msTrackId) {
        ms.metadata = null;
        ms.playbackState = 'none';
        return;
      }
      ms.metadata = new window.MediaMetadata({
        title: msTrackTitle,
        artist: msArtistName,
        album: msTrackAlbum || 'Single',
        // Mesma capa em vários tamanhos declarados — o Android escolhe a
        // melhor para a notificação, tela de bloqueio e painel rápido.
        artwork: msTrackCover
          ? [
              { src: msTrackCover, sizes: '96x96', type: 'image/webp' },
              { src: msTrackCover, sizes: '256x256', type: 'image/webp' },
              { src: msTrackCover, sizes: '512x512', type: 'image/webp' },
            ]
          : [],
      });
      ms.playbackState = isPlaying ? 'playing' : 'paused';
    } catch {
      /* MediaMetadata indisponível neste navegador */
    }
  }, [msTrackId, msTrackTitle, msTrackAlbum, msTrackCover, msArtistName, isPlaying]);

  // Posição atual na barra da notificação (o sistema anima o progresso).
  useEffect(() => {
    if (!('mediaSession' in navigator) || !msTrackId) return;
    if (!Number.isFinite(totalSec) || totalSec <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: totalSec,
        playbackRate: 1,
        position: Math.min(Math.max(0, positionSec), totalSec),
      });
    } catch {
      /* valores transitórios durante a troca de faixa */
    }
  }, [positionSec, totalSec, msTrackId]);

  // Título da aba reflete a faixa em reprodução (comportamento de players
  // como o Spotify: tocando → nome da faixa; parado → nome do site).
  useEffect(() => {
    const base = `${msArtistName} — Música`;
    document.title =
      msTrackId && msTrackTitle
        ? `${msTrackTitle} · ${msArtistName}`
        : base;
  }, [msTrackId, msTrackTitle, msArtistName]);

  // Atalhos de teclado no desktop: Espaço = tocar/pausar, ←/→ = recuar/avançar 5s.
  // Ignorado enquanto o foco está em campos de formulário ou botões (Espaço
  // já ativa o botão focado) e quando o player está fechado.
  const kbRef = useRef(null);
  kbRef.current = {
    active: Boolean(playerTrack),
    toggle: () => setIsPlaying((p) => !p),
    seek: handleSeek,
    position: positionSec,
    total: totalSec,
  };
  useEffect(() => {
    const onKey = (e) => {
      const kb = kbRef.current;
      if (!kb || !kb.active) return;
      const t = e.target;
      const tag = t?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        t?.isContentEditable
      ) {
        return;
      }
      if (e.code === 'Space') {
        // Botões e links usam Espaço para ativar — não interfere neles.
        if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') return;
        e.preventDefault();
        kb.toggle();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        kb.seek(Math.min(kb.total - 1, kb.position + 5));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        kb.seek(Math.max(0, kb.position - 5));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleToggleMute = () => setMuted((m) => !m);

  const handleVolumeChange = (value) => {
    setVolume(value);
    if (value > 0) setMuted(false);
  };

  // ---- Autenticação restrita ao administrador ----
  const handleLogin = (email) => {
    const normalized = String(email || '').trim().toLowerCase();
    if (normalized !== ADMIN_EMAIL.toLowerCase()) {
      showToast('Acesso restrito ao e-mail do administrador.', 'error');
      return;
    }
    setUser({
      email: normalized,
      name: normalized.split('@')[0],
      role: 'admin',
      since: new Date().toISOString(),
    });
    showToast(`Bem-vindo(a), ${normalized.split('@')[0]}!`);
  };

  const handleLogout = () => {
    setUser(null);
    if (page === 'admin') setPage('home');
    showToast('Sessão encerrada.', 'info');
  };

  // ---- Favoritos ----
  const toggleFavorite = (id) => {
    const has = favorites.includes(id);
    setFavorites(has ? favorites.filter((f) => f !== id) : [...favorites, id]);
    showToast(has ? 'Removido dos favoritos.' : 'Adicionado aos favoritos!', has ? 'info' : 'success');
  };

  // Poda de órfãos: remove dos favoritos ids que não existem mais no catálogo
  // (faixa excluída ou renumerada em uma nova versão do catálogo).
  useEffect(() => {
    setFavorites((prev) => {
      const valid = new Set(tracks.map((t) => t.id));
      const pruned = prev.filter((id) => valid.has(id));
      return pruned.length === prev.length ? prev : pruned;
    });
  }, [tracks, setFavorites]);

  // ---- Loja: fluxo de compra (estoque + pedido + feedback) ----
  // Proteção contra duplo clique/compra duplicada (15.5): um ref trava novas
  // compras do mesmo produto por 1s. No backend (Fase C) a reserva de estoque
  // e o id do pedido serão transacionais e únicos no banco de dados.
  const buyingRef = useRef(new Set());
  const buyProduct = (product) => {
    if (buyingRef.current.has(product.id)) return;
    const current = products.find((p) => p.id === product.id) || product;
    if (current.stock <= 0) {
      showToast('Produto esgotado.', 'error');
      return;
    }
    buyingRef.current.add(product.id);
    setTimeout(() => buyingRef.current.delete(product.id), 1000);
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, stock: Math.max(0, (p.stock ?? 0) - 1) } : p))
    );
    let orderId = uid(orders);
    while (orders.some((o) => o.id === orderId)) orderId += 1;
    const order = {
      id: orderId,
      buyer: user?.email || 'visitante',
      items: [{ productId: product.id, name: product.name, price: product.price, qty: 1 }],
      total: product.price,
      date: new Date().toISOString(),
      status: 'Pago',
    };
    setOrders((prev) => [...prev, order]);
    showToast(`Pedido #${order.id} confirmado — ${product.name}.`);
  };

  // ---- CRUD do painel ----
  // Relacionamento faixa→álbum por id: `albumId` é resolvido do título
  // escolhido no formulário; o texto segue para exibição.
  const saveTrack = (data, id) => {
    const payload = {
      ...data,
      albumId: albums.find((a) => a.title === data.album)?.id ?? null,
    };
    if (id) {
      setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, ...payload } : t)));
      showToast('Faixa atualizada.');
    } else {
      const newId = uid(tracks);
      setTracks((prev) => [...prev, { id: newId, plays: 0, ...payload }]);
      // Journal de criação: o item sobrevive à próxima troca de CATALOG_VERSION.
      setAdminAdded((prev) => ({ ...prev, tracks: [...new Set([...prev.tracks, newId])] }));
      showToast('Faixa adicionada.');
    }
  };

  const deleteTrack = (track) => {
    setTracks((prev) => prev.filter((t) => t.id !== track.id));
    setFavorites((prev) => prev.filter((f) => f !== track.id));
    // Túmulo: impede que uma futura versão do catálogo recrie a faixa.
    setTombstones((prev) => ({ ...prev, tracks: [...new Set([...prev.tracks, track.id])] }));
    if (currentTrackId === track.id) closePlayer();
    showToast(`Faixa "${track.title}" excluída.`, 'info');
  };

  const saveAlbum = (data, id) => {
    if (id) {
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
    } else {
      const newId = uid(albums);
      setAlbums((prev) => [...prev, { id: newId, ...data }]);
      setAdminAdded((prev) => ({ ...prev, albums: [...new Set([...prev.albums, newId])] }));
      showToast('Álbum adicionado.');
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
  };

  const saveProduct = (data, id) => {
    if (id) {
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
      showToast('Produto atualizado.');
    } else {
      const newId = uid(products);
      setProducts((prev) => [...prev, { id: newId, ...data }]);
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
      if (PAGES.includes(nextPage)) setPage(nextPage);
    },
    [setPage]
  );

  const openAlbum = (albumId) => {
    setSelectedAlbumId(albumId);
    navigate('albums');
  };

  const safePage = PAGES.includes(page) ? page : 'home';

  // ---- Controle de acesso por página ----
  // Visitante (sem login): navega livremente por todo o site; só o Painel
  // exige a sessão do administrador. "login" vira "admin" se já autenticado.
  const effectivePage =
    safePage === 'admin' && !isAdminUser
      ? 'home'
      : safePage === 'login' && isAdminUser
        ? 'admin'
        : safePage;
  const loginScreen = effectivePage === 'login' && !isAdminUser;

  // Elemento de áudio definido uma única vez e usado nos dois retornos abaixo —
  // assim a tela de login não desmonta o player e o som não é interrompido.
  const audioElement = (
    <audio
      ref={audioRef}
      hidden
      preload="none"
      onTimeUpdate={(e) => setPositionSec(e.target.currentTime)}
      onLoadedMetadata={(e) => {
        const d = e.target.duration;
        setAudioDurationSec(Number.isFinite(d) && d > 0 ? d : null);
      }}
      onEnded={handleEnded}
      onError={() => {
        // Ignora erros de fontes antigas: o usuário pode ter trocado de
        // faixa antes deste erro assíncrono chegar ao elemento.
        if (!currentTrack?.audioUrl) return;
        if (srcRef.current !== currentTrack.audioUrl) return;
        setAudioFailed(true);
        showToast('Não foi possível carregar o áudio — player em modo simulado.', 'info');
      }}
    />
  );

  // ---- Render ----
  // Tela de login (acesso do administrador): sobreposta ao app, mantendo o
  // elemento de áudio montado para não interromper o que estava tocando.
  if (loginScreen) {
    return (
      <>
        {audioElement}
        <Login
          onLogin={handleLogin}
          onSkip={() => setPage('home')}
          artistName={siteConfig.artistName}
        />
        <Toast toast={toast} playerActive={false} />
      </>
    );
  }

  const queueIdx = playableQueue.findIndex((t) => t.id === currentTrackId);
  const hasNext =
    shuffle
      ? playableQueue.length > 1
      : queueIdx !== -1 && (queueIdx < playableQueue.length - 1 || repeatMode === 'all');
  const hasPrev = playableQueue.length > 0;

  const renderPage = () => {
    switch (effectivePage) {
      case 'tracks':
        return (
          <TracksPage
            tracks={tracks}
            albums={albums}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onPlayTrack={playTrack}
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
            onPlayTrack={playTrack}
            playingTrackId={currentTrackId}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            selectedAlbumId={selectedAlbumId}
            onOpenAlbum={setSelectedAlbumId}
            onCloseAlbum={() => setSelectedAlbumId(null)}
          />
        );
      case 'favorites':
        return (
          <FavoritesPage
            tracks={tracks}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onPlayTrack={playTrack}
            playingTrackId={currentTrackId}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onNavigate={navigate}
          />
        );
      case 'store':
        return (
          <StorePage
            products={products}
            orders={orders}
            userEmail={user?.email || ''}
            onBuy={buyProduct}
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
            onPlayTrack={playTrack}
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
      <Layout
        currentPage={effectivePage}
        setCurrentPage={navigate}
        onLogout={handleLogout}
        onNavigate={navigate}
        isAdmin={isAdminUser}
        artistName={siteConfig.artistName}
        userEmail={user?.email || ''}
        hasPlayer={Boolean(playerTrack)}
        currentTrackTitle={currentTrack?.title || ''}
      >
        {renderPage()}
        <footer className="px-4 sm:px-6 lg:px-8 py-6 text-[11px] text-zinc-500 max-w-6xl mx-auto">
          {siteConfig.footerText}
        </footer>
      </Layout>

      {/* Elemento de áudio: usado apenas quando a faixa tem MP3 cadastrado */}
      {audioElement}

      {playerTrack && (
        <PlayerBar
          track={playerTrack}
          queue={playableQueue}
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
          onSelectTrack={playTrackById}
          artistName={siteConfig.artistName || 'Joseph Matthos'}
        />
      )}

      <Toast toast={toast} playerActive={Boolean(playerTrack)} />
    </>
  );
}