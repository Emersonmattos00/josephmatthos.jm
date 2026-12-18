import React from 'react';
import { Play, Heart } from 'lucide-react';

export default function FavoritesPage({
  tracks,
  favorites,
  onToggleFavorite,
  onPlayTrack,
}) {
  const favTracks = tracks.filter((t) => favorites.includes(t.id));

  return (
    <div className="p-8">
      <h1 className="text-xl font-bold text-white mb-5">Favoritos</h1>

      {favTracks.length === 0 ? (
        <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-12 text-center text-xs text-zinc-400">
          Você ainda não favoritou nenhuma faixa. Toque no coração de uma música para salvá-la aqui.
        </div>
      ) : (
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
              {favTracks.map((track) => (
                <tr key={track.id} className="hover:bg-[#18181d]">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => onPlayTrack(track)}
                        className="w-7 h-7 rounded-full bg-[#1f1f26] hover:bg-purple-600 flex items-center justify-center transition"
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
                      className="text-purple-500"
                    >
                      <Heart className="w-4 h-4 fill-purple-500" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}