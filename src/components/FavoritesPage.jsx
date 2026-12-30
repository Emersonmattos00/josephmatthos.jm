import { useEffect, useState } from 'react';
import { Heart, ImagePlus, Trash2 } from 'lucide-react';
import TrackTable from './TrackTable';

/**
 * Faixas favoritas do usuário (persistidas no localStorage).
 * Antes a aba exibia sempre "0 favoritos" porque não lia nenhum estado.
 */
export default function FavoritesPage({
  tracks,
  albums = [],
  favorites,
  onToggleFavorite,
  onPlayTrack,
  onAddToPlaylist,
  onRent,
  playingTrackId,
  isPlaying,
  onTogglePlay,
  onNavigate,
}) {
  const [cover, setCover] = useState(() => {
    try { return localStorage.getItem('jm-favorites-cover') || ''; } catch { return ''; }
  });
  useEffect(() => {
    try {
      if (cover) localStorage.setItem('jm-favorites-cover', cover);
      else localStorage.removeItem('jm-favorites-cover');
    } catch { /* armazenamento indisponível */ }
  }, [cover]);

  const hiddenAlbumIds = new Set(albums.filter((a) => a.published === false).map((a) => a.id));
  const hiddenAlbumTitles = new Set(
    albums.filter((a) => a.published === false).map((a) => a.title)
  );
  const favTracks = tracks.filter(
    (t) =>
      favorites.includes(t.id) &&
      t.published !== false &&
      (t.albumId == null ? !hiddenAlbumTitles.has(t.album) : !hiddenAlbumIds.has(t.albumId))
  );

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-2.5 mb-1">
        <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#1db954] to-[#169c46] flex items-center justify-center">
          <Heart className="w-4 h-4 text-white fill-white" aria-hidden="true" />
        </span>
        <h1 className="text-lg font-extrabold text-white">Favoritos</h1>
      </div>
      <p className="text-xs text-zinc-400 mb-5">
        {favTracks.length} {favTracks.length === 1 ? 'faixa salva' : 'faixas salvas'}
      </p>

      <div className="flex flex-wrap items-center gap-4 mb-6">
        {cover ? (
          <img src={cover} alt="Capa dos Favoritos" className="w-28 h-28 rounded-2xl object-cover border border-[#2c2c34]" />
        ) : (
          <span className="w-28 h-28 rounded-2xl bg-gradient-to-tr from-[#1db954] to-[#169c46] flex items-center justify-center">
            <Heart className="w-10 h-10 text-white fill-white" aria-hidden="true" />
          </span>
        )}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-white">Capa dos Favoritos</p>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200 bg-[#1f1f1f] hover:bg-[#2a2a2a] rounded-full px-3.5 py-1.5 cursor-pointer transition">
              <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
              {cover ? 'Trocar capa' : 'Adicionar capa'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const img = new Image();
                  const url = URL.createObjectURL(file);
                  img.onload = () => {
                    const size = Math.min(512, Math.max(img.width, img.height));
                    const canvas = document.createElement('canvas');
                    canvas.width = size; canvas.height = size;
                    const ctx = canvas.getContext('2d');
                    const side = Math.min(img.width, img.height);
                    ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
                    URL.revokeObjectURL(url);
                    setCover(canvas.toDataURL('image/jpeg', 0.85));
                  };
                  img.src = url;
                }}
              />
            </label>
            {cover && (
              <button
                type="button"
                onClick={() => setCover('')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 bg-[#1f1f1f] hover:bg-[#2a2a2a] hover:text-white rounded-full px-3.5 py-1.5 transition"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Remover capa
              </button>
            )}
          </div>
          <p className="text-[11px] text-zinc-500">Imagem quadrada fica melhor, como capa de álbum.</p>
        </div>
      </div>

      {favTracks.length === 0 ? (
        <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl py-14 text-center">
          <Heart className="w-8 h-8 text-zinc-600 mx-auto" aria-hidden="true" />
          <p className="text-sm text-white font-semibold mt-3">Nenhum favorito ainda</p>
          <p className="text-xs text-zinc-400 mt-1">
            Toque no coração ao lado de uma faixa para salvá-la aqui.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('tracks')}
            className="mt-4 bg-[#1db954] hover:bg-[#1ed760] text-white text-xs font-semibold px-5 py-2.5 rounded-full transition"
          >
            Explorar faixas
          </button>
        </div>
      ) : (
        <TrackTable
          tracks={favTracks}
          favorites={favorites}
          onToggleFavorite={onToggleFavorite}
          onPlayTrack={onPlayTrack}
          onAddToPlaylist={onAddToPlaylist}
          onRent={onRent}
          playingTrackId={playingTrackId}
          isPlaying={isPlaying}
          onTogglePlay={onTogglePlay}
        />
      )}
    </div>
  );
}
