import React from 'react';
import { Play, Heart, Star } from 'lucide-react';
import TrackTable from './TrackTable';
import { formatSeconds } from '../utils/format';

/**
 * Página inicial.
 * - "Faixas em destaque" usa a flag Destaque cadastrada no painel
 *   (antes era simplesmente as 8 primeiras faixas do array);
 * - Álbuns clicáveis abrem o detalhe do álbum (antes iam para a lista
 *   genérica de faixas, sem filtro);
 * - "Ouvir agora" toca a faixa mais ouvida de verdade.
 */
export default function Home({
  config,
  albums,
  tracks,
  favorites,
  onToggleFavorite,
  onPlayTrack,
  playingTrackId,
  isPlaying,
  onTogglePlay,
  setCurrentPage,
  onOpenAlbum,
}) {
  const featured = tracks.filter((t) => t.featured);
  const featuredTracks = (featured.length > 0 ? featured : [...tracks].sort((a, b) => b.plays - a.plays)).slice(0, 8);
  const topTrack = featuredTracks[0];
  const totalPlays = tracks.reduce((sum, t) => sum + t.plays, 0);

  return (
    <div className="pb-16">
      {/* Banner Hero */}
      <div className="relative h-[260px] w-full overflow-hidden border-b border-[#1f1f24]">
        <img
          src={config.bannerUrl}
          alt=""
          className="w-full h-full object-cover object-center brightness-50"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/70 to-transparent" />

        <div className="absolute inset-0 flex flex-col justify-center px-8 max-w-2xl">
          <h1 className="text-2xl font-bold text-white mb-2">{config.heroTitle}</h1>
          <p className="text-xs text-zinc-300 mb-3 leading-relaxed max-w-lg">
            {config.heroSubtitle}
          </p>
          <p className="text-[11px] text-zinc-400 mb-5">
            {tracks.length} faixas · {albums.length} álbuns · {totalPlays} reproduções
          </p>
          <div className="flex items-center gap-3">
            {topTrack && (
              <button
                type="button"
                onClick={() => onPlayTrack(topTrack)}
                className="flex items-center gap-2 bg-[#18181c] hover:bg-[#27272e] border border-[#2e2e36] text-white text-xs font-medium px-4 py-2.5 rounded-xl transition"
              >
                <Play className="w-3.5 h-3.5 fill-white" aria-hidden="true" />
                Ouvir agora
              </button>
            )}
            <button
              type="button"
              onClick={() => setCurrentPage('store')}
              className="bg-[#18181c] hover:bg-[#27272e] border border-[#2e2e36] text-white text-xs font-medium px-4 py-2.5 rounded-xl transition"
            >
              Ver a loja
            </button>
          </div>
        </div>
      </div>

      <div className="px-8 pt-6 space-y-8">
        {/* Álbuns */}
        <section>
          <h2 className="text-sm font-bold text-white mb-3">Álbuns</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {albums.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => onOpenAlbum(album.id)}
                aria-label={`Ver álbum ${album.title}`}
                className="bg-[#121215] border border-[#1f1f24] hover:border-[#2f2f38] rounded-2xl p-5 flex flex-col items-center text-center transition"
              >
                <img
                  src={album.cover}
                  alt={`Capa do álbum ${album.title}`}
                  className="w-14 h-14 rounded-lg object-cover mb-3 shadow"
                />
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  {album.featured && (
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" aria-label="Destaque" />
                  )}
                  {album.title}
                </h3>
                <p className="text-[11px] text-zinc-400 mt-1">
                  {album.year} · {tracks.filter((t) => t.album === album.title).length} faixas
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Faixas em destaque */}
        <section>
          <h2 className="text-sm font-bold text-white mb-3">
            {featured.length > 0 ? 'Faixas em destaque' : 'Faixas mais ouvidas'}
          </h2>
          <TrackTable
            tracks={featuredTracks}
            favorites={favorites}
            onToggleFavorite={onToggleFavorite}
            onPlayTrack={onPlayTrack}
            playingTrackId={playingTrackId}
            isPlaying={isPlaying}
            onTogglePlay={onTogglePlay}
          />
          <p className="text-[11px] text-zinc-500 mt-2">
            Duração total: {formatSeconds(featuredTracks.reduce((sum, t) => sum + t.duration, 0))}
          </p>
        </section>

        {/* Sobre o artista */}
        <section>
          <h2 className="text-sm font-bold text-white mb-3">{config.aboutTitle}</h2>
          <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-5 text-xs text-zinc-300 leading-relaxed">
            {config.aboutText}
          </div>
        </section>

        {/* Rodapé */}
        <footer className="text-center text-[11px] text-zinc-500 pt-4">
          {config.footerText}
        </footer>
      </div>
    </div>
  );
}
