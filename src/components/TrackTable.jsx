import { useMemo, useState } from 'react';
import { Play, Heart, ListPlus, Clock } from 'lucide-react';
import { formatSeconds, parseDuration } from '../utils/format';

const COLUMNS = [
  { key: 'title', label: 'Faixa', align: 'left', sortable: true },
  { key: 'album', label: 'Álbum', align: 'left', sortable: true },
  { key: 'plays', label: 'Plays', align: 'center', sortable: true },
  { key: 'duration', label: 'Duração', align: 'right', sortable: true },
];

/**
 * Tabela de faixas única, reutilizada por Home, Faixas, Favoritos e
 * detalhe de álbum (antes havia 3 cópias do mesmo JSX no projeto).
 * Inclui ordenação por coluna, destaque da faixa em reprodução,
 * estados vazios e rótulos de acessibilidade.
 */
export default function TrackTable({
  tracks,
  favorites,
  onToggleFavorite,
  onPlayTrack,
  onAddToPlaylist = null,
  onRent = null,
  playingTrackId = null,
  isPlaying = false,
  onTogglePlay = null,
  emptyMessage = 'Nenhuma faixa encontrada.',
  emptyHint = null,
}) {
  const [sort, setSort] = useState({ key: null, dir: 'asc' });

  const sorted = useMemo(() => {
    if (!sort.key) return tracks;
    const factor = sort.dir === 'asc' ? 1 : -1;
    return [...tracks].sort((a, b) => {
      if (sort.key === 'duration')
        return (parseDuration(a.duration) - parseDuration(b.duration)) * factor;
      if (sort.key === 'plays')
        return ((Number(a.plays) || 0) - (Number(b.plays) || 0)) * factor;
      return String(a[sort.key] ?? '').localeCompare(String(b[sort.key] ?? ''), 'pt-BR') * factor;
    });
  }, [tracks, sort]);

  const handleSort = (key) => {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
  };

  return (
    <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl overflow-auto max-h-[70vh]">
      <table className="w-full text-left border-collapse min-w-[560px]">
        <thead>
          <tr className="border-b border-[#1f1f24] text-[11px] text-zinc-400">
            {COLUMNS.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`sticky top-0 z-10 bg-[#121215] py-3 px-4 font-medium ${col.align === 'center' ? 'text-center' : ''} ${
                  col.align === 'right' ? 'text-right' : ''
                }`}
                aria-sort={
                  sort.key === col.key
                    ? sort.dir === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : undefined
                }
              >
                {col.sortable ? (
                  <button
                    type="button"
                    onClick={() => handleSort(col.key)}
                    className="inline-flex items-center gap-1 hover:text-white transition"
                    aria-label={`Ordenar por ${col.label}${
                      sort.key === col.key
                        ? sort.dir === 'asc'
                          ? ' (crescente; clique para decrescente)'
                          : ' (decrescente; clique para crescente)'
                        : ''
                    }`}
                  >
                    {col.label}
                    <span className="text-[9px] opacity-70" aria-hidden="true">
                      {sort.key === col.key ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}
                    </span>
                  </button>
                ) : (
                  col.label
                )}
              </th>
            ))}
            <th scope="col" className="sticky top-0 z-10 bg-[#121215] py-3 px-4 w-10">
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1b1b20] text-xs">
          {sorted.length === 0 ? (
            <tr>
              <td colSpan={COLUMNS.length + 1} className="py-10 px-4 text-center text-zinc-400">
                <p>{emptyMessage}</p>
                {emptyHint && <p className="mt-1 text-[11px] text-zinc-500">{emptyHint}</p>}
              </td>
            </tr>
          ) : (
            sorted.map((track) => {
              const isFav = favorites.includes(track.id);
              const isCurrent = playingTrackId === track.id;
              const heartLabel = isFav
                ? `Remover dos favoritos: ${track.title}`
                : `Adicionar aos favoritos: ${track.title}`;
              return (
                <tr
                  key={track.id}
                  className={`transition group ${
                    isCurrent ? 'bg-[#1c1230]' : 'hover:bg-[#18181d]'
                  }`}
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          isCurrent && onTogglePlay
                            ? onTogglePlay()
                            : onPlayTrack(track)
                        }
                        aria-label={
                          isCurrent
                            ? isPlaying
                              ? `Pausar ${track.title}`
                              : `Retomar ${track.title}`
                            : `Tocar ${track.title}`
                        }
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition shrink-0 ${
                          isCurrent
                            ? 'bg-green-600'
                            : 'bg-[#1f1f26] group-hover:bg-green-600'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <span className="eq flex items-end gap-[2px] h-3" aria-hidden="true">
                            <span className="eq-bar w-[3px] bg-white rounded-sm" style={{ animationDelay: '0ms' }} />
                            <span className="eq-bar w-[3px] bg-white rounded-sm" style={{ animationDelay: '150ms' }} />
                            <span className="eq-bar w-[3px] bg-white rounded-sm" style={{ animationDelay: '300ms' }} />
                          </span>
                        ) : isCurrent ? (
                          <Play className="w-3 h-3 fill-white text-white ml-0.5" aria-hidden="true" />
                        ) : (
                          <Play className="w-3 h-3 fill-white text-white ml-0.5 opacity-80 group-hover:opacity-100" aria-hidden="true" />
                        )}
                      </button>
                      <span className={`font-medium ${isCurrent ? 'text-green-300' : 'text-white'}`}>
                        {track.title}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-zinc-400">{track.album || 'Single'}</td>
                  <td className="py-3 px-4 text-center text-zinc-400">{Number(track.plays) || 0}</td>
                  <td className="py-3 px-4 text-right text-zinc-400">
                    {formatSeconds(parseDuration(track.duration))}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span className="inline-flex items-center gap-1">
                      {onRent && (
                        <button
                          type="button"
                          onClick={() => onRent(track)}
                          aria-label={`Alugar ${track.title} ou o álbum`}
                          title="Alugar música ou álbum"
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-300 bg-[#1f1f1f] hover:bg-[#2a2a2a] hover:text-white rounded-full px-2.5 py-1 transition"
                        >
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          Alugar
                        </button>
                      )}
                      {onAddToPlaylist && (
                        <button
                          type="button"
                          onClick={() => onAddToPlaylist(track.id)}
                          aria-label={`Adicionar ${track.title} a uma playlist`}
                          className="text-zinc-400 hover:text-white transition"
                        >
                          <ListPlus className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(track.id)}
                        aria-label={heartLabel}
                        aria-pressed={isFav}
                        className={`transition ${
                          isFav
                            ? 'text-green-500 hover:text-green-400'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isFav ? 'fill-green-500' : ''}`} aria-hidden="true" />
                      </button>
                    </span>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
