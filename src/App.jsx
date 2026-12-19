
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

export default function App() {
  // ---- Estado persistido ----
  const [user, setUser] = useLocalStorage('user', null);
  const [page, setPage] = useLocalStorage('page', 'home');
  const [tracks, setTracks] = useLocalStorage('tracks', INITIAL_TRACKS, {
    version: CATALOG_VERSION,
  });
  const [albums, setAlbums] = useLocalStorage('albums', INITIAL_ALBUMS, {
    version: CATALOG_VERSION,
  });
  const [products, setProducts] = useLocalStorage('products', INITIAL_PRODUCTS, {
    version: CATALOG_VERSION,
  });
  const [orders, setOrders] = useLocalStorage('orders', []);
  const [favorites, setFavorites] = useLocalStorage('favorites', []);
  const [siteConfig, setSiteConfig] = useLocalStorage(
    'siteConfig',
    INITIAL_SITE_CONFIG,
    { version: CATALOG_VERSION }
  );

  const [selectedAlbumId, setSelectedAlbumId] = useState(null);

  // ---- Toast ----
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({
      id: Date.now(),
      message,
      type,
      onExpire: () => setToast(null),
    });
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

  const currentTrack =
    tracks.find((t) => t.id === currentTrackId) || null;

  const isRealAudio =
    Boolean(currentTrack?.audioUrl) && !audioFailed;

  const totalSec =
    isRealAudio && audioDuration > 0
      ? audioDuration
      : parseDuration(currentTrack?.duration || 0);

  // ---- Autenticação ----
  const isAdminUser =
    Boolean(user) &&
    String(user?.email || '').trim().toLowerCase() ===
      ADMIN_EMAIL.toLowerCase();

  useEffect(() => {
    if (user && !isAdminUser) {
      setUser(null);
      if (page === 'admin') setPage('home');
    }
  }, [user, isAdminUser, setUser, page, setPage]);

  // ---- Capas ----
  const albumCoverByTitle = useMemo(() => {
    const map = {};

    albums.forEach((album) => {
      map[album.title] = album.cover || null;
    });

    return map;
  }, [albums]);

  const coverFor = useCallback(
    (track) =>
      track.coverUrl || albumCoverByTitle[track.album] || null,
    [albumCoverByTitle]
  );

  // ---- Fila de reprodução ----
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

  // ---- Seleção e reprodução de faixa ----
  const playTrack = useCallback(
    (track) => {
      if (!track) return;

      setCurrentTrackId(track.id);
      setPositionSec(0);
      setAudioDuration(0);
      setAudioFailed(false);
      setIsPlaying(true);

      setTracks((prev) =>
        prev.map((t) =>
          t.id === track.id
            ? { ...t, plays: (t.plays || 0) + 1 }
            : t
        )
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

  // ---- Avançar e retroceder ----
  const handleSeek = useCallback(
    (sec) => {
      const audio = audioRef.current;

      setPositionSec(sec);

      if (audio && currentTrack?.audioUrl && !audioFailed) {
        try {
          audio.currentTime = sec;
        } catch {
          // O áudio ainda pode estar carregando.
        }
      }
    },
    [currentTrack, audioFailed]
  );

  const goToNext = useCallback(
    (auto = false) => {
      const queue = playableQueue;

      if (!queue.length) {
        setIsPlaying(false);
        return;
      }

      const idx = queue.findIndex(
        (t) => t.id === currentTrackId
      );

      if (shuffle && queue.length > 1) {
        let nextId = currentTrackId;

        while (nextId === currentTrackId) {
          nextId =
            queue[Math.floor(Math.random() * queue.length)].id;
        }

        playTrackById(nextId);
        return;
      }

      const isLast =
        idx === -1 || idx === queue.length - 1;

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
    [
      playableQueue,
      currentTrackId,
      shuffle,
      repeat,
      playTrackById,
    ]
  );

  const goToPrev = useCallback(() => {
    if (positionSec > 3) {
      handleSeek(0);
      return;
    }

    const queue = playableQueue;

    if (!queue.length) return;

    const idx = queue.findIndex(
      (t) => t.id === currentTrackId
    );

    if (idx <= 0) {
      playTrackById(queue[queue.length - 1].id);
    } else {
      playTrackById(queue[idx - 1].id);
    }
  }, [
    positionSec,
    handleSeek,
    playableQueue,
    currentTrackId,
    playTrackById,
  ]);

  const handleEnded = useCallback(
    () => goToNext(true),
    [goToNext]
  );

  // =========================================================
  // ÁUDIO REAL
  // IMPORTANTE: a fonte é atualizada ANTES de chamar play().
  // =========================================================

  // 1. Primeiro, troca e carrega a fonte.
  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.pause();

    setAudioFailed(false);
    setAudioDuration(0);

    if (currentTrack?.audioUrl) {
      audio.src = currentTrack.audioUrl;
      audio.load();
    } else {
      audio.removeAttribute('src');
      audio.load();
    }
  }, [currentTrackId, currentTrack?.audioUrl]);

  // 2. Depois, controla a reprodução da fonte atual.
  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    if (!currentTrack?.audioUrl || audioFailed) {
      audio.pause();
      return;
    }

    if (isPlaying) {
      const playPromise = audio.play();

      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((error) => {
          // AbortError pode ocorrer normalmente durante
          // a troca de uma faixa por outra.
          if (error?.name === 'AbortError') return;

          // Bloqueio do navegador não significa que o MP3
          // esteja ausente ou inválido.
          if (error?.name === 'NotAllowedError') {
            setIsPlaying(false);
            showToast(
              'O navegador bloqueou a reprodução. Toque em reproduzir novamente.',
              'info'
            );
            return;
          }

          // Erros reais de reprodução serão tratados
          // também pelo evento onError do elemento audio.
        });
      }
    } else {
      audio.pause();
    }
  }, [
    isPlaying,
    currentTrackId,
    currentTrack?.audioUrl,
    audioFailed,
    showToast,
  ]);

  // ---- Volume ----
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  // ---- Modo simulado: somente se não houver áudio real ----
  useEffect(() => {
    if (!isPlaying || !currentTrack || isRealAudio) {
      return undefined;
    }

    const timer = setInterval(() => {
      setPositionSec((pos) => pos + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isPlaying, currentTrackId, isRealAudio]);

  // ---- Fim da faixa simulada ----
  useEffect(() => {
    if (!currentTrack || !isPlaying || isRealAudio) return;

    if (
      positionSec >= parseDuration(currentTrack.duration)
    ) {
      handleEnded();
    }
  }, [
    positionSec,
    currentTrackId,
    isPlaying,
    isRealAudio,
    handleEnded,
    currentTrack,
  ]);

  // ---- Fechar player ----
  const closePlayer = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }

    setCurrentTrackId(null);
    setIsPlaying(false);
    setPositionSec(0);
    setAudioDuration(0);
    setAudioFailed(false);
  };

  const handleToggleMute = () => {
    setMuted((m) => !m);
  };

  const handleVolumeChange = (value) => {
    setVolume(value);

    if (value > 0) {
      setMuted(false);
    }
  };

  // ---- Login ----
  const handleLogin = (email) => {
    const normalized = String(email || '')
      .trim()
      .toLowerCase();

    if (normalized !== ADMIN_EMAIL.toLowerCase()) {
      showToast(
        'Acesso restrito ao e-mail do administrador.',
        'error'
      );
      return;
    }

    setUser({
      email: normalized,
      name: normalized.split('@')[0],
      role: 'admin',
      since: new Date().toISOString(),
    });

    showToast(
      `Bem-vindo(a), ${normalized.split('@')[0]}!`
    );
  };

  const handleLogout = () => {
    setUser(null);

    if (page === 'admin') {
      setPage('home');
    }

    showToast('Sessão encerrada.', 'info');
  };

  // ---- Favoritos ----
  const toggleFavorite = (id) => {
    const has = favorites.includes(id);

    setFavorites(
      has
        ? favorites.filter((f) => f !== id)
        : [...favorites, id]
    );

    showToast(
      has
        ? 'Removido dos favoritos.'
        : 'Adicionado aos favoritos!',
      has ? 'info' : 'success'
    );
  };

  // ---- Loja ----
  const buyProduct = (product) => {
    if (product.stock <= 0) {
      showToast('Produto esgotado.', 'error');
      return;
    }

    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id
          ? { ...p, stock: p.stock - 1 }
          : p
      )
    );

    const order = {
      id: uid(orders),
      buyer: user?.email || 'visitante',
      items: [
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          qty: 1,
        },
      ],
      total: product.price,
      date: new Date().toISOString(),
      status: 'Pago',
    };

    setOrders((prev) => [...prev, order]);

    showToast(
      `Pedido #${order.id} confirmado — ${product.name}.`
    );
  };

  // ---- CRUD de faixas ----
  const saveTrack = (data, id) => {
    if (id) {
      setTracks((prev) =>
        prev.map((t) =>
          t.id === id ? { ...t, ...data } : t
        )
      );

      showToast('Faixa atualizada.');
    } else {
      setTracks((prev) => [
        ...prev,
        { id: uid(prev), plays: 0, ...data },
      ]);

      showToast('Faixa adicionada.');
    }
  };

  const deleteTrack = (track) => {
    setTracks((prev) =>
      prev.filter((t) => t.id !== track.id)
    );

    setFavorites((prev) =>
      prev.filter((f) => f !== track.id)
    );

    if (currentTrackId === track.id) {
      closePlayer();
    }

    showToast(
      `Faixa "${track.title}" excluída.`,
      'info'
    );
  };

  // ---- CRUD de álbuns ----
  const saveAlbum = (data, id) => {
    if (id) {
      const old = albums.find((a) => a.id === id);

      setTracks((prev) =>
        prev.map((t) =>
          t.album === old?.title
            ? { ...t, album: data.title }
            : t
        )
      );

      setAlbums((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, ...data } : a
        )
      );

      showToast('Álbum atualizado.');
    } else {
      setAlbums((prev) => [
        ...prev,
        { id: uid(prev), ...data },
      ]);

      showToast('Álbum adicionado.');
    }
  };

  const deleteAlbum = (album) => {
    setAlbums((prev) =>
      prev.filter((a) => a.id !== album.id)
    );

    setTracks((prev) =>
      prev.map((t) =>
        t.album === album.title
          ? { ...t, album: '' }
          : t
      )
    );

    if (selectedAlbumId === album.id) {
      setSelectedAlbumId(null);
    }

    showToast(
      `Álbum "${album.title}" excluído — as faixas ficaram sem álbum.`,
      'info'
    );
  };

  // ---- CRUD de produtos ----
  const saveProduct = (data, id) => {
    if (id) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, ...data } : p
        )
      );

      showToast('Produto atualizado.');
    } else {
      setProducts((prev) => [
        ...prev,
        { id: uid(prev), ...data },
      ]);

      showToast('Produto adicionado.');
    }
  };

  const deleteProduct = (product) => {
    setProducts((prev) =>
      prev.filter((p) => p.id !== product.id)
    );

    showToast(
      `Produto "${product.name}" excluído.`,
      'info'
    );
  };

  // ---- Pedidos ----
  const updateOrderStatus = (orderId, status) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status } : o
      )
    );

    showToast(`Pedido #${orderId} → ${status}.`);
  };

  const deleteOrder = (orderId) => {
    setOrders((prev) =>
      prev.filter((o) => o.id !== orderId)
    );

    showToast(`Pedido #${orderId} excluído.`, 'info');
  };

  // ---- Configurações ----
  const updateSiteConfig = (data) => {
    setSiteConfig((prev) => ({
      ...prev,
      ...data,
    }));

    showToast('Configurações do site salvas.');
  };

  // ---- Navegação ----
  const navigate = useCallback(
    (nextPage) => {
      if (PAGES.includes(nextPage)) {
        setPage(nextPage);
      }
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
    return (
      <Login
        onLogin={handleLogin}
        artistName={siteConfig.artistName}
      />
    );
  }

  const playerTrack = currentTrack
    ? {
        ...currentTrack,
        coverUrl: coverFor(currentTrack),
      }
    : null;

  const queueIdx = playableQueue.findIndex(
    (t) => t.id === currentTrackId
  );

  const hasNext = shuffle
    ? playableQueue.length > 1
    : queueIdx !== -1 &&
      (queueIdx < playableQueue.length - 1 || repeat);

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
            onTogglePlay={() =>
              setIsPlaying((p) => !p)
            }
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
            onTogglePlay={() =>
              setIsPlaying((p) => !p)
            }
            selectedAlbumId={selectedAlbumId}
            onOpenAlbum={setSelectedAlbumId}
            onCloseAlbum={() =>
              setSelectedAlbumId(null)
            }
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
            onTogglePlay={() =>
              setIsPlaying((p) => !p)
            }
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
            onTogglePlay={() =>
              setIsPlaying((p) => !p)
            }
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
      >
        {renderPage()}

        <footer className="px-4 sm:px-6 lg:px-8 py-6 text-[11px] text-zinc-500 max-w-6xl mx-auto">
          {siteConfig.footerText}
        </footer>
      </Layout>

      <audio
        ref={audioRef}
        hidden
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;

          if (Number.isFinite(d) && d > 0) {
            setAudioDuration(d);
          }
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;

          if (Number.isFinite(d) && d > 0) {
            setAudioDuration(d);
          }
        }}
        onTimeUpdate={(e) => {
          setPositionSec(e.currentTarget.currentTime);
        }}
        onEnded={handleEnded}
        onError={(e) => {
          const audio = e.currentTarget;
          const mediaError = audio.error;

          if (!currentTrack?.audioUrl) return;

          // Erro 1 = carregamento interrompido.
          // Pode ocorrer normalmente durante a troca de faixa.
          if (mediaError?.code === 1) return;

          setAudioFailed(true);

          showToast(
            'Não foi possível carregar o áudio. Verifique o arquivo ou a conexão.',
            'error'
          );
        }}
      />

      {playerTrack && (
        <PlayerBar
          track={playerTrack}
          queue={playableQueue}
          isPlaying={isPlaying}
          positionSec={positionSec}
          totalSec={totalSec}
          onTogglePlay={() =>
            setIsPlaying((p) => !p)
          }
          onNext={() => goToNext(false)}
          onPrev={goToPrev}
          onSeek={handleSeek}
          onClose={closePlayer}
          hasNext={hasNext}
          hasPrev={hasPrev}
          isRealAudio={isRealAudio}
          shuffle={shuffle}
          onToggleShuffle={() =>
            setShuffle((s) => !s)
          }
          repeat={repeat}
          onToggleRepeat={() =>
            setRepeat((r) => !r)
          }
          volume={volume}
          muted={muted}
          onVolumeChange={handleVolumeChange}
          onToggleMute={handleToggleMute}
          onSelectTrack={playTrackById}
        />
      )}

      <Toast
        toast={toast}
        playerActive={Boolean(playerTrack)}
      />
    </>
  );
}
