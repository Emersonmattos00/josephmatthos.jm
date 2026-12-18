import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import TrackTable from './TrackTable';
import { normalizeText } from '../utils/format';

/**
 * Lista de faixas com busca (agora sem acentuação obrigatória —
 * "albuns" encontra "Álbuns") e estado vazio amigável.
 */
export default function TracksPage({
  tracks,
  favorites,
  onToggleFavorite,
  onPlayTrack,
  playingTrackId,
  isPlaying,
  onTogglePlay,
}) {
  const [query, setQuery] = useState('');
  const normalizedQuery = normalizeText(query);

  const filtered = tracks.filter(
    (t) =>
      normalizeText(t.title).includes(normalizedQuery) ||
      normalizeText(t.album).includes(normalizedQuery)
  );

  return (
    <div className="p-8">
      <h1 className="text-xl font-bold text-white mb-4">Faixas</h1>

      <div className="mb-5">
        <label htmlFor="track-search" className="block text-[11px] text-zinc-400 mb-1.5">
          Buscar
        </label>
        <div className="relative max-w-xs">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500"
            aria-hidden="true"
          />
          <input
            id="track-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nome da faixa ou do álbum"
            aria-label="Buscar faixa ou álbum"
            className="w-full bg-[#121215] border border-[#27272e] rounded-xl pl-9 pr-9 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center text-zinc-400 hover:text-white transition"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="text-[11px] text-zinc-500 mt-2" aria-live="polite">
          {filtered.length} de {tracks.length} faixas
        </p>
      </div>

      <TrackTable
        tracks={filtered}
        favorites={favorites}
        onToggleFavorite={onToggleFavorite}
        onPlayTrack={onPlayTrack}
        playingTrackId={playingTrackId}
        isPlaying={isPlaying}
        onTogglePlay={onTogglePlay}
        emptyMessage={
          query
            ? `Nenhuma faixa encontrada para "${query}".`
            : 'Nenhuma faixa publicada ainda.'
        }
        emptyHint={
          query ? 'Tente outro termo ou limpe a busca para ver todo o catálogo.' : null
        }
      />
    </div>
  );
}
