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

const PAGES = ['home', 'tracks', 'albums', 'favorites', 'store', 'admin'];
const ADMIN_EMAIL = 'emerson.mattos00@gmail.com';

/**
 * Aplicação principal. Centraliza todo o estado (antes espalhado/duplicado),
 * persiste os dados no localStorage (sobrevivem ao F5) e alimenta o player,
 * a loja e o painel administrativo.
 *
 * Acesso restrito: apenas o e-mail do administrador pode autenticar.
 */
export default function App() {
  // ---- Estado persistido (localStorage) ----
  const [user, setUser] = useLocalStorage('user', null);
  const [page, setPage] = useLocalStorage('page', 'home');
  // Catálogo versionado: quando CATALOG_VERSION muda no código, o cache
  // antigo do visitante é descartado e o novo catálogo entra no lugar.
  const [tracks, setTracks] = useLocalStorage('tracks', INITIAL_TRACKS, { version: CATALOG_VERSION });
  const [albums, setAlbums] = useLocalStorage('albums', INITIAL_ALBUMS, { version: CATALOG_VERSION });
  const [products, setProducts] = useLocalStorage('products', INITIAL_PRODUCTS, { version: CATALOG_VERSION });
  const [orders, setOrders] = useLocalStorage('orders', []);
  const [favorites, setFavorites] = useLocalStorage('favorites', []);
  const [siteConfig, setSiteConfig] = useLocalStorage('siteConfig', INITIAL_SITE_CONFIG, { version: CATALOG_VERSION });
  const [selectedAlbumId, setSelectedAlbumId] = useState(null);

  // ---- Toast ----
  const [toast, setToast] = useState(null);
  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type, onExpire: () => setToast(null) });
  }, []);

  // ---- Player ----
  const [currentTrackId, setCurrentTrackId] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const audioRef = useRef(null);
  /** URL realmente atribuída ao elemento — usada para descartar erros antigos. */
  const srcRef = useRef('');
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
  const playableQueue = useMemo(() => {
    const albumIndex = {};
    albums.forEach((album, index) => {
      albumIndex[album.title] = index;
    });
    return [...tracks]
      .filter((t) => t.published !== false)
      .sort((a, b) => {
        const ia = albumIndex[a.album] ?? 999;
        const ib = albumIndex[b.album] ?? 999;
        if (ia !== ib) return ia - ib;
        return (a.order ?? 0) - (b.order ?? 0);
      });
  }, [tracks, albums]);

  /** Toca uma faixa: define a atual, reinicia o tempo e conta 1 play. */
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
      setTracks((prev) =>
        prev.map((t) => (t.id === track.id ? { ...t, plays: (t.plays || 0) + 1 } : t))
      );
    },
    [setTracks]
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
      if (repeat) {
        playTrackById(queue[0].id);
        return;
      }
      if (auto) {
        setIsPlaying(false);
        setPositionSec(0);
      }
    },
    [playableQueue, currentTrackId, shuffle, repeat, playTrackById]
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

  const handleEnded = useCallback(() => goToNext(true), [goToNext]);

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
    if (positionSec >= parseDuration(currentTrack.duration)) handleEnded();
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

  // ---- Loja: fluxo de compra (estoque + pedido + feedback) ----
  const buyProduct = (product) => {
    if (product.stock <= 0) {
      showToast('Produto esgotado.', 'error');
      return;
    }
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, stock: p.stock - 1 } : p))
    );
    const order = {
      id: uid(orders),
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
  const saveTrack = (data, id) => {
    if (id) {
      setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, ...data } : t)));
      showToast('Faixa atualizada.');
    } else {
      setTracks((prev) => [...prev, { id: uid(prev), plays: 0, ...data }]);
      showToast('Faixa adicionada.');
    }
  };

  const deleteTrack = (track) => {
    setTracks((prev) => prev.filter((t) => t.id !== track.id));
    setFavorites((prev) => prev.filter((f) => f !== track.id));
    if (currentTrackId === track.id) closePlayer();
    showToast(`Faixa "${track.title}" excluída.`, 'info');
  };

  const saveAlbum = (data, id) => {
    if (id) {
      // Renomeia o álbum nas faixas que o referenciam.
      const old = albums.find((a) => a.id === id);
      setTracks((prev) =>
        prev.map((t) => (t.album === old?.title ? { ...t, album: data.title } : t))
      );
      setAlbums((prev) => prev.map((a) => (a.id === id ? { ...a, ...data } : a)));
      showToast('Álbum atualizado.');
    } else {
      setAlbums((prev) => [...prev, { id: uid(prev), ...data }]);
      showToast('Álbum adicionado.');
    }
  };

  const deleteAlbum = (album) => {
    setAlbums((prev) => prev.filter((a) => a.id !== album.id));
    setTracks((prev) => prev.map((t) => (t.album === album.title ? { ...t, album: '' } : t)));
    if (selectedAlbumId === album.id) setSelectedAlbumId(null);
    showToast(`Álbum "${album.title}" excluído — as faixas ficaram sem álbum.`, 'info');
  };

  const saveProduct = (data, id) => {
    if (id) {
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
      showToast('Produto atualizado.');
    } else {
      setProducts((prev) => [...prev, { id: uid(prev), ...data }]);
      showToast('Produto adicionado.');
    }
  };

  const deleteProduct = (product) => {
    setProducts((prev) => prev.filter((p) => p.id !== product.id));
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

  // ---- Render ----
  if (!user || !isAdminUser) {
    return <Login onLogin={handleLogin} artistName={siteConfig.artistName} />;
  }

  const queueIdx = playableQueue.findIndex((t) => t.id === currentTrackId);
  const hasNext =
    shuffle ? playableQueue.length > 1 : queueIdx !== -1 && (queueIdx < playableQueue.length - 1 || repeat);
  const hasPrev = playableQueue.length > 0;

  const renderPage = () => {
    switch (safePage) {
      case 'tracks':
        return (
          <TracksPage
            tracks={tracks}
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
            userEmail={user.email}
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
        currentPage={safePage}
        setCurrentPage={navigate}
        onLogout={handleLogout}
        artistName={siteConfig.artistName}
        userEmail={user.email}
        hasPlayer={Boolean(playerTrack)}
        currentTrackTitle={currentTrack?.title || ''}
      >
        {renderPage()}
        <footer className="px-4 sm:px-6 lg:px-8 py-6 text-[11px] text-zinc-500 max-w-6xl mx-auto">
          {siteConfig.footerText}
        </footer>
      </Layout>

      {/* Elemento de áudio: usado apenas quando a faixa tem MP3 cadastrado */}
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
          repeat={repeat}
          onToggleRepeat={() => setRepeat((r) => !r)}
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