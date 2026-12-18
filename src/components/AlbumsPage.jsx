import React from 'react';

export default function AlbumsPage({ albums, setCurrentPage }) {
  return (
    <div className="p-8">
      <h1 className="text-xl font-bold text-white mb-6">Álbuns</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {albums.map((album) => (
          <div
            key={album.id}
            onClick={() => setCurrentPage('tracks')}
            className="bg-[#121215] border border-[#1f1f24] hover:border-[#2f2f38] rounded-2xl p-6 flex flex-col items-center text-center cursor-pointer transition"
          >
            <img
              src={album.cover}
              alt={album.title}
              className="w-16 h-16 rounded-lg object-cover mb-3 shadow"
            />
            <h3 className="text-xs font-bold text-white">{album.title}</h3>
            <p className="text-[11px] text-zinc-400 mt-1">
              {album.year} · {album.tracksCount} faixas
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}