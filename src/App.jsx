import React, { useEffect, useMemo, useRef, useState } from 'react';
import Login from './components/Login';
import Layout from './components/Layout';
import Home from './components/Home';
import TracksPage from './components/TracksPage';
import AlbumsPage from './components/AlbumsPage';
import FavoritesPage from './components/FavoritesPage';
import StorePage from './components/StorePage';
import AdminPanel from './components/AdminPanel';
import PlayerBar from './components/PlayerBar';
import Toast from './components/Toast';
import { ORDER_STATUS_FLOW } from './components/AdminPanel';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  INITIAL_ALBUMS,
  INITIAL_TRACKS,
  INITIAL_PRODUCTS,
  INITIAL_SITE_CONFIG,
} from './data/mockData';
import { uid } from './utils/format';

/**
 * App principal. Antes: nada persistia (F5 perdia login, favoritos e
 * configurações), o "player" era só um cartão estático, plays nunca
 * eram contabilizados e o painel não alterava o catálogo de verdade.
 * Agora: estado persistido em localStorage, player com MP3 real
 * (fallback simulado), contagem de plays, CRUD completo no painel,
 * compra gerando pedidos e conteúdo publicado/rascunho separado.
 */
export default function App() {
  /* ---- estado persistido no navegador ---- */
  const [session, setSession] = useLocalStorage('session', null);
  const [favorites, setFavorites] = useLocalStorage('favorites', []);
  const [config, setConfig] = useLocalStorage('config', INITIAL_SITE_CONFIG);
  const [tracks, setTracks] = useLocalStorage('tracks', INITIAL_TRACKS);
  const [albums, setAlbums] = useLocalStorage('albums', INITIAL_ALBUMS);
  const [products, setProducts] = useLocalStorage('products', INITIAL_PRODUCTS);
  const [orders, setOrders] = useLocalStorage('orders', []);

  /* ---- estado de sessão (memória) ---- */
  const [currentPage, setCurrentPage] = useState('home');
  const [selectedAlbumId, setSelectedAlbumId] = useState(null);
  const [player, setPlayer] = useState({ trackId: null, isPlaying: false, position: 0, mode: 'simulado' });
  const [toast, setToast] = useState(null);
  const [buyingId, setBuyingId] = useState(null);
  const audioRef = useRef(null);
  const playByOffsetRef = useRef(() => {});

  /* ---- conteúdo publicado (o site público só exibe o que está Publicado) ---- */
  const publicTracks = useMemo(() => tracks.filter((t) => t.published), [tracks]);
  const publicAlbums = useMemo(() => albums.filter((a) => a.published), [albums]);
  const publicProducts = useMemo(() => products.filter((p) => p.published), [products]);

  const playingTrack = tracks.find((t) => t.id === player.trackId) || null;

  const showToast = (message, type = 'success') => {
    setToast({ id: Date.now(), message, type, onExpire: () => setToast(null) });
  };

  /* ================= player ================= */

  const playTrackId = (track, { autoplay = true } = {}) => {
    if (!track) return;
    // cada início de reprodução conta 1 play
    setTracks((prev) => prev.map((t) => (t.id === track.id ? { ...t, plays: t.plays + 1 } : t)));
    const mode = track.audioUrl ? 'audio' : 'simulado';
    setPlayer({ trackId: track.id, isPlaying: autoplay, position: 0, mode });

    if (track.audioUrl) {
      try {
        if (!audioRef.current) audioRef.current = new Audio();
        const audio = audioRef.current;
        audio.pause();
        audio.src = track.audioUrl;
        audio.currentTime = 0;
        const request = audio.play();
        if (request && typeof request.catch === 'function') {
          request.catch(() => {
            // MP3 indisponível: o player cai para modo simulado
            audio.pause();
            setPlayer((prev) => (prev.trackId === track.id ? { ...prev, mode: 'simulado' } : prev));
          });
        }
      } catch {
        setPlayer((prev) => (prev.trackId === track.id ? { ...prev, mode: 'simulado' } : prev));
      }
    }
  };

  const playByOffset = (offset) => {
    if (!player.trackId) return;
    const idx = publicTracks.findIndex((t) => t.id === player.trackId);
    if (idx < 0) return;
    const next = publicTracks[idx + offset];
    if (!next) {
      // fim da fila — pausa no lugar
      if (audioRef.current) audioRef.current.pause();
      setPlayer((p) => ({ ...p, isPlaying: false }));
      return;
    }
    playTrackId(next);
  };
  playByOffsetRef.current = playByOffset;

  // listeners do elemento de áudio (progresso real e fim de faixa)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    const onTime = () =>
      setPlayer((p) => (p.mode === 'audio' ? { ...p, position: audio.currentTime } : p));
    const onEnded = () => playByOffsetRef.current(1);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('ended', onEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // sincroniza play/pause com o elemento de áudio
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || player.mode !== 'audio' || !playingTrack) return;
    if (player.isPlaying) {
      const request = audio.play();
      if (request && typeof request.catch === 'function') {
        request.catch(() => setPlayer((prev) => ({ ...prev, mode: 'simulado' })));
      }
    } else {
      audio.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.isPlaying, player.mode, player.trackId]);

  // tique do tempo no modo simulado (sem MP3 cadastrado)
  useEffect(() => {
    if (!player.isPlaying || player.mode !== 'simulado' || !playingTrack) return undefined;
    const total = Number(playingTrack.duration) || 0;
    if (total <= 0) return undefined;
    const timer = setTimeout(() => {
      const nextPos = Math.floor(player.position) + 1;
      if (nextPos >= total) {
        playByOffsetRef.current(1);
      } else {
        setPlayer((p) => ({ ...p, position: nextPos }));
      }
    }, 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.position, player.isPlaying, player.mode, playingTrack && playingTrack.id]);

  const togglePlay = () => {
    if (!playingTrack) return;
    setPlayer((p) => ({ ...p, isPlaying: !p.isPlaying }));
  };

  const audioDuration =
    player.mode === 'audio' && audioRef.current && audioRef.current.duration
      ? audioRef.current.duration
      : null;
  const totalSec = audioDuration || (playingTrack ? Number(playingTrack.duration) || 0 : 0);

  const queueIndex = publicTracks.findIndex((t) => t.id === player.trackId);
  const hasNext = queueIndex >= 0 && queueIndex < publicTracks.length - 1;
  const hasPrev = queueIndex > 0;

  const seek = (sec) => {
    const clamped = Math.max(0, Math.min(Math.round(sec), Math.max(1, totalSec) - 1));
    setPlayer((p) => ({ ...p, position: clamped }));
    if (player.mode === 'audio' && audioRef.current) {
      try {
        audioRef.current.currentTime = clamped;
      } catch {
        /* faixa ainda não carregada — o estado visual já é atualizado */
      }
    }
  };

  const closePlayer = () => {
    if (audioRef.current) audioRef.current.pause();
    setPlayer({ trackId: null, isPlaying: false, position: 0, mode: 'simulado' });
  };

  const playAlbum = (album) => {
    const first = publicTracks
      .filter((t) => t.album === album.title)
      .sort((a, b) => (a.order || 0) - (b.order || 0))[0];
    if (first) playTrackId(first);
    else showToast('Este álbum ainda não tem faixas publicadas.', 'info');
  };

  const playAllFavorites = () => {
    const first = publicTracks.find((t) => favorites.includes(t.id));
    if (first) playTrackId(first);
  };

  /* ================= catálogo (painel) ================= */

  const addTrack = (data) => setTracks((prev) => [...prev, { ...data, id: uid(prev), plays: 0 }]);
  const updateTrack = (id, patch) =>
    setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  const deleteTrack = (id) => {
    if (player.trackId === id) closePlayer();
    setTracks((prev) => prev.filter((t) => t.id !== id));
  };

  const addAlbum = (data) => setAlbums((prev) => [...prev, { ...data, id: uid(prev) }]);
  const updateAlbum = (id, patch) => {
    const current = albums.find((a) => a.id === id);
    setAlbums((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    // renomear o álbum atualiza as faixas vinculadas
    if (current && current.title !== patch.title) {
      setTracks((prev) =>
        prev.map((t) => (t.album === current.title ? { ...t, album: patch.title } : t))
      );
    }
  };
  const deleteAlbum = (id) => setAlbums((prev) => prev.filter((a) => a.id !== id));

  const addProduct = (data) => setProducts((prev) => [...prev, { ...data, id: uid(prev) }]);
  const updateProduct = (id, patch) =>
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const deleteProduct = (id) => setProducts((prev) => prev.filter((p) => p.id !== id));

  const advanceOrder = (id) =>
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const idx = ORDER_STATUS_FLOW.indexOf(o.status);
        const next = ORDER_STATUS_FLOW[Math.min(idx + 1, ORDER_STATUS_FLOW.length - 1)];
        return { ...o, status: next };
      })
    );

  /* ================= loja ================= */

  const handleBuy = (product) => {
    if (product.stock <= 0 || buyingId) return;
    setBuyingId(product.id);
    // micro-latência para feedback de "Processando…" e pedido consistente
    setTimeout(() => {
      setOrders((prev) => [
        {
          id: uid(prev),
          productId: product.id,
          productName: product.name,
          quantity: 1,
          unitPrice: product.price,
          total: product.price,
          date: new Date().toISOString(),
          status: 'Processando',
        },
        ...prev,
      ]);
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, stock: p.stock - 1 } : p)));
      setBuyingId(null);
      showToast(`Pedido confirmado: ${product.name}. Acompanhe no Painel > Pedidos.`, 'success');
    }, 400);
  };

  /* ================= navegação ================= */

  const openAlbum = (albumId) => {
    setSelectedAlbumId(albumId);
    setCurrentPage('albums');
  };

  const toggleFavorite = (id) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  /* ================= render ================= */

  if (!session) {
    return (
      <>
        <Login onLogin={(email) => setSession({ email })} artistName={config.artistName} />
        <Toast toast={toast} playerActive={false} />
      </>
    );
  }

  return (
    <>
      <Layout
        currentPage={currentPage}
        setCurrentPage={(page) => {
          setCurrentPage(page);
          if (page !== 'albums') setSelectedAlbumId(null);
        }}
        onLogout={() => setSession(null)}
        artistName={config.artistName}
        userEmail={session.email}
        hasPlayer={Boolean(playingTrack)}
      >
        {currentPage === 'home' && (
          <Home
            config={config}
            albums={publicAlbums}
            tracks={publicTracks}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onPlayTrack={playTrackId}
            playingTrackId={player.trackId}
            isPlaying={player.isPlaying}
            onTogglePlay={togglePlay}
            setCurrentPage={setCurrentPage}
            onOpenAlbum={openAlbum}
          />
        )}

        {currentPage === 'tracks' && (
          <TracksPage
            tracks={publicTracks}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onPlayTrack={playTrackId}
            playingTrackId={player.trackId}
            isPlaying={player.isPlaying}
            onTogglePlay={togglePlay}
          />
        )}

        {currentPage === 'albums' && (
          <AlbumsPage
            albums={publicAlbums}
            tracks={publicTracks}
            selectedAlbumId={selectedAlbumId}
            onSelectAlbum={setSelectedAlbumId}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onPlayTrack={playTrackId}
            onPlayAlbum={playAlbum}
            playingTrackId={player.trackId}
            isPlaying={player.isPlaying}
            onTogglePlay={togglePlay}
          />
        )}

        {currentPage === 'favorites' && (
          <FavoritesPage
            tracks={publicTracks}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onPlayTrack={playTrackId}
            onPlayAll={playAllFavorites}
            setCurrentPage={setCurrentPage}
            playingTrackId={player.trackId}
            isPlaying={player.isPlaying}
            onTogglePlay={togglePlay}
          />
        )}

        {currentPage === 'store' && (
          <StorePage products={publicProducts} onBuy={handleBuy} buyingId={buyingId} />
        )}

        {currentPage === 'admin' && (
          <AdminPanel
            config={config}
            onSaveConfig={setConfig}
            tracks={tracks}
            albums={albums}
            products={products}
            orders={orders}
            favorites={favorites}
            onAddTrack={addTrack}
            onUpdateTrack={updateTrack}
            onDeleteTrack={deleteTrack}
            onAddAlbum={addAlbum}
            onUpdateAlbum={updateAlbum}
            onDeleteAlbum={deleteAlbum}
            onAddProduct={addProduct}
            onUpdateProduct={updateProduct}
            onDeleteProduct={deleteProduct}
            onAdvanceOrder={advanceOrder}
            showToast={showToast}
          />
        )}
      </Layout>

      {playingTrack && (
        <PlayerBar
          track={playingTrack}
          isPlaying={player.isPlaying}
          positionSec={player.position}
          totalSec={totalSec}
          isRealAudio={player.mode === 'audio'}
          onTogglePlay={togglePlay}
          onNext={() => playByOffset(1)}
          onPrev={() => playByOffset(-1)}
          onSeek={seek}
          onClose={closePlayer}
          hasNext={hasNext}
          hasPrev={hasPrev}
        />
      )}

      <Toast toast={toast} playerActive={Boolean(playingTrack)} />
    </>
  );
}
