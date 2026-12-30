import { useMemo, useState } from 'react';
import {
  ListPlus,
  Plus,
  Play,
  Pause,
  Trash2,
  Pencil,
  X,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  Music2,
  ImagePlus,
} from 'lucide-react';
import { formatSeconds, parseDuration } from '../utils/format';

/**
 * Playlists do usuário (v2.7.0) — sistema irmão dos Favoritos:
 * criar, renomear, excluir, reordenar faixas, remover faixa e tocar a
 * playlist como fila de reprodução. Híbrido: sem API tudo vive no
 * navegador; com sessão, sincroniza com o banco (Neon) como os favoritos.
 */
export default function PlaylistsPage({
  playlists,
  tracks,
  onPlayTrack,
  playingTrackId,
  isPlaying,
  onTogglePlay,
  onCreatePlaylist,
  onRenamePlaylist,
  onSetCover,
  onDeletePlaylist,
  onRemoveTrack,
  onMoveTrack,
  onPlayPlaylist,
  playingPlaylistId,
  getCover,
  onNavigate,
  syncedToServer,
}) {
  const [selectedId, setSelectedId] = useState(null);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const trackById = useMemo(() => {
    const map = new Map();
    tracks.forEach((t) => map.set(t.id, t));
    return map;
  }, [tracks]);

  const selected = playlists.find((p) => p.id === selectedId) || null;

  const resolvedTracks = useMemo(() => {
    if (!selected) return [];
    return (selected.trackIds || [])
      .map((id) => trackById.get(id))
      .filter((t) => t && t.published !== false);
  }, [selected, trackById]);

  const submitCreate = (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    onCreatePlaylist(name);
    setNewName('');
    setCreating(false);
  };

  const submitRename = (id) => {
    const name = renameValue.trim();
    if (name) onRenamePlaylist(id, name);
    setRenamingId(null);
  };

  // ------------------------------------------------------------------
  // Detalhe da playlist (editor)
  // ------------------------------------------------------------------
  if (selected) {
    const isPlayingContext = playingPlaylistId === selected.id;
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-6xl mx-auto">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition mb-3"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          Todas as playlists
        </button>

        <div className="flex flex-wrap items-center gap-3 mb-1">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#1db954] to-[#169c46] flex items-center justify-center shrink-0">
            <Music2 className="w-4 h-4 text-white" aria-hidden="true" />
          </span>
          {renamingId === selected.id ? (
            <form onSubmit={(e) => { e.preventDefault(); submitRename(selected.id); }} className="flex items-center gap-2">
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                maxLength={100}
                autoFocus
                aria-label="Novo nome da playlist"
                className="bg-[#18181c] border border-[#3f3f46] rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-green-500"
              />
              <button type="submit" className="text-xs bg-[#1ed760] hover:bg-[#1db954] text-white px-3 py-1.5 rounded-lg font-semibold transition">
                Salvar
              </button>
              <button type="button" onClick={() => setRenamingId(null)} className="text-xs text-zinc-400 hover:text-white px-2 py-1.5">
                Cancelar
              </button>
            </form>
          ) : (
            <>
              <h1 className="text-lg font-extrabold text-white">{selected.name}</h1>
              <button
                type="button"
                onClick={() => { setRenamingId(selected.id); setRenameValue(selected.name); }}
                aria-label={`Renomear playlist ${selected.name}`}
                className="text-zinc-400 hover:text-white transition"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
        <p className="text-xs text-zinc-400 mb-5">
          {resolvedTracks.length} {resolvedTracks.length === 1 ? 'faixa' : 'faixas'} ·{' '}
          {syncedToServer ? 'salva na sua conta' : 'salva neste navegador'}
        </p>

        <div className="flex flex-wrap items-center gap-4 mb-6">
          {selected.cover ? (
            <img src={selected.cover} alt={`Capa da playlist ${selected.name}`} className="w-28 h-28 rounded-2xl object-cover border border-[#2c2c34]" />
          ) : (
            <span className="w-28 h-28 rounded-2xl bg-gradient-to-tr from-[#1db954] to-[#169c46] flex items-center justify-center">
              <Music2 className="w-10 h-10 text-white" aria-hidden="true" />
            </span>
          )}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-white">Capa da playlist</p>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200 bg-[#1f1f1f] hover:bg-[#2a2a2a] rounded-full px-3.5 py-1.5 cursor-pointer transition">
                <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                {selected.cover ? 'Trocar capa' : 'Adicionar capa'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    const img = new Image();
                    const url = URL.createObjectURL(file);
                    img.onload = () => {
                      const size = Math.min(512, Math.max(img.width, img.height));
                      const canvas = document.createElement('canvas');
                      canvas.width = size; canvas.height = size;
                      const ctx = canvas.getContext('2d');
                      const side = Math.min(img.width, img.height);
                      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
                      URL.revokeObjectURL(url);
                      onSetCover?.(selected.id, canvas.toDataURL('image/jpeg', 0.85));
                    };
                    img.src = url;
                  }}
                />
              </label>
              {selected.cover && (
                <button
                  type="button"
                  onClick={() => onSetCover?.(selected.id, '')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 bg-[#1f1f1f] hover:bg-[#2a2a2a] hover:text-white rounded-full px-3.5 py-1.5 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Remover capa
                </button>
              )}
            </div>
            <p className="text-[11px] text-zinc-500">Imagem quadrada fica melhor, como capa de álbum.</p>
          </div>
        </div>

        {resolvedTracks.length === 0 ? (
          <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl py-14 text-center">
            <Music2 className="w-8 h-8 text-zinc-600 mx-auto" aria-hidden="true" />
            <p className="text-sm text-white font-semibold mt-3">Playlist vazia</p>
            <p className="text-xs text-zinc-400 mt-1">
              Nas páginas Faixas e Álbuns, toque no ícone de lista ao lado do
              coração para enviar faixas para cá.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('tracks')}
              className="mt-4 bg-[#1db954] hover:bg-[#1ed760] text-white text-xs font-semibold px-5 py-2.5 rounded-full transition"
            >
              Explorar faixas
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 mb-4">
              <button
                type="button"
                onClick={() => onPlayPlaylist(selected)}
                className="inline-flex items-center gap-2 bg-[#1ed760] hover:bg-[#1db954] text-white text-xs font-semibold px-4 py-2 rounded-full transition"
              >
                {isPlayingContext && isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    Pausar playlist
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-white" aria-hidden="true" />
                    Tocar playlist
                  </>
                )}
              </button>
              {isPlayingContext && (
                <span className="inline-flex items-center text-[10px] uppercase tracking-widest text-green-300 border border-[#3b2a5a] bg-[#1c1426] rounded-full px-3 py-1">
                  na fila
                </span>
              )}
            </div>

            <ol className="bg-[#121215] border border-[#1f1f24] rounded-2xl divide-y divide-[#1b1b20] overflow-hidden">
              {resolvedTracks.map((track, idx) => (
                <li key={track.id} className="flex items-center gap-2 sm:gap-3 px-2.5 sm:px-4 py-2.5 hover:bg-[#18181d] transition group">
                  <span className="w-6 text-right text-xs text-zinc-500 tabular-nums shrink-0">
                    {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      playingTrackId === track.id ? onTogglePlay() : onPlayTrack(track, selected)
                    }
                    aria-label={
                      playingTrackId === track.id
                        ? isPlaying
                          ? `Pausar ${track.title}`
                          : `Retomar ${track.title}`
                        : `Tocar ${track.title}`
                    }
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition shrink-0 ${
                      playingTrackId === track.id
                        ? 'bg-green-600'
                        : 'bg-[#1f1f26] group-hover:bg-green-600'
                    }`}
                  >
                    {playingTrackId === track.id && isPlaying ? (
                      <Pause className="w-3 h-3 fill-white text-white" aria-hidden="true" />
                    ) : (
                      <Play className="w-3 h-3 fill-white text-white ml-0.5" aria-hidden="true" />
                    )}
                  </button>
                  {getCover?.(track) && (
                    <img
                      src={getCover(track)}
                      alt=""
                      width={32}
                      height={32}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-8 h-8 rounded object-cover border border-[#2c2c34] shrink-0"
                    />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className={`block text-xs font-medium truncate ${playingTrackId === track.id ? 'text-green-300' : 'text-white'}`}>
                      {track.title}
                    </span>
                    <span className="block text-[10px] text-zinc-500 truncate">{track.album}</span>
                  </span>
                  <span className="hidden sm:block text-xs text-zinc-400 tabular-nums shrink-0">
                    {formatSeconds(parseDuration(track.duration))}
                  </span>
                  <span className="flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => onMoveTrack(selected.id, track.id, 'up')}
                      disabled={idx === 0}
                      aria-label={`Subir ${track.title}`}
                      className="w-7 h-7 flex items-center justify-center text-zinc-400 hover:text-white disabled:opacity-25 disabled:hover:text-zinc-400 transition"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveTrack(selected.id, track.id, 'down')}
                      disabled={idx === resolvedTracks.length - 1}
                      aria-label={`Descer ${track.title}`}
                      className="w-7 h-7 flex items-center justify-center text-zinc-400 hover:text-white disabled:opacity-25 disabled:hover:text-zinc-400 transition"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveTrack(selected.id, track.id)}
                      aria-label={`Remover ${track.title} da playlist`}
                      className="w-7 h-7 flex items-center justify-center text-zinc-400 hover:text-red-400 transition"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-2 text-[11px] text-zinc-500">
              Use as setas para reordenar — a ordem vale para o "Tocar playlist".
            </p>
          </>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // Lista de playlists
  // ------------------------------------------------------------------
  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-2.5 mb-1">
        <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#1db954] to-[#169c46] flex items-center justify-center">
          <ListPlus className="w-4 h-4 text-white" aria-hidden="true" />
        </span>
        <h1 className="text-lg font-extrabold text-white">Playlists</h1>
      </div>
      <p className="text-xs text-zinc-400 mb-5">
        {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'} ·{' '}
        {syncedToServer ? 'sincronizadas com sua conta' : 'salvas neste navegador'}
      </p>

      <form onSubmit={submitCreate} className="flex flex-wrap items-center gap-2 mb-6">
        {creating ? (
          <>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome da nova playlist"
              maxLength={100}
              autoFocus
              aria-label="Nome da nova playlist"
              className="bg-[#18181c] border border-[#3f3f46] rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-green-500 w-64"
            />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="text-xs bg-[#1ed760] hover:bg-[#1db954] disabled:opacity-50 text-white px-4 py-2 rounded-lg font-semibold transition"
            >
              Criar
            </button>
            <button
              type="button"
              onClick={() => { setCreating(false); setNewName(''); }}
              className="text-xs text-zinc-400 hover:text-white px-3 py-2"
            >
              Cancelar
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 bg-[#1db954] hover:bg-[#1ed760] text-white text-xs font-semibold px-4 py-2.5 rounded-full transition"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nova playlist
          </button>
        )}
      </form>

      {playlists.length === 0 ? (
        <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl py-14 text-center">
          <ListPlus className="w-8 h-8 text-zinc-600 mx-auto" aria-hidden="true" />
          <p className="text-sm text-white font-semibold mt-3">Nenhuma playlist ainda</p>
          <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
            Crie sua primeira playlist e reúna faixas como quiser — igual aos
            favoritos, mas com o seu nome e a sua ordem.
          </p>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="mt-4 bg-[#1db954] hover:bg-[#1ed760] text-white text-xs font-semibold px-5 py-2.5 rounded-full transition"
          >
            Criar a primeira
          </button>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.map((pl) => {
            const total = (pl.trackIds || []).length;
            return (
              <li
                key={pl.id}
                className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-4 hover:border-[#3b2a5a] transition"
              >
                {renamingId === pl.id ? (
                  <form onSubmit={(e) => { e.preventDefault(); submitRename(pl.id); }} className="space-y-2">
                    <input
                      type="text"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      maxLength={100}
                      autoFocus
                      aria-label="Novo nome da playlist"
                      className="w-full bg-[#18181c] border border-[#3f3f46] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
                    />
                    <div className="flex gap-2">
                      <button type="submit" className="text-xs bg-[#1ed760] hover:bg-[#1db954] text-white px-3 py-1.5 rounded-lg font-semibold transition">
                        Salvar
                      </button>
                      <button type="button" onClick={() => setRenamingId(null)} className="text-xs text-zinc-400 hover:text-white px-2 py-1.5">
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : confirmDeleteId === pl.id ? (
                  <div className="space-y-2">
                    <p className="text-xs text-zinc-300">
                      Excluir <span className="font-semibold text-white">{pl.name}</span>
                      {total > 0 ? ` (${total} ${total === 1 ? 'faixa' : 'faixas'})` : ''}? Isso não pode ser desfeito.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => { onDeletePlaylist(pl.id); setConfirmDeleteId(null); }}
                        className="text-xs bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 rounded-lg font-semibold transition"
                      >
                        Excluir de vez
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-xs text-zinc-400 hover:text-white px-2 py-1.5"
                      >
                        Manter
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setSelectedId(pl.id)}
                      className="block text-left w-full"
                      aria-label={`Abrir playlist ${pl.name}`}
                    >
                      {pl.cover ? (
                        <img src={pl.cover} alt="" className="w-full aspect-square rounded-xl object-cover border border-[#2c2c34] mb-3" />
                      ) : (
                        <span className="w-full aspect-square rounded-xl bg-gradient-to-tr from-[#1db954] to-[#169c46] flex items-center justify-center mb-3">
                          <Music2 className="w-10 h-10 text-white" aria-hidden="true" />
                        </span>
                      )}
                      <span className="block text-sm font-semibold text-white truncate">{pl.name}</span>
                      <span className="block text-[11px] text-zinc-400 mt-0.5">
                        {total} {total === 1 ? 'faixa' : 'faixas'}
                      </span>
                    </button>
                    <div className="flex items-center gap-1 mt-3">
                      <button
                        type="button"
                        onClick={() => onPlayPlaylist(pl)}
                        disabled={total === 0}
                        aria-label={`Tocar playlist ${pl.name}`}
                        className="w-8 h-8 rounded-full bg-[#1ed760] hover:bg-[#1db954] disabled:opacity-40 disabled:hover:bg-[#1ed760] flex items-center justify-center text-white transition"
                      >
                        <Play className="w-3.5 h-3.5 fill-white ml-0.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedId(pl.id)}
                        aria-label={`Editar playlist ${pl.name}`}
                        className="w-8 h-8 rounded-full border border-[#3f3f46] hover:border-[#1ed760] flex items-center justify-center text-zinc-300 hover:text-white transition"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="flex-1" />
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(pl.id)}
                        aria-label={`Excluir playlist ${pl.name}`}
                        className="w-8 h-8 rounded-full border border-[#3f3f46] hover:border-red-500 flex items-center justify-center text-zinc-300 hover:text-red-400 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
