import { Radio, Play, Pause, SkipForward, Shuffle, Crown, LogIn, X } from 'lucide-react';

/**
 * Rádio Joseph Matthos (v2.6.0) — embaralhamento de TODAS as faixas
 * publicadas com áudio, reprodução contínua estilo rádio.
 *
 * Regra de acesso (seção 21): com API no ar, quem decide é o SERVIDOR —
 * assinatura ativa validada em GET /api/radio. Sem API (modo local), a rádio
 * roda em MODO DEMONSTRAÇÃO sobre o catálogo embutido, com aviso honesto.
 *
 * Estados exibidos:
 *   visitante            → cartão "Entrar" (sessão necessária)
 *   logado sem assinatura → oferta de planos (upsell honesto)
 *   assinante/admin      → player da rádio: faixa no ar, próxima, nova sequência
 */
export default function RadioPage({
  apiReady,
  apiChecking = false,
  isLogged,
  isPremium,
  radioState,
  currentTrack,
  coverUrl,
  isPlaying,
  onTogglePlayRadio, // play/pause preferindo retomar a rádio
  onStartRadio,
  onReshuffle,
  onStopRadio,
  onNext,
  upcoming,
  onNavigate,
  catalogTotal,
}) {
  const { active, demo, loading, error, denied, queue, pos } = radioState;

  // Enquanto a sonda /api/health não responde, não oferecer a demonstração:
  // com a API no ar a rádio é premium e o cartão mudaria debaixo do clique.
  if (apiChecking && !active) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10" aria-busy="true">
        <RadioHero total={catalogTotal} />
        <p className="mt-8 text-sm text-zinc-400" role="status">
          Verificando o servidor…
        </p>
      </section>
    );
  }

  // ------------------------------------------------------------------
  // Cartões de acesso (apenas com API no ar — sem API é demonstração)
  // ------------------------------------------------------------------
  if (apiReady && !isLogged) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <RadioHero total={queue.length || catalogTotal} />
        <div className="mt-8 rounded-2xl border border-[#27272a] bg-[#131317] p-8 text-center">
          <LogIn className="w-8 h-8 mx-auto text-green-400" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-semibold text-white">
            Entre para ouvir a rádio
          </h2>
          <p className="mt-2 text-sm text-zinc-400 leading-relaxed max-w-md mx-auto">
            A Rádio Joseph Matthos é exclusiva para assinantes. Entre na sua conta
            (ou crie uma) e assine qualquer plano para receber sua sequência
            embaralhada com todas as {catalogTotal} faixas.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1ed760] hover:bg-[#1db954] text-white text-sm font-semibold transition"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            Entrar / Criar conta
          </button>
        </div>
      </section>
    );
  }

  if (apiReady && isLogged && !isPremium && !active) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <RadioHero total={catalogTotal} />
        <div className="mt-8 rounded-2xl border border-[#3b2a5a] bg-gradient-to-b from-[#1c1426] to-[#131317] p-8 text-center">
          <Crown className="w-8 h-8 mx-auto text-amber-400" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-semibold text-white">
            A rádio é para assinantes premium
          </h2>
          <p className="mt-2 text-sm text-zinc-400 leading-relaxed max-w-md mx-auto">
            Com qualquer plano ativo você ouve, sem interrupções e embaralhado,
            o catálogo completo — {catalogTotal} faixas com áudio, todas
            liberadas na íntegra, direto da rotação da rádio.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('account')}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1ed760] hover:bg-[#1db954] text-white text-sm font-semibold transition"
          >
            <Crown className="w-4 h-4" aria-hidden="true" />
            Ver planos na Conta
          </button>
          {denied && (
            <p className="mt-4 text-xs text-zinc-500">
              O servidor confirmou que não há assinatura ativa nesta conta.
            </p>
          )}
        </div>
      </section>
    );
  }

  // ------------------------------------------------------------------
  // Player da rádio (assinante com API · modo demonstração sem API)
  // ------------------------------------------------------------------

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <RadioHero total={queue.length || catalogTotal} onAir={active} demo={demo} />

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-900/60 bg-red-950/40 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}

      {!active ? (
        <div className="mt-8 rounded-2xl border border-[#27272a] bg-[#131317] p-8 text-center">
          <Radio className="w-10 h-10 mx-auto text-green-400" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-semibold text-white">
            {apiReady ? 'Sua rotação premium está pronta' : 'Rádio em modo demonstração'}
          </h2>
          <p className="mt-2 text-sm text-zinc-400 leading-relaxed max-w-md mx-auto">
            {apiReady
              ? `Assinatura ativa confirmada no servidor. Toque e receba uma sequência embaralhada com todas as ${catalogTotal} faixas — sem repetir até completar o ciclo.`
              : `API fora do ar: a rádio roda sobre o catálogo embutido (${catalogTotal} faixas com áudio), igual ao restante do site neste modo. Com a API ativa, passa a ser exclusiva de assinantes.`}
          </p>
          <button
            type="button"
            onClick={onStartRadio}
            disabled={loading}
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1ed760] hover:bg-[#1db954] disabled:opacity-60 text-white text-sm font-semibold transition"
          >
            <Radio className="w-4 h-4" aria-hidden="true" />
            {loading ? 'Preparando a sequência…' : 'Iniciar a rádio'}
          </button>
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-[#27272a] bg-[#131317] overflow-hidden">
          {/* Faixa no ar */}
          <div className="flex items-center gap-4 p-5 sm:p-6 bg-gradient-to-r from-[#1c1426] to-transparent border-b border-[#27272a]">
            <div className="relative shrink-0">
              {coverUrl ? (
                <img
                  src={coverUrl}
                  alt=""
                  width={64}
                  height={64}
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="w-16 h-16 rounded-xl object-cover border border-[#2c2c34]"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-gradient-to-tr from-[#1db954] to-[#169c46] flex items-center justify-center">
                  <Radio className="w-6 h-6 text-white" aria-hidden="true" />
                </div>
              )}
              <span className="absolute -top-1.5 -right-1.5 flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                no ar
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-widest text-green-300">
                Tocando agora {demo && '· demonstração'}
              </p>
              <h2 className="mt-0.5 text-base sm:text-lg font-semibold text-white truncate">
                {currentTrack?.title ?? '—'}
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                {currentTrack?.album ?? 'Joseph Matthos'} · faixa {(pos + 1) || 1} de{' '}
                {queue.length}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onTogglePlayRadio}
                aria-label={isPlaying ? 'Pausar rádio' : 'Retomar rádio'}
                className="w-11 h-11 rounded-full bg-[#1ed760] hover:bg-[#1db954] flex items-center justify-center text-white transition"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Play className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Próxima faixa da rádio"
                className="w-11 h-11 rounded-full border border-[#3f3f46] hover:border-[#1ed760] flex items-center justify-center text-zinc-300 hover:text-white transition"
              >
                <SkipForward className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* A seguir — próximas da rotação (metadados resolvidos pelo App) */}
          {active && upcoming.length > 0 && (
            <div className="p-5 sm:p-6">
              <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-3">
                A seguir na rotação
              </p>
              <ol className="space-y-1 max-h-80 overflow-y-auto overscroll-contain pr-1 touch-pan-y" style={{ scrollbarWidth: 'thin', WebkitOverflowScrolling: 'touch' }} tabIndex={0} aria-label="Próximas faixas da rotação">
                {upcoming.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#18181c] text-sm"
                  >
                    <span className="w-5 text-right text-xs text-zinc-500 tabular-nums">
                      {t.n}
                    </span>
                    {t.cover ? (
                      <img
                        src={t.cover}
                        alt=""
                        width={32}
                        height={32}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-8 h-8 rounded object-cover border border-[#2c2c34]"
                      />
                    ) : (
                      <span className="w-8 h-8 rounded bg-[#27272a] shrink-0" />
                    )}
                    <span className="min-w-0 flex-1 truncate text-zinc-200">{t.title}</span>
                    <span className="hidden sm:block text-xs text-zinc-500 truncate max-w-[40%]">
                      {t.album}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-[11px] text-zinc-500 flex items-center gap-1.5">
                <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                Sem repetição até completar o ciclo de {queue.length} faixas.
              </p>
            </div>
          )}

          {/* Ações da rádio */}
          <div className="flex flex-wrap items-center gap-3 px-5 sm:px-6 py-4 border-t border-[#27272a] bg-[#0f0f12]">
            <button
              type="button"
              onClick={onReshuffle}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#3f3f46] hover:border-[#1ed760] text-xs font-medium text-zinc-300 hover:text-white transition"
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              Nova sequência
            </button>
            <button
              type="button"
              onClick={onStopRadio}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#3f3f46] hover:border-red-500 text-xs font-medium text-zinc-300 hover:text-red-300 transition"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Sair da rádio
            </button>
            <span className="ml-auto text-xs text-zinc-500">
              {isPlaying ? 'Tocando — pause pelo botão acima ou pelo player.' : 'Pausado.'}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}

function RadioHero({ total, onAir = false, demo = false }) {
  return (
    <div>
      <p className="inline-flex items-center gap-2 rounded-full border border-[#3b2a5a] bg-[#1c1426] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-green-300">
        <Radio className="w-3.5 h-3.5" aria-hidden="true" />
        {onAir ? (demo ? 'Rádio · demonstração' : 'Rádio · premium') : 'Rádio Joseph Matthos'}
      </p>
      <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-white">
        Rádio Joseph Matthos
      </h1>
      <p className="mt-2 text-sm text-zinc-400 max-w-2xl leading-relaxed">
        Todo o catálogo embaralhado em uma só sequência: {total} faixas com áudio
        no ar, uma após a outra, sem repetir até completar o ciclo.
      </p>
    </div>
  );
}
