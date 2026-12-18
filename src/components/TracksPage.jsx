import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import TrackTable from './TrackTable';
import { normalizeText } from '../utils/format';

/**
 * Catálogo completo de faixas com busca sem acentuação/caixa
 * ("verdade" encontra "Verdade", "album" encontra "Álbum").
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
  const published = tracks.filter((t) => t.published !== false);
  const normalizedQuery = normalizeText(query);
  const filtered = normalizedQuery
    ? published.filter((t) => normalizeText(`${t.title} ${t.album}`).includes(normalizedQuery))
    : published;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-6xl mx-auto">
      <h1 className="text-lg font-extrabold text-white mb-1">Faixas</h1>
      <p className="text-xs text-zinc-400 mb-4">
        {filtered.length} de {published.length} faixas
      </p>

      <div className="mb-4">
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

      <TrackTable
        tracks={filtered}
        favorites={favorites}
        onToggleFavorite={onToggleFavorite}
        onPlayTrack={onPlayTrack}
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
