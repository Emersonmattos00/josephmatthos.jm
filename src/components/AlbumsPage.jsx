import { ArrowLeft, Play, Disc3, Share2, Clock } from 'lucide-react';
import TrackTable from './TrackTable';
import { albumPlaceholder, formatSeconds, parseDuration } from '../utils/format';

/**
 * Álbuns em grade + visualização de detalhe com as faixas do álbum
 * (antes, clicar em um álbum não filtrava as faixas).
 */
export default function AlbumsPage({
  albums,
  tracks,
  favorites,
  onToggleFavorite,
  onPlayTrack,
  onAddToPlaylist,
  onRent,
  playingTrackId,
  isPlaying,
  onTogglePlay,
  selectedAlbumId,
  onOpenAlbum,
  onCloseAlbum,
}) {
  const publishedAlbums = albums.filter((a) => a.published !== false);
  const coverOf = (album) => album.cover || albumPlaceholder(album.title);

  // Álbum ocultado não abre pelo detalhe (mesmo se estava selecionado
  // quando o admin o despublicou).
  const album = publishedAlbums.find((a) => a.id === selectedAlbumId) || null;
  // Relacionamento por albumId (estável em renomeação); fallback ao título
  // para dados locais criados antes de albumId existir.
  const albumTracks = album
    ? tracks
        .filter(
          (t) =>
            (t.albumId === album.id || (t.albumId == null && t.album === album.title)) &&
            t.published !== false
        )
        .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
    : [];

  if (album) {
    const totalDuration = albumTracks.reduce((sum, t) => sum + parseDuration(t.duration), 0);
    const totalPlays = albumTracks.reduce((sum, t) => sum + (Number(t.plays) || 0), 0);
    const firstTrack = albumTracks[0];
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-6xl mx-auto space-y-6">
        <button
          type="button"
          onClick={onCloseAlbum}
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Todos os álbuns
        </button>

        <section className="flex flex-col sm:flex-row gap-5 sm:gap-7 items-start bg-[#121215] border border-[#1f1f24] rounded-2xl p-5 sm:p-7">
          <img
            src={coverOf(album)}
            alt={`Capa do álbum ${album.title}`}
            width={192}
            height={192}
            decoding="async"
            onError={(e) => {
              if (!e.currentTarget.src.startsWith('data:')) {
                e.currentTarget.src = albumPlaceholder(album.title);
              }
            }}
            className="w-40 h-40 sm:w-48 sm:h-48 rounded-xl object-cover shadow-2xl shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-widest text-green-400 font-semibold">
              Álbum
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white mt-1">{album.title}</h1>
            {album.description && (
              <p className="text-sm text-zinc-400 mt-1">{album.description}</p>
            )}
            <p className="text-[11px] text-zinc-500 mt-2">
              {album.year} · {albumTracks.length} {albumTracks.length === 1 ? 'faixa' : 'faixas'} ·{' '}
              {formatSeconds(totalDuration)} · {totalPlays} reproduções
            </p>
            {firstTrack && (
              <button
                type="button"
                onClick={() => onPlayTrack(firstTrack)}
                aria-label={`Tocar álbum ${album.title}`}
                className="mt-4 inline-flex items-center justify-center w-12 h-12 bg-[#1db954] hover:bg-[#1ed760] hover:scale-105 text-black rounded-full transition" title="Tocar álbum"
              >
                <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              </button>
            )}
            {firstTrack && onRent && (
              <button type="button" onClick={() => onRent(firstTrack, 'album')} className="mt-4 ml-2 inline-flex items-center justify-center w-10 h-10 bg-[#2a2a31] hover:bg-[#3a3a44] text-white rounded-full transition" aria-label="Alugar álbum" title="Alugar álbum"><Clock className="w-4 h-4" aria-hidden="true" /></button>
            )}
            <button type="button" onClick={async () => { const slug = album.title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); const url = `${window.location.origin}/album/${slug}`; try { if (navigator.share) await navigator.share({ title: album.title, url }); else await navigator.clipboard.writeText(url); } catch {} }} className="mt-4 ml-2 inline-flex items-center justify-center w-10 h-10 bg-[#2a2a31] hover:bg-[#3a3a44] text-white rounded-full transition" aria-label="Compartilhar álbum" title="Compartilhar"><Share2 className="w-4 h-4" aria-hidden="true" /></button>
          </div>
        </section>

        <TrackTable
          tracks={albumTracks}
          favorites={favorites}
          onToggleFavorite={onToggleFavorite}
          onPlayTrack={onPlayTrack}
          onAddToPlaylist={onAddToPlaylist}
          onRent={onRent}
          playingTrackId={playingTrackId}
          isPlaying={isPlaying}
          onTogglePlay={onTogglePlay}
          emptyMessage="Este álbum ainda não tem faixas publicadas."
          emptyHint="Adicione faixas com este nome de álbum no painel."
        />
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-6xl mx-auto">
      <h1 className="text-lg font-extrabold text-white mb-1">Álbuns</h1>
      <p className="text-xs text-zinc-400 mb-5">Toque em um álbum para ver as faixas.</p>
      {publishedAlbums.length === 0 ? (
        <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl py-14 text-center">
          <Disc3 className="w-8 h-8 text-zinc-600 mx-auto" aria-hidden="true" />
          <p className="text-sm text-white font-semibold mt-3">Nenhum álbum publicado</p>
          <p className="text-xs text-zinc-400 mt-1">Os álbuns do painel aparecem aqui.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {publishedAlbums.map((album) => {
            const count = tracks.filter(
              (t) =>
                (t.albumId === album.id || (t.albumId == null && t.album === album.title)) &&
                t.published !== false
            ).length;
            return (
              <button
                key={album.id}
                type="button"
                onClick={() => onOpenAlbum(album.id)}
                aria-label={`Abrir álbum ${album.title}`}
                className="group text-left bg-[#121215] border border-[#1f1f24] rounded-2xl overflow-hidden hover:border-[#3a3a44] transition"
              >
                <div className="aspect-square overflow-hidden">
                  <img
                    src={coverOf(album)}
                    alt=""
                    width={400}
                    height={400}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      if (!e.currentTarget.src.startsWith('data:')) {
                        e.currentTarget.src = albumPlaceholder(album.title);
                      }
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="p-3.5">
                  <p className="text-xs font-bold text-white truncate">{album.title}</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    {album.year} · {count} {count === 1 ? 'faixa' : 'faixas'}
                  </p>
                  {onRent && (
                    <span role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); const ft = tracks.find((t) => (t.albumId === album.id || (t.albumId == null && t.album === album.title)) && t.published !== false); if (ft) onRent(ft, 'album'); }} className="mt-2 inline-flex items-center justify-center w-9 h-9 bg-[#2a2a31] hover:bg-[#3a3a44] text-white rounded-full transition" aria-label="Alugar álbum" title="Alugar álbum"><Clock className="w-4 h-4" aria-hidden="true" /></span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
