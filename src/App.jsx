import React, { useState } from 'react';
import Login from './components/Login';
import Layout from './components/Layout';
import Home from './components/Home';
import TracksPage from './components/TracksPage';
import AlbumsPage from './components/AlbumsPage';
import FavoritesPage from './components/FavoritesPage';
import StorePage from './components/StorePage';
import AdminPanel from './components/AdminPanel';
import {
  INITIAL_ALBUMS,
  INITIAL_TRACKS,
  INITIAL_PRODUCTS,
  INITIAL_SITE_CONFIG,
} from './data/mockData';

export default function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [currentPage, setCurrentPage] = useState('home');
  const [favorites, setFavorites] = useState([]);
  const [playingTrack, setPlayingTrack] = useState(null);

  const [config, setConfig] = useState(INITIAL_SITE_CONFIG);
  const [albums] = useState(INITIAL_ALBUMS);
  const [tracks] = useState(INITIAL_TRACKS);
  const [products] = useState(INITIAL_PRODUCTS);

  const toggleFavorite = (id) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handlePlayTrack = (track) => {
    setPlayingTrack(track);
  };

  if (!loggedIn) {
    return <Login onLogin={() => setLoggedIn(true)} />;
  }

  return (
    <>
      <Layout
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        onLogout={() => setLoggedIn(false)}
      >
        {currentPage === 'home' && (
          <Home
            config={config}
            albums={albums}
            tracks={tracks}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onPlayTrack={handlePlayTrack}
            setCurrentPage={setCurrentPage}
          />
        )}

        {currentPage === 'tracks' && (
          <TracksPage
            tracks={tracks}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onPlayTrack={handlePlayTrack}
          />
        )}

        {currentPage === 'albums' && (
          <AlbumsPage albums={albums} setCurrentPage={setCurrentPage} />
        )}

        {currentPage === 'favorites' && (
          <FavoritesPage
            tracks={tracks}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onPlayTrack={handlePlayTrack}
          />
        )}

        {currentPage === 'store' && <StorePage products={products} />}

        {currentPage === 'admin' && (
          <AdminPanel
            config={config}
            onSaveConfig={setConfig}
            tracks={tracks}
            albums={albums}
            products={products}
          />
        )}
      </Layout>

      {/* Mini Player flutuante quando uma faixa é clicada */}
      {playingTrack && (
        <div className="fixed bottom-4 right-4 bg-[#18181c] border border-[#2e2e38] rounded-2xl px-4 py-3 flex items-center gap-4 shadow-2xl z-50">
          <div className="text-xs">
            <p className="font-bold text-white">{playingTrack.title}</p>
            <p className="text-[11px] text-zinc-400">{playingTrack.album}</p>
          </div>
          <button
            onClick={() => setPlayingTrack(null)}
            className="text-xs text-zinc-400 hover:text-white px-2 py-1 rounded-lg bg-[#222228]"
          >
            Fechar
          </button>
        </div>
      )}
    </>
  );
}