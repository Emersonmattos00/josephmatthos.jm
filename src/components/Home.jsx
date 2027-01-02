import { Play, Sparkles, Share2 } from 'lucide-react';
import TrackTable from './TrackTable';
import SocialLinks from './SocialLinks';
import { albumPlaceholder } from '../utils/format';

/**
 * Página inicial: hero com banner editável no painel, faixas em destaque
 * (as mais tocadas), álbuns e seção sobre o artista.
 */
export default function Home({
  siteConfig,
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
  onNavigate,
  onOpenAlbum,
}) {
  const publishedAlbums = albums.filter((a) => a.published !== false);
  // Faixas de álbuns ocultados não aparecem (mesma regra de Faixas/fila).
  const hiddenAlbumIds = new Set(albums.filter((a) => a.published === false).map((a) => a.id));
  const hiddenAlbumTitles = new Set(
    albums.filter((a) => a.published === false).map((a) => a.title)
  );
  const published = tracks.filter(
    (t) =>
      t.published !== false &&
      (t.albumId == null ? !hiddenAlbumTitles.has(t.album) : !hiddenAlbumIds.has(t.albumId))
  );
  const topTracks = [...published]
    .sort((a, b) => (Number(b.plays) || 0) - (Number(a.plays) || 0))
    .slice(0, 5);
  const highlight = published.find((t) => t.featured) || topTracks[0] || null;
  const totalPlays = published.reduce((sum, t) => sum + (Number(t.plays) || 0), 0);
  const coverOf = (album) => album.cover || albumPlaceholder(album.title);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-8 max-w-6xl mx-auto">
      {/* Hero */}
      <section className="relative rounded-3xl overflow-hidden border border-[#1f1f24]">
        {siteConfig.bannerUrl ? (
          <img
            src={siteConfig.bannerUrl}
            alt=""
            decoding="async"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#1db954] via-[#169c46] to-[#0ea5e9]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090b]/95 via-[#09090b]/75 to-[#09090b]/25" />
        <div className="relative p-6 sm:p-10 lg:p-14 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-green-300 bg-[#0d2b18]/80 border border-green-500/40 rounded-full px-3 py-1">
            <Sparkles className="w-3 h-3" aria-hidden="true" /> Música autoral
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight mt-4 text-white">
            {siteConfig.heroTitle}
          </h1>
          <p className="text-sm text-zinc-300 mt-3 leading-relaxed">
            {siteConfig.heroSubtitle}
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            {highlight && (
              <button
                type="button"
                onClick={() => onPlayTrack(highlight)}
                aria-label={`Ouvir agora: ${highlight.title}`}
                className="inline-flex items-center gap-2 bg-[#1db954] hover:bg-[#1ed760] text-white text-xs font-semibold px-5 py-2.5 rounded-full transition"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" /> Ouvir agora
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('tracks')}
              className="inline-flex items-center gap-2 border border-[#3a3a44] hover:border-zinc-400 bg-[#09090b]/40 text-white text-xs font-semibold px-5 py-2.5 rounded-full transition"
            >
              Explorar faixas
            </button>
          </div>
          <dl className="flex gap-8 mt-8">
            <div>
              <dt className="text-[10px] text-zinc-400 uppercase tracking-wide">Faixas</dt>
              <dd className="text-lg font-bold text-white">{published.length}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-zinc-400 uppercase tracking-wide">Álbuns</dt>
              <dd className="text-lg font-bold text-white">{publishedAlbums.length}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-zinc-400 uppercase tracking-wide">Reproduções</dt>
              <dd className="text-lg font-bold text-white">{totalPlays}</dd>
            </div>
          </dl>
          {/* Redes sociais oficiais — abaixo dos botões e estatísticas,
              alinhado à esquerda, como na referência enviada */}
          <SocialLinks className="mt-7" />
        </div>
      </section>

      {/* Em destaque */}
      <section aria-labelledby="home-destaque">
        <div className="flex items-end justify-between mb-3">
          <h2 id="home-destaque" className="text-base font-bold text-white">
            Em destaque
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('tracks')}
            className="text-[11px] text-green-400 hover:text-green-300 transition"
          >
            Ver todas →
          </button>
        </div>
        <TrackTable
          tracks={topTracks}
          favorites={favorites}
          onToggleFavorite={onToggleFavorite}
          onPlayTrack={onPlayTrack}
          onAddToPlaylist={onAddToPlaylist}
          onRent={onRent}
          playingTrackId={playingTrackId}
          isPlaying={isPlaying}
          onTogglePlay={onTogglePlay}
          emptyMessage="Nenhuma faixa publicada ainda."
          emptyHint="As faixas cadastradas no painel aparecem aqui."
        />
      </section>

      {/* Álbuns */}
      <section aria-labelledby="home-albuns">
        <div className="flex items-end justify-between mb-3">
          <h2 id="home-albuns" className="text-base font-bold text-white">
            Álbuns
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('albums')}
            className="text-[11px] text-green-400 hover:text-green-300 transition"
          >
            Ver todos →
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {publishedAlbums.map((album) => {
            const count = published.filter(
              (t) => t.albumId === album.id || (t.albumId == null && t.album === album.title)
            ).length;
            return (
              <button
                key={album.id}
                type="button"
                onClick={() => onOpenAlbum(album.id)}
                aria-label={`Abrir álbum ${album.title}`}
                className="group relative text-left bg-[#121215] border border-[#1f1f24] rounded-2xl overflow-hidden hover:border-[#3a3a44] transition"
              >
                <span role="button" tabIndex={0} aria-label={`Compartilhar ${album.title}`} title="Compartilhar" onClick={async (e) => { e.stopPropagation(); const slug = album.title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); const url = `${window.location.origin}/album/${slug}`; try { if (navigator.share) await navigator.share({ title: album.title, url }); else await navigator.clipboard.writeText(url); } catch {} }} className="absolute top-2 right-2 z-10 inline-flex items-center justify-center w-9 h-9 bg-black/60 hover:bg-[#2a2a31] text-white rounded-full transition"><Share2 className="w-4 h-4" aria-hidden="true" /></span>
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
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Sobre */}
      <section
        aria-labelledby="home-sobre"
        className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-6 sm:p-8"
      >
        <h2 id="home-sobre" className="text-base font-bold text-white mb-2">
          {siteConfig.aboutTitle}
        </h2>
        <p className="text-sm text-zinc-300 leading-relaxed">{siteConfig.aboutText}</p>
      </section>
    </div>
  );
}
