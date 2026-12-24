import { useEffect, useRef, useState } from 'react';
import { X, Plus, Check, ListPlus } from 'lucide-react';

/**
 * Seletor "Adicionar à playlist" (v2.7.0): abre ao clicar no ícone de lista
 * ao lado do coração em qualquer tabela de faixas. Lista as playlists do
 * usuário (com aviso de "já está") e permite criar uma nova e já enviar a
 * faixa para ela.
 */
export default function PlaylistPicker({ track, playlists, onPick, onCreate, onClose }) {
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const closeRef = useRef(null);

  // Modal: foco inicial no fechar, Esc fecha, Tab fica preso no diálogo e
  // o foco volta para quem abriu ao desmontar.
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusables = dialogRef.current.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (previouslyFocused?.focus) previouslyFocused.focus();
    };
  }, []);

  if (!track) return null;

  const submitCreate = (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    onCreate(name);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/70 flex items-end sm:items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Adicionar ${track.title} a uma playlist`}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-md bg-[#131317] border border-[#27272a] rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3 px-5 py-4 border-b border-[#27272a]">
          <ListPlus className="w-5 h-5 text-purple-400 mt-0.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-white">Adicionar à playlist</h2>
            <p className="text-xs text-zinc-400 truncate mt-0.5">{track.title}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-[#18181c] transition"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto">
          {playlists.length === 0 ? (
            <p className="px-5 py-6 text-xs text-zinc-400 text-center">
              Você ainda não tem playlists — crie a primeira abaixo.
            </p>
          ) : (
            <ul className="py-1">
              {playlists.map((pl) => {
                const already = (pl.trackIds || []).includes(track.id);
                return (
                  <li key={pl.id}>
                    <button
                      type="button"
                      onClick={() => onPick(pl)}
                      className="w-full flex items-center gap-3 px-5 py-2.5 hover:bg-[#18181c] transition text-left"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm text-white truncate">{pl.name}</span>
                        <span className="block text-[11px] text-zinc-500">
                          {(pl.trackIds || []).length}{' '}
                          {(pl.trackIds || []).length === 1 ? 'faixa' : 'faixas'}
                          {already && ' · já está nesta playlist'}
                        </span>
                      </span>
                      {already && (
                        <Check className="w-4 h-4 text-purple-400 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="px-5 py-4 border-t border-[#27272a] bg-[#0f0f12]">
          {creating ? (
            <form onSubmit={submitCreate} className="flex items-center gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nome da nova playlist"
                maxLength={100}
                autoFocus
                aria-label="Nome da nova playlist"
                className="flex-1 bg-[#18181c] border border-[#3f3f46] rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
              />
              <button
                type="submit"
                disabled={!newName.trim()}
                className="text-xs bg-[#a855f7] hover:bg-[#9333ea] disabled:opacity-50 text-white px-3 py-2 rounded-lg font-semibold transition shrink-0"
              >
                Criar e adicionar
              </button>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="text-xs text-zinc-400 hover:text-white px-2 py-2 shrink-0"
              >
                Voltar
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-purple-300 hover:text-purple-200 transition"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Criar nova playlist
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
