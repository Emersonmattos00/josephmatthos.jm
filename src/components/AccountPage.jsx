import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  UserRound,
  Crown,
  Hourglass,
  Receipt,
  Loader2,
  AlertTriangle,
  WifiOff,
  RotateCcw,
  Info,
  ShieldCheck,
} from 'lucide-react';
import api, { ApiError, ApiUnavailableError } from '../lib/api';
import { formatDate } from '../utils/format';

/**
 * Minha conta (Fase 3): assinatura, aluguéis e dados da sessão real.
 *
 * Tudo aqui vem do SERVIDOR: os planos e os níveis de aluguel são os fixos
 * da API (4 planos · 6 níveis), a validade é calculada no servidor e a
 * ativação só ocorre pelo webhook do gateway de pagamento (seção 22).
 * O botão de compra/solicitação registra o pedido como PENDENTE — nenhuma
 * cobrança é tratada como receita real até o gateway confirmar.
 */
export default function AccountPage({ user, apiReady, tracks, onNavigate, showToast }) {
  const [plans, setPlans] = useState([]);
  const [tiers, setTiers] = useState([]);
  const [subs, setSubs] = useState(null); // { subscriptions, active, expired }
  const [rentals, setRentals] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Formulário de aluguel
  const [rentalTrackId, setRentalTrackId] = useState('');
  const [rentalTier, setRentalTier] = useState('');
  const [checkoutBusy, setCheckoutBusy] = useState(false); // 'subscription' | 'rental'

  const loadGenRef = useRef(0);

  const loadAll = useCallback(async () => {
    if (!apiReady) return;
    const gen = (loadGenRef.current += 1);
    setLoading(true);
    setLoadError(false);
    // allSettled: uma rota falhando não apaga as outras (antes, Promise.all
    // escondia planos/aluguéis válidos por causa de uma única falha).
    const [p, t, s, r] = await Promise.allSettled([
      api.subscriptionPlans(),
      api.rentalTiers(),
      api.mySubscription(),
      api.myRentals(),
    ]);
    if (gen !== loadGenRef.current) return; // resposta antiga / trocou de conta
    if (p.status === 'fulfilled') setPlans(p.value);
    if (t.status === 'fulfilled') setTiers(t.value);
    if (s.status === 'fulfilled') setSubs(s.value);
    if (r.status === 'fulfilled') setRentals(r.value);
    if ([p, t, s, r].every((res) => res.status === 'rejected')) setLoadError(true);
    setLoading(false);
  }, [apiReady]);

  // Troca de usuário invalida cargas em voo (dados da conta anterior).
  useEffect(() => {
    loadGenRef.current += 1;
  }, [user?.email]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activeSub = subs?.active ?? null;
  const activeRentalsCount = (rentals ?? []).filter((r) => r.ativo === true).length;

  // Faixas agrupadas por álbum para o seletor de aluguel
  const groupedTracks = useMemo(() => {
    const byAlbum = new Map();
    (tracks || []).forEach((t) => {
      const key = t.album || 'Sem álbum';
      const arr = byAlbum.get(key) || [];
      arr.push(t);
      byAlbum.set(key, arr);
    });
    return [...byAlbum.entries()];
  }, [tracks]);

  const requestSubscription = async (planId) => {
    if (checkoutBusy) return;
    setCheckoutBusy('subscription');
    try {
      const res = await api.subscriptionCheckout(planId);
      if (res?.checkoutUrl) { window.location.href = res.checkoutUrl; return; }
      showToast(
        res?.message ||
          'Solicitação registrada — aguardando confirmação do pagamento pelo gateway.',
        'info'
      );
      loadAll(); // o pendente aparece no histórico sem recarregar a página
    } catch (err) {
      if (err instanceof ApiUnavailableError) {
        showToast('API indisponível — tente novamente quando o servidor voltar.', 'error');
      } else if (err instanceof ApiError && err.status === 401) {
        showToast('Sua sessão expirou — entre novamente para continuar.', 'error');
      } else {
        showToast('Não foi possível registrar a solicitação agora.', 'error');
      }
    } finally {
      setCheckoutBusy(false);
    }
  };

  const requestRental = async (e) => {
    e.preventDefault();
    if (!rentalTrackId) {
      showToast('Escolha a faixa que deseja alugar.', 'error');
      return;
    }
    if (!rentalTier) {
      showToast('Escolha por quanto tempo deseja alugar.', 'error');
      return;
    }
    if (checkoutBusy) return;
    setCheckoutBusy('rental');
    try {
      const res = await api.rentalCheckout(rentalTrackId, rentalTier);
      if (res?.checkoutUrl) { window.location.href = res.checkoutUrl; return; }
      loadAll();
      showToast(
        res?.message ||
          `Solicitação de aluguel (${res?.hours ?? ''}h) registrada — aguardando confirmação do pagamento.`,
        'info'
      );
    } catch (err) {
      if (err instanceof ApiUnavailableError) {
        showToast('API indisponível — tente novamente quando o servidor voltar.', 'error');
      } else if (err instanceof ApiError && err.status === 400) {
        showToast(err.message || 'Nível de aluguel inválido.', 'error');
      } else if (err instanceof ApiError && err.status === 401) {
        showToast('Sua sessão expirou — entre novamente para continuar.', 'error');
      } else {
        showToast('Não foi possível registrar o aluguel agora.', 'error');
      }
    } finally {
      setCheckoutBusy(false);
    }
  };

  // ---- API fora do ar: estado honesto, sem quebrar a navegação ----
  if (!apiReady) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-10 max-w-3xl mx-auto text-center">
        <WifiOff className="w-8 h-8 text-amber-400 mx-auto" aria-hidden="true" />
        <h1 className="text-lg font-extrabold text-white mt-4">Conta</h1>
        <p className="text-sm text-zinc-400 mt-2 max-w-md mx-auto break-words">
          A API do JM Music está indisponível agora. Sessão, assinaturas, aluguéis e a
          sincronização de favoritos dependem do servidor — o restante do site continua
          funcionando normalmente.
        </p>
        <button
          type="button"
          onClick={() => onNavigate?.('home')}
          className="mt-6 inline-flex items-center gap-2 bg-[#1db954] hover:bg-[#1ed760] text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition"
        >
          Voltar ao início
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-5xl mx-auto space-y-8">
      {/* ---- Cabeçalho da conta ---- */}
      <header className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-5 flex flex-wrap items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-[#1db954] to-[#169c46] flex items-center justify-center shrink-0">
          <UserRound className="w-5 h-5 text-white" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-base font-extrabold text-white truncate">
            {user?.name || user?.email || 'Minha conta'}
          </h1>
          <p className="text-xs text-zinc-400 truncate" title={user?.email}>
            {user?.email}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-1 rounded-full border ${
            user?.role === 'admin'
              ? 'text-green-300 bg-green-950/60 border-green-500/40'
              : 'text-zinc-300 bg-black/40 border-[#2a2a31]'
          }`}
        >
          {user?.role === 'admin' ? (
            <>
              <ShieldCheck className="w-3 h-3" aria-hidden="true" /> Administrador
            </>
          ) : (
            'Ouvinte'
          )}
        </span>
      </header>

      {loading ? (
        <div className="py-14 text-center" role="status" aria-busy="true">
          <Loader2 className="w-6 h-6 text-green-400 animate-spin mx-auto" aria-hidden="true" />
          <p className="text-xs text-zinc-400 mt-3">Carregando seus dados do servidor…</p>
        </div>
      ) : loadError ? (
        <div role="alert" className="bg-[#121215] border border-[#1f1f24] rounded-2xl py-12 text-center">
          <AlertTriangle className="w-8 h-8 text-red-400 mx-auto" aria-hidden="true" />
          <p className="text-sm text-white font-semibold mt-3">Não foi possível carregar</p>
          <p className="text-xs text-zinc-400 mt-1">
            O servidor respondeu com erro. Tente novamente.
          </p>
          <button
            type="button"
            onClick={loadAll}
            className="mt-5 inline-flex items-center gap-2 bg-[#1db954] hover:bg-[#1ed760] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Tentar de novo
          </button>
        </div>
      ) : (
        <>
          {/* ---- Assinatura ---- */}
          <section aria-labelledby="sub-title" className="space-y-3">
            <h2
              id="sub-title"
              className="text-base font-bold text-white flex items-center gap-2"
            >
              <Crown className="w-4 h-4 text-green-400" aria-hidden="true" /> Assinatura
            </h2>

            {activeSub ? (
              <div className="bg-[#121215] border border-emerald-500/30 rounded-2xl px-4 py-3.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                  <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                  Plano {activeSub.plan} ativo
                </span>
                <span className="text-zinc-400">
                  Válido até <span className="text-white font-semibold">{formatDate(activeSub.expires_at)}</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full border text-emerald-400 border-emerald-500/40">
                  Premium liberado
                </span>
              </div>
            ) : (
              <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl px-4 py-3.5 text-xs text-zinc-400">
                Nenhuma assinatura ativa. Com assinatura você ouve{' '}
                <span className="text-white font-semibold">todas as faixas completas</span> por
                streaming — a validade é controlada pelo servidor.
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {(plans.length ? plans : []).map((plan) => {
                const isCurrent = activeSub?.plan === plan.id;
                return (
                  <article
                    key={plan.id}
                    className={`bg-[#121215] border rounded-2xl p-4 flex flex-col ${
                      isCurrent ? 'border-emerald-500/40' : 'border-[#1f1f24]'
                    }`}
                  >
                    <p className="text-[10px] text-green-400 font-semibold uppercase tracking-wide">
                      Plano {plan.label}
                    </p>
                    <p className="text-xs font-bold text-white mt-1.5 leading-snug">
                      {plan.months} {plan.months === 1 ? 'mês' : 'meses'} de acesso
                    </p>
                    <p className="text-[10px] text-zinc-500 mt-1">
                      Faixas completas · renovação manual
                    </p>
                    <button
                      type="button"
                      onClick={() => requestSubscription(plan.id)}
                      disabled={Boolean(checkoutBusy) || isCurrent}
                      aria-label={`Solicitar assinatura ${plan.label}`}
                      className={`mt-3 inline-flex items-center justify-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-xl transition ${
                        isCurrent
                          ? 'bg-emerald-600/80 text-white'
                          : 'bg-[#1db954] hover:bg-[#1ed760] text-white'
                      } disabled:opacity-60 disabled:cursor-not-allowed`}
                    >
                      {checkoutBusy === 'subscription' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : null}
                      {isCurrent ? 'Plano ativo' : 'Solicitar'}
                    </button>
                  </article>
                );
              })}
              {plans.length === 0 && (
                <p className="text-xs text-zinc-500 col-span-2 lg:col-span-4">
                  Nenhum plano disponível no servidor agora.
                </p>
              )}
            </div>

            <p className="flex items-start gap-1.5 text-[11px] text-zinc-500">
              <Info className="w-3.5 h-3.5 shrink-0 mt-px" aria-hidden="true" />
              <span className="break-words">
                A solicitação fica <span className="text-zinc-300">pendente</span>: o gateway de
                pagamento confirma via webhook e o servidor libera o acesso automaticamente.
                Os valores são definidos na configuração do gateway.
              </span>
            </p>
          </section>

          {/* ---- Aluguéis ---- */}
          <section aria-labelledby="rental-title" className="space-y-3">
            <h2
              id="rental-title"
              className="text-base font-bold text-white flex items-center gap-2"
            >
              <Hourglass className="w-4 h-4 text-green-400" aria-hidden="true" /> Aluguel de faixas
            </h2>

            <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-4">
              <form onSubmit={requestRental} className="grid grid-cols-1 lg:grid-cols-[1fr_170px_auto] gap-3 items-end">
                <div>
                  <label htmlFor="rental-track" className="block text-xs text-zinc-300 mb-1.5">
                    Faixa
                  </label>
                  <select
                    id="rental-track"
                    value={rentalTrackId}
                    onChange={(e) => setRentalTrackId(e.target.value)}
                    className="w-full bg-[#0d0d10] border border-[#27272e] focus:border-green-500 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none transition"
                  >
                    <option value="">Escolha a faixa…</option>
                    {groupedTracks.map(([albumTitle, list]) => (
                      <optgroup key={albumTitle} label={albumTitle}>
                        {list.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.order ? `${t.order}. ` : ''}
                            {t.title}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rental-tier" className="block text-xs text-zinc-300 mb-1.5">
                    Tempo
                  </label>
                  <select
                    id="rental-tier"
                    value={rentalTier}
                    onChange={(e) => setRentalTier(e.target.value)}
                    className="w-full bg-[#0d0d10] border border-[#27272e] focus:border-green-500 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none transition"
                  >
                    <option value="">Por quanto tempo…</option>
                    {tiers.map((tier) => (
                      <option key={tier.id} value={tier.id}>
                        {tier.label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={Boolean(checkoutBusy)}
                  className="inline-flex items-center justify-center gap-2 bg-[#1db954] hover:bg-[#1ed760] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition"
                >
                  {checkoutBusy === 'rental' && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  )}
                  Solicitar aluguel
                </button>
              </form>
              <p className="flex items-start gap-1.5 text-[11px] text-zinc-500 mt-3">
                <Info className="w-3.5 h-3.5 shrink-0 mt-px" aria-hidden="true" />
                <span className="break-words">
                  A contagem começa quando o pagamento é confirmado pelo webhook — o relógio
                  do navegador nunca define a validade (regra da seção 22).
                </span>
              </p>
            </div>

            <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1f1f24] flex items-center justify-between">
                <h3 className="text-xs font-bold text-white flex items-center gap-2">
                  <Receipt className="w-3.5 h-3.5 text-green-400" aria-hidden="true" /> Seus aluguéis
                </h3>
                {activeRentalsCount > 0 && (
                  <span className="text-[10px] text-emerald-400 font-semibold">
                    {activeRentalsCount} ativo{activeRentalsCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              {(rentals ?? []).length === 0 ? (
                <p className="px-4 py-6 text-xs text-zinc-500 text-center">
                  Nenhum aluguel registrado. Ao solicitar e confirmar o pagamento, ele aparece
                  aqui com o prazo exato.
                </p>
              ) : (
                <ul className="divide-y divide-[#1f1f24]">
                  {rentals.map((r) => (
                    <li
                      key={`${r.id}-${r.track_id}`}
                      className="px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs"
                    >
                      <span className="font-semibold text-white flex-1 min-w-[160px] truncate">
                        {r.title}
                      </span>
                      <span className="text-zinc-400">Nível {r.tier}</span>
                      <span className="text-zinc-400">
                        até {formatDate(r.expires_at)}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border ${
                          r.ativo === true
                            ? 'text-emerald-400 border-emerald-500/40'
                            : r.expires_at
                              ? 'text-red-400 border-red-500/40'
                              : 'text-amber-400 border-amber-500/40'
                        }`}
                      >
                        {r.ativo === true ? 'Ativo' : r.expires_at ? 'Expirado' : 'Aguardando pagamento'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* ---- Histórico de assinaturas (transparência) ---- */}
          {(subs?.subscriptions ?? []).length > 0 && (
            <section aria-labelledby="sub-history-title" className="space-y-3">
              <h2 id="sub-history-title" className="text-base font-bold text-white">
                Histórico de assinaturas
              </h2>
              <ul className="space-y-2">
                {subs.subscriptions.map((s) => (
                  <li
                    key={s.id}
                    className="bg-[#121215] border border-[#1f1f24] rounded-xl px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs"
                  >
                    <span className="font-semibold text-white">Plano {s.plan}</span>
                    <span className="text-zinc-400">
                      {formatDate(s.starts_at)} → {formatDate(s.expires_at)}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full border ${
                        s.status === 'active'
                          ? 'text-emerald-400 border-emerald-500/40'
                          : 'text-zinc-400 border-[#2a2a31]'
                      }`}
                    >
                      {s.status === 'active'
                        ? 'Ativa'
                        : s.status === 'expired'
                          ? 'Vencida'
                          : s.status === 'pending'
                            ? 'Aguardando pagamento'
                            : 'Registrada'}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
