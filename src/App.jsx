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
} from './data/mockData';

const PAGES = ['home', 'tracks', 'albums', 'favorites', 'store', 'admin'];
const ADMIN_EMAIL = 'emerson.mattos00@gmail.com';

export default function App() {
  // ---- Estado persistido (localStorage) ----
  const [user, setUser] = useLocalStorage('user', null);
  const [page, setPage] = useLocalStorage('page', 'home');
  const [tracks, setTracks] = useLocalStorage('tracks', INITIAL_TRACKS);
  const [albums, setAlbums] = useLocalStorage('albums', INITIAL_ALBUMS);
  const [products, setProducts] = useLocalStorage('products', INITIAL_PRODUCTS);
  const [orders, setOrders] = useLocalStorage('orders', []);
  const [favorites, setFavorites] = useLocalStorage('favorites', []);
  const [siteConfig, setSiteConfig] = useLocalStorage('siteConfig', INITIAL_SITE_CONFIG);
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
  const [audioDuration, setAudioDuration] = useState(0);
  const audioRef = useRef(null);
  const preloadRef = useRef(null);

  const currentTrack = tracks.find((t) => t.id === currentTrackId) || null;
  const isRealAudio = Boolean(currentTrack?.audioUrl) && !audioFailed;

  const totalSec =
    isRealAudio && audioDuration > 0
      ? audioDuration
      : parseDuration(currentTrack?.duration || 0);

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
      setAudioDuration(0);
      setAudioFailed(false);
      setIsPlaying(true);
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

  // Controle de play/pause do áudio real (evita duplo play).
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack || !currentTrack.audioUrl) return;
    if (isPlaying) {
      if (audio.paused) {
        const p = audio.play();
        if (p && typeof p.catch === 'function') {
          p.catch((err) => {
            console.warn('play() falhou:', err);
            if (err?.name !== 'NotAllowedError') setAudioFailed(true);
          });
        }
      }
    } else {
      audio.pause();
    }
  }, [isPlaying, audioFailed, currentTrack, currentTrackId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Troca de faixa: define src, carrega e já toca se isPlaying.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setAudioFailed(false);
    setAudioDuration(0);

    if (!currentTrack?.audioUrl) {
      audio.removeAttribute('src');
      return;
    }

    audio.src = currentTrack.audioUrl;
    audio.load();

    if (isPlaying) {
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch((err) => {
          console.warn('play() falhou:', err);
          if (err?.name !== 'NotAllowedError') setAudioFailed(true);
        });
      }
    }
  }, [currentTrackId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pré-carrega a próxima faixa da fila para reduzir o delay.
  useEffect(() => {
    const pre = preloadRef.current;
    if (!pre) return;
    const idx = playableQueue.findIndex((t) => t.id === currentTrackId);
    const next = idx !== -1 ? playableQueue[idx + 1] : null;
    if (next?.audioUrl) {
      pre.src = next.audioUrl;
      pre.load();
    } else {
      pre.removeAttribute('src');
    }
  }, [currentTrackId, playableQueue]);

  // Volume e mute sincronizados com o elemento de áudio.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = muted;
    audio.volume = muted ? 0 : volume;
  }, [volume, muted]);

  // Modo simulado: o tempo avança 1s por segundo (sem arquivo de áudio).
  useEffect(() => {
    if (!isPlaying || !currentTrack || isRealAudio) return undefined;
    const timer = setInterval(() => setPositionSec((pos) => pos + 1), 1000);
    return () => clearInterval(timer);
  }, [isPlaying, currentTrackId, isRealAudio]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fim da faixa (simulada): encadeia a próxima conforme repeat/shuffle.
  useEffect(() => {
    if (!currentTrack || !isPlaying || isRealAudio) return;
    if (positionSec >= parseDuration(currentTrack.duration)) handleEnded();
  }, [positionSec, currentTrackId, isPlaying, isRealAudio, handleEnded]); // eslint-disable-line react-hooks/exhaustive-deps

  const closePlayer = () => {
    setCurrentTrackId(null);
    setIsPlaying(false);
    setPositionSec(0);
    setAudioDuration(0);
    setAudioFailed(false);
  };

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

  // ---- Loja ----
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

  // ---- Media Session API (notificações do celular) ----
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;

    if (!currentTrack) {
      ms.metadata = null;
      ms.playbackState = 'none';
      return undefined;
    }

    const coverUrl = coverFor(currentTrack) || '';
    ms.metadata = new window.MediaMetadata({
      title: currentTrack.title || 'Joseph Matthos',
      artist: currentTrack.album || 'Joseph Matthos',
      album: currentTrack.album || 'Joseph Matthos',
      artwork: coverUrl
        ? [
            { src: coverUrl, sizes: '96x96', type: 'image/webp' },
            { src: coverUrl, sizes: '128x128', type: 'image/webp' },
            { src: coverUrl, sizes: '256x256', type: 'image/webp' },
            { src: coverUrl, sizes: '512x512', type: 'image/webp' },
          ]
        : [],
    });

    ms.playbackState = isPlaying ? 'playing' : 'paused';

    const safeSet = (action, handler) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        /* ação não suportada */
      }
    };

    safeSet('play', () => setIsPlaying(true));
    safeSet('pause', () => setIsPlaying(false));
    safeSet('previoustrack', () => goToPrev());
    safeSet('nexttrack', () => goToNext(false));
    safeSet('seekbackward', (d) => handleSeek(Math.max(0, positionSec - (d?.seekOffset || 10))));
    safeSet('seekforward', (d) => handleSeek(Math.min(totalSec, positionSec + (d?.seekOffset || 10))));
    safeSet('seekto', (d) => { if (d?.seekTime != null) handleSeek(d.seekTime); });
    safeSet('stop', () => { setIsPlaying(false); closePlayer(); });

    return () => {
      ['play', 'pause', 'previoustrack', 'nexttrack', 'seekbackward', 'seekforward', 'seekto', 'stop'].forEach((a) => {
        try { ms.setActionHandler(a, null); } catch {}
      });
    };
  }, [currentTrack, isPlaying, positionSec, totalSec, goToPrev, goToNext, handleSeek, closePlayer, coverFor]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    if (!currentTrack || !Number.isFinite(totalSec) || totalSec <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: totalSec,
        playbackRate: 1,
        position: Math.min(Math.max(positionSec, 0), totalSec),
      });
    } catch {}
  }, [currentTrack, positionSec, totalSec]);

  // ---- Render ----
  if (!user || !isAdminUser) {
    return <Login onLogin={handleLogin} artistName={siteConfig.artistName} />;
  }

  const playerTrack = currentTrack
    ? { ...currentTrack, coverUrl: coverFor(currentTrack) }
    : null;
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

      {/* Elemento de áudio principal */}
      <audio
        ref={audioRef}
        hidden
        preload="auto"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setAudioDuration(d);
            if (currentTrackId) {
              setTracks((prev) =>
                prev.map((t) =>
                  t.id === currentTrackId && Math.round(t.duration || 0) !== Math.round(d)
                    ? { ...t, duration: Math.round(d) }
                    : t
                )
              );
            }
          }
          e.currentTarget.muted = muted;
          e.currentTarget.volume = muted ? 0 : volume;
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setAudioDuration(d);
        }}
        onTimeUpdate={(e) => setPositionSec(e.target.currentTime)}
        onEnded={handleEnded}
        onError={(e) => {
          console.warn('Erro no áudio:', currentTrack?.audioUrl, e);
          if (!currentTrack?.audioUrl) return;
          setAudioFailed(true);
          showToast('Não foi possível carregar o áudio — player em modo simulado.', 'info');
        }}
      />

      {/* Pré-carregamento da próxima faixa */}
      <audio ref={preloadRef} hidden preload="auto" />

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
        />
      )}

      <Toast toast={toast} playerActive={Boolean(playerTrack)} />
    </>
  );
}
