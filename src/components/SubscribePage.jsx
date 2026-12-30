import { useState } from 'react';
import { Check, Crown, Loader2 } from 'lucide-react';
import { formatPrice } from '../utils/format';

// Espelho dos planos do servidor (server/services/payments.js).
const PLANS = [
  {
    id: 'free',
    label: 'Gratuito',
    price: 0,
    period: 'para sempre',
    features: ['Prévia de 30 segundos de cada música', 'Favoritos e playlists'],
  },
  {
    id: 'monthly',
    label: 'Premium mensal',
    price: 19.9,
    period: 'por mês',
    features: [
      'Todas as músicas completas, sem limite',
      'Rádio Joseph Matthos com as 443 faixas',
      'Favoritos e playlists sincronizados',
    ],
  },
  {
    id: 'annual',
    label: 'Premium anual',
    price: 179.9,
    period: 'por ano',
    badge: 'Economize 25%',
    features: [
      'Tudo do Premium mensal',
      'Equivale a R$ 14,99 por mês',
      'Um ano inteiro sem se preocupar',
    ],
  },
];

export default function SubscribePage({ isPremium, hasSubscription = false, isLogged, onSubscribe, onNavigate }) {
  const [busyPlan, setBusyPlan] = useState(null);

  const handle = async (planId) => {
    if (planId === 'free') return;
    setBusyPlan(planId);
    try {
      await onSubscribe(planId);
    } finally {
      setBusyPlan(null);
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-5xl mx-auto">
      <div className="text-center mb-8">
        <Crown className="w-8 h-8 text-purple-400 mx-auto" aria-hidden="true" />
        <h1 className="text-2xl font-extrabold text-white mt-3">Assine o Joseph Matthos</h1>
        <p className="text-sm text-zinc-400 mt-1.5">
          No gratuito você ouve 30 segundos de cada música. No Premium, o catálogo inteiro,
          completo e sem limite.
        </p>
        {hasSubscription ? (
          <p className="text-xs text-emerald-400 mt-3 font-semibold">
            Você já é Premium — obrigado por apoiar a música autoral.
          </p>
        ) : isLogged && !isPremium ? (
          <p className="text-xs text-zinc-400 mt-3">
            Seu plano ativo é o <strong className="text-white">Gratuito</strong>.
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.id}
            className={`relative rounded-2xl border p-5 flex flex-col ${
              plan.id === 'annual'
                ? 'border-purple-500 bg-[#1a1033]'
                : 'border-[#26262e] bg-[#121215]'
            }`}
          >
            {plan.id === 'free' && isLogged && !hasSubscription && (
              <span className="absolute -top-2.5 right-4 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                Plano ativo
              </span>
            )}
            {plan.badge && (
              <span className="absolute -top-2.5 right-4 bg-purple-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {plan.badge}
              </span>
            )}
            <h2 className="text-sm font-bold text-white">{plan.label}</h2>
            <p className="mt-3">
              <span className="text-2xl font-extrabold text-white">
                {plan.price === 0 ? 'R$ 0' : formatPrice(plan.price)}
              </span>
              <span className="text-xs text-zinc-400"> {plan.period}</span>
            </p>
            <ul className="mt-4 space-y-2 flex-1">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-xs text-zinc-300">
                  <Check className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-px" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
            {plan.id !== 'free' && (
              <button
                type="button"
                disabled={busyPlan !== null || hasSubscription}
                onClick={() => handle(plan.id)}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 bg-[#6d28d9] hover:bg-[#7c3aed] disabled:opacity-50 text-white text-xs font-semibold py-3 rounded-xl transition"
              >
                {busyPlan === plan.id && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                )}
                {hasSubscription ? 'Plano ativo' : isLogged ? 'Assinar agora' : 'Entrar e assinar'}
              </button>
            )}
          </div>
        ))}
      </div>

      <p className="text-center text-[11px] text-zinc-500 mt-6">
        Prefere ouvir uma música ou um álbum específico? Use o botão{' '}
        <strong className="text-zinc-300">Alugar</strong> em cada faixa — a partir de R$ 2,90.
      </p>
      {!isLogged && (
        <p className="text-center mt-3">
          <button
            type="button"
            onClick={() => onNavigate?.('login')}
            className="text-xs text-purple-400 hover:text-purple-300 font-semibold"
          >
            Já tenho conta — entrar
          </button>
        </p>
      )}
    </div>
  );
}
