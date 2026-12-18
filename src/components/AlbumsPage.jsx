import React from 'react';
import { ArrowLeft, Play, Star } from 'lucide-react';
import TrackTable from './TrackTable';
import { albumPlaceholder } from '../utils/format';

/**
 * Página de álbuns. Antes: clique no álbum levava à lista geral de faixas,
 * sem filtro nenhum. Agora: cada álbum abre um DETALHE com capa, ano,
 * descrição e apenas as faixas daquele álbum (na ordem cadastrada).
 */
export default function AlbumsPage({
  albums,
  tracks,
  selectedAlbumId,
  onSelectAlbum,
  favorites,
  onToggleFavorite,
  onPlayTrack,
  onPlayAlbum,
  playingTrackId,
  isPlaying,
  onTogglePlay,
}) {
  const album = albums.find((a) => a.id === selectedAlbumId) || null;
  const albumTracks = album
    ? tracks
        .filter((t) => t.album === album.title)
        .sort((a, b) => (a.order || 0) - (b.order || 0))
    : [];

  if (album) {
    return (
      <div className="p-8">
        <button
          type="button"
          onClick={() => onSelectAlbum(null)}
          className="flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition mb-5"
          aria-label="Voltar para a lista de álbuns"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Voltar aos álbuns
        </button>

        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 mb-6">
          <img
            src={album.cover || albumPlaceholder(album.title)}
            alt={`Capa do álbum ${album.title}`}
            className="w-28 h-28 rounded-xl object-cover shadow-2xl"
          />
          <div className="text-center sm:text-left">
            <p className="text-[11px] text-purple-400 font-medium flex items-center gap-1.5 justify-center sm:justify-start">
              {album.featured && (
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" aria-label="Álbum em destaque" />
              )}
              Álbum
            </p>
            <h1 className="text-xl font-bold text-white mt-1">{album.title}</h1>
            {album.description && (
              <p className="text-xs text-zinc-400 mt-1">{album.description}</p>
            )}
            <p className="text-[11px] text-zinc-500 mt-1">
              {album.year} · {albumTracks.length}{' '}
              {albumTracks.length === 1 ? 'faixa' : 'faixas'}
            </p>
            {albumTracks.length > 0 && (
              <button
                type="button"
                onClick={() => onPlayAlbum(album)}
                className="mt-3 inline-flex items-center gap-2 bg-[#6d28d9] hover:bg-[#7c3aed] text-white text-xs font-medium px-4 py-2 rounded-xl transition"
              >
                <Play className="w-3 h-3 fill-white" aria-hidden="true" />
                Tocar álbum
              </button>
            )}
          </div>
        </div>

        <TrackTable
          tracks={albumTracks}
          favorites={favorites}
          onToggleFavorite={onToggleFavorite}
          onPlayTrack={onPlayTrack}
          playingTrackId={playingTrackId}
          isPlaying={isPlaying}
          onTogglePlay={onTogglePlay}
          emptyMessage="Este álbum ainda não tem faixas publicadas."
        />
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="text-xl font-bold text-white mb-6">Álbuns</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {albums.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectAlbum(item.id)}
            aria-label={`Abrir álbum ${item.title}`}
            className="bg-[#121215] border border-[#1f1f24] hover:border-[#2f2f38] rounded-2xl p-6 flex flex-col items-center text-center transition"
          >
            <img
              src={item.cover || albumPlaceholder(item.title)}
              alt={`Capa do álbum ${item.title}`}
              className="w-16 h-16 rounded-lg object-cover mb-3 shadow"
            />
            <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
              {item.featured && (
                <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" aria-label="Destaque" />
              )}
              {item.title}
            </h3>
            {item.description && (
              <p className="text-[11px] text-zinc-500 mt-0.5">{item.description}</p>
            )}
            <p className="text-[11px] text-zinc-400 mt-1">
              {item.year} ·{' '}
              {tracks.filter((t) => t.album === item.title).length} faixas
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
