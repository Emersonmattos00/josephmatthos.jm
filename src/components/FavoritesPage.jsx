import React from 'react';
import { Heart } from 'lucide-react';
import TrackTable from './TrackTable';
import { formatSeconds } from '../utils/format';

/**
 * Favoritos do usuário. Antes o botão "Comprar..." — digo, o vazio —
 * não oferecia caminho nenhum para descobrir faixas; agora há CTA
 * para explorar o catálogo quando a lista está vazia.
 */
export default function FavoritesPage({
  tracks,
  favorites,
  onToggleFavorite,
  onPlayTrack,
  onPlayAll,
  setCurrentPage,
  playingTrackId,
  isPlaying,
  onTogglePlay,
}) {
  const favTracks = tracks.filter((t) => favorites.includes(t.id));

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold text-white">Favoritos</h1>
        {favTracks.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-zinc-500">
              {favTracks.length} {favTracks.length === 1 ? 'faixa' : 'faixas'} ·{' '}
              {formatSeconds(favTracks.reduce((sum, t) => sum + t.duration, 0))}
            </span>
            <button
              type="button"
              onClick={onPlayAll}
              className="flex items-center gap-2 bg-[#6d28d9] hover:bg-[#7c3aed] text-white text-xs font-medium px-3.5 py-2 rounded-xl transition"
              aria-label="Tocar todas as faixas favoritas"
            >
              Tocar favoritas
            </button>
          </div>
        )}
      </div>

      {favTracks.length === 0 ? (
        <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-12 text-center">
          <Heart className="w-8 h-8 text-zinc-600 mx-auto mb-3" aria-hidden="true" />
          <p className="text-xs text-zinc-400">
            Você ainda não favoritou nenhuma faixa. Toque no coração de uma música para salvá-la aqui.
          </p>
          <button
            type="button"
            onClick={() => setCurrentPage('tracks')}
            className="mt-4 bg-[#18181c] hover:bg-[#27272e] border border-[#2e2e36] text-white text-xs font-medium px-4 py-2 rounded-xl transition"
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
          playingTrackId={playingTrackId}
          isPlaying={isPlaying}
          onTogglePlay={onTogglePlay}
        />
      )}
    </div>
  );
}
