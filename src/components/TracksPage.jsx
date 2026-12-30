import { Search, X } from 'lucide-react';
import TrackTable from './TrackTable';
import { normalizeText } from '../utils/format';
import { useLocalStorage } from '../hooks/useLocalStorage';

/**
 * Catálogo completo de faixas com busca sem acentuação/caixa
 * ("verdade" encontra "Verdade", "album" encontra "Álbum").
 * A busca e o filtro de disponibilidade persistem no navegador —
 * voltar de outra página mantém o estado. Faixas de álbuns ocultos
 * pelo administrador também ficam fora da listagem.
 */
export default function TracksPage({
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
}) {
  const [query, setQuery] = useLocalStorage('tracksSearch', '', {
    sanitize: (v) => (typeof v === 'string' ? v : ''),
  });
  const [availability, setAvailability] = useLocalStorage('tracksAvailability', 'all', {
    sanitize: (v) => (['all', 'audio', 'simulado'].includes(v) ? v : 'all'),
  });

  // Álbuns ocultados pelo admin escondem suas faixas (por albumId, com
  // fallback ao título para dados locais antigos).
  const hiddenAlbumIds = new Set(
    albums.filter((a) => a.published === false).map((a) => a.id)
  );
  const hiddenAlbumTitles = new Set(
    albums.filter((a) => a.published === false).map((a) => a.title)
  );
  const albumVisible = (t) =>
    t.albumId == null ? !hiddenAlbumTitles.has(t.album) : !hiddenAlbumIds.has(t.albumId);

  const visible = tracks.filter((t) => t.published !== false && albumVisible(t));
  const byAvailability =
    availability === 'audio'
      ? visible.filter((t) => t.audioUrl)
      : availability === 'simulado'
        ? visible.filter((t) => !t.audioUrl)
        : visible;
  const normalizedQuery = normalizeText(query);
  const filtered = normalizedQuery
    ? byAvailability.filter((t) => normalizeText(`${t.title} ${t.album}`).includes(normalizedQuery))
    : byAvailability;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-6xl mx-auto">
      <h1 className="text-lg font-extrabold text-white mb-1">Faixas</h1>
      <p className="text-xs text-zinc-400 mb-4" aria-live="polite">
        {filtered.length} de {visible.length} faixas
      </p>

      <div className="mb-4 flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <label htmlFor="track-search" className="block text-[11px] text-zinc-300 mb-1.5">
            Buscar por título ou álbum
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="track-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ex.: Verdade, Ouro, Tempo…"
              className="w-full bg-[#121215] border border-[#27272e] focus:border-purple-500 rounded-xl pl-10 pr-9 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none transition"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpar busca"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white transition"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <div className="sm:w-44">
          <label htmlFor="track-availability" className="block text-[11px] text-zinc-300 mb-1.5">
            Disponibilidade
          </label>
          <select
            id="track-availability"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            className="w-full bg-[#121215] border border-[#27272e] focus:border-purple-500 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none transition"
          >
            <option value="all">Todas</option>
            <option value="audio">Com áudio (MP3)</option>
            <option value="simulado">Modo simulado</option>
          </select>
        </div>
      </div>

      <TrackTable
        tracks={filtered}
        favorites={favorites}
        onToggleFavorite={onToggleFavorite}
        onPlayTrack={onPlayTrack}
        onAddToPlaylist={onAddToPlaylist}
          onRent={onRent}
        playingTrackId={playingTrackId}
        isPlaying={isPlaying}
        onTogglePlay={onTogglePlay}
        emptyMessage={query ? `Nenhum resultado para "${query}".` : 'Nenhuma faixa publicada ainda.'}
        emptyHint={
          query
            ? 'Tente outro termo ou limpe a busca.'
            : 'As faixas cadastradas no painel aparecem aqui.'
        }
      />
    </div>
  );
}
