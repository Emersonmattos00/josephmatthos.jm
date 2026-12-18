import React from 'react';
import { Play, Heart } from 'lucide-react';

export default function Home({
  config,
  albums,
  tracks,
  favorites,
  onToggleFavorite,
  onPlayTrack,
  setCurrentPage,
}) {
  const featuredTracks = tracks.slice(0, 8);

  return (
    <div className="pb-16">
      {/* Banner Hero */}
      <div className="relative h-[260px] w-full overflow-hidden border-b border-[#1f1f24]">
        <img
          src={config.bannerUrl}
          alt="Banner"
          className="w-full h-full object-cover object-center brightness-50"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/70 to-transparent" />

        <div className="absolute inset-0 flex flex-col justify-center px-8 max-w-2xl">
          <h1 className="text-2xl font-bold text-white mb-2">
            {config.heroTitle}
          </h1>
          <p className="text-xs text-zinc-300 mb-5 leading-relaxed max-w-lg">
            {config.heroSubtitle}
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentPage('tracks')}
              className="flex items-center gap-2 bg-[#18181c] hover:bg-[#27272e] border border-[#2e2e36] text-white text-xs font-medium px-4 py-2.5 rounded-xl transition"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              Ouvir agora
            </button>
            <button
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
              <div
                key={album.id}
                onClick={() => setCurrentPage('albums')}
                className="bg-[#121215] border border-[#1f1f24] hover:border-[#2f2f38] rounded-2xl p-5 flex flex-col items-center text-center cursor-pointer transition"
              >
                <img
                  src={album.cover}
                  alt={album.title}
                  className="w-14 h-14 rounded-lg object-cover mb-3 shadow"
                />
                <h3 className="text-xs font-bold text-white">{album.title}</h3>
                <p className="text-[11px] text-zinc-400 mt-1">
                  {album.year} · {album.tracksCount} faixas
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Faixas em destaque */}
        <section>
          <h2 className="text-sm font-bold text-white mb-3">
            Faixas em destaque
          </h2>
          <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1f1f24] text-[11px] text-zinc-400">
                  <th className="py-3 px-4 font-medium">Faixa</th>
                  <th className="py-3 px-4 font-medium">Álbum</th>
                  <th className="py-3 px-4 font-medium text-center">Plays</th>
                  <th className="py-3 px-4 font-medium text-right">Duração</th>
                  <th className="py-3 px-4 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1b1b20] text-xs">
                {featuredTracks.map((track) => {
                  const isFav = favorites.includes(track.id);
                  return (
                    <tr
                      key={track.id}
                      className="hover:bg-[#18181d] transition group"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => onPlayTrack(track)}
                            className="w-7 h-7 rounded-full bg-[#1f1f26] group-hover:bg-purple-600 flex items-center justify-center transition shrink-0"
                          >
                            <Play className="w-3 h-3 fill-white text-white ml-0.5" />
                          </button>
                          <span className="font-medium text-white">
                            {track.title}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-zinc-400">{track.album}</td>
                      <td className="py-3 px-4 text-center text-zinc-400">
                        {track.plays}
                      </td>
                      <td className="py-3 px-4 text-right text-zinc-400">
                        {track.duration}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => onToggleFavorite(track.id)}
                          className="text-zinc-400 hover:text-white transition"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              isFav ? 'fill-purple-500 text-purple-500' : ''
                            }`}
                          />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Sobre o artista */}
        <section>
          <h2 className="text-sm font-bold text-white mb-3">
            {config.aboutTitle}
          </h2>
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