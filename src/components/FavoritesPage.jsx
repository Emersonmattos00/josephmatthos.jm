import { Heart } from 'lucide-react';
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
        <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#6d28d9] to-[#4f46e5] flex items-center justify-center">
          <Heart className="w-4 h-4 text-white fill-white" aria-hidden="true" />
        </span>
        <h1 className="text-lg font-extrabold text-white">Favoritos</h1>
      </div>
      <p className="text-xs text-zinc-400 mb-5">
        {favTracks.length} {favTracks.length === 1 ? 'faixa salva' : 'faixas salvas'}
      </p>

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
            className="mt-4 bg-[#6d28d9] hover:bg-[#7c3aed] text-white text-xs font-semibold px-5 py-2.5 rounded-full transition"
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
