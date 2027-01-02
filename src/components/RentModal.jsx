import { useEffect, useState } from 'react';
import { X, Clock, Disc, Music2, Loader2 } from 'lucide-react';
import { formatPrice } from '../utils/format';

// Espelho dos preços do servidor (server/services/rentalPlans.js) —
// usado só para exibição imediata; quem cobra é o servidor.
export const RENTAL_TIERS = [
  { id: '24h', label: '24 horas', trackPrice: 2.9, albumPrice: 9.9 },
  { id: '48h', label: '48 horas', trackPrice: 4.9, albumPrice: 16.9 },
  { id: '3d', label: '3 dias', trackPrice: 6.9, albumPrice: 22.9 },
  { id: '5d', label: '5 dias', trackPrice: 9.9, albumPrice: 34.9 },
  { id: '10d', label: '10 dias', trackPrice: 14.9, albumPrice: 49.9 },
  { id: '15d', label: '15 dias', trackPrice: 19.9, albumPrice: 65.9 },
];

/**
 * Modal de aluguel: a partir de uma música, oferece alugar só a música
 * ou o álbum inteiro dela, escolhendo o período.
 */
export default function RentModal({ track, album, onClose, onConfirm, busy, initialScope = 'track' }) {
  const [scope, setScope] = useState(initialScope);
  const [tierId, setTierId] = useState('24h');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!track) return null;
  const tier = RENTAL_TIERS.find((t) => t.id === tierId) || RENTAL_TIERS[0];
  const price = scope === 'album' ? tier.albumPrice : tier.trackPrice;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Alugar música ou álbum"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#121215] border border-[#26262e] rounded-t-2xl sm:rounded-2xl p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">Alugar</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              {scope === 'album' ? 'Ouça o álbum completo pelo período escolhido, sem assinatura.' : 'Ouça a música completa pelo período escolhido, sem assinatura.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="text-zinc-400 hover:text-white transition"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-4" role="group" aria-label="Música ou álbum">
          <button
            type="button"
            aria-pressed={scope === 'track'}
            onClick={() => setScope('track')}
            className={`text-left rounded-xl border p-3 transition ${
              scope === 'track'
                ? 'border-green-500 bg-[#0d2b18]/40'
                : 'border-[#26262e] hover:border-zinc-500'
            }`}
          >
            <Music2 className="w-4 h-4 text-green-400" aria-hidden="true" />
            <span className="block text-xs font-semibold text-white mt-1.5">Só esta música</span>
            <span className="block text-[11px] text-zinc-400 truncate">{track.title}</span>
          </button>
          <button
            type="button"
            aria-pressed={scope === 'album'}
            disabled={!album}
            onClick={() => setScope('album')}
            className={`text-left rounded-xl border p-3 transition disabled:opacity-40 ${
              scope === 'album'
                ? 'border-green-500 bg-[#0d2b18]/40'
                : 'border-[#26262e] hover:border-zinc-500'
            }`}
          >
            <Disc className="w-4 h-4 text-green-400" aria-hidden="true" />
            <span className="block text-xs font-semibold text-white mt-1.5">Álbum inteiro</span>
            <span className="block text-[11px] text-zinc-400 truncate">{album?.title || '—'}</span>
          </button>
        </div>

        <div className="mt-4 space-y-1.5" role="group" aria-label="Período do aluguel">
          {RENTAL_TIERS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tierId === t.id}
              onClick={() => setTierId(t.id)}
              className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs transition ${
                tierId === t.id
                  ? 'border-green-500 bg-[#0d2b18]/40 text-white'
                  : 'border-[#26262e] text-zinc-300 hover:border-zinc-500'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                {t.label}
              </span>
              <span className="font-semibold">
                {formatPrice(scope === 'album' ? t.albumPrice : t.trackPrice)}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => onConfirm({ scope, tier: tierId })}
          className="mt-4 w-full inline-flex items-center justify-center gap-2 bg-[#1db954] hover:bg-[#1ed760] disabled:opacity-60 text-white text-xs font-semibold py-3 rounded-xl transition"
        >
          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
          {busy
            ? 'Processando…'
            : `Alugar ${scope === 'album' ? 'o álbum' : 'a música'} por ${tier.label} — ${formatPrice(price)}`}
        </button>
      </div>
    </div>
  );
}
