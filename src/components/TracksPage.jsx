import React, { useState } from 'react';
import { Play, Heart, Search } from 'lucide-react';

export default function TracksPage({
  tracks,
  favorites,
  onToggleFavorite,
  onPlayTrack,
}) {
  const [query, setQuery] = useState('');

  const filtered = tracks.filter(
    (t) =>
      t.title.toLowerCase().includes(query.toLowerCase()) ||
      t.album.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="p-8">
      <h1 className="text-xl font-bold text-white mb-4">Faixas</h1>

      <div className="mb-5">
        <label className="block text-[11px] text-zinc-400 mb-1.5">Buscar</label>
        <div className="relative max-w-xs">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nome da faixa ou do álbum"
            className="w-full bg-[#121215] border border-[#27272e] rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
          />
        </div>
      </div>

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
            {filtered.map((track) => {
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
    </div>
  );
}