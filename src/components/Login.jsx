import { useState } from 'react';
import { Music2, Headphones, Heart, ShoppingBag, Loader2, AlertCircle, WifiOff } from 'lucide-react';
import api, { ApiError } from '../lib/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ADMIN_EMAIL = 'emerson.mattos00@gmail.com';

/**
 * Arte temática do artista usada como fundo do painel esquerdo.
 * 1) asset local empacotado em public/tema.webp (garantido no deploy);
 * 2) se ausente, tenta a cópia no Cloudflare R2;
 * 3) se ambas falharem, o gradiente azul/roxo do container permanece.
 */
const THEME_IMAGE_LOCAL = '/tema.webp';
const THEME_IMAGE_REMOTE =
  'https://pub-9eaf26fd8c784a62bae2457a45edc7d2.r2.dev/assets/img/tema.webp';

/** Mensagens de erro do Better Auth em PT-BR (o servidor responde em inglês). */
function friendlyAuthError(err, mode) {
  const code = err?.code || err?.payload?.code || '';
  if (err.status === 401 || code === 'INVALID_EMAIL_OR_PASSWORD') {
    return 'E-mail ou senha incorretos.';
  }
  if (err.status === 422 || code === 'USER_ALREADY_EXISTS') {
    return 'Já existe uma conta com este e-mail — entre com sua senha.';
  }
  if (code === 'PASSWORD_TOO_SHORT') {
    return 'A senha precisa de pelo menos 8 caracteres.';
  }
  if (code === 'INVALID_EMAIL') {
    return 'Digite um e-mail válido.';
  }
  if (err.status === 429) {
    return 'Muitas tentativas seguidas — aguarde um instante e tente de novo.';
  }
  if (err.status === 400) {
    return 'Dados inválidos — confira os campos e tente novamente.';
  }
  if (typeof err?.payload?.error === 'string' && err.payload.error) return err.payload.error;
  return mode === 'signup'
    ? 'Não foi possível criar a conta agora. Tente novamente.'
    : 'Não foi possível entrar agora. Tente novamente.';
}

/**
 * Tela de acesso (Fase 3).
 *
 * Com a API no ar: conta real no servidor (Better Auth) — "Entrar" com
 * e-mail/senha e "Criar conta" para novos ouvintes. A conta guarda os
 * favoritos, a assinatura e os aluguéis no banco (Neon); o papel que libera
 * o Painel vem do servidor (nunca do e-mail digitado).
 *
 * Sem API: mantém o acesso administrativo de demonstração das Fases 1-2,
 * para que o painel continue acessável quando só o site estático no ar.
 */
export default function Login({
  onLogin,
  onAuthSuccess,
  onSkip,
  artistName = 'Joseph Matthos',
  apiReady = false,
  apiChecking = false,
}) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryToken, setRecoveryToken] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [themeSrc, setThemeSrc] = useState(THEME_IMAGE_LOCAL);

  const clearError = () => {
    if (error) setError('');
  };

  // ---- Sessão real (Better Auth) ----
  const submitReal = async (e) => {
    e.preventDefault();
    const value = String(email || '').trim().toLowerCase();
    if (!value) {
      setError('Informe seu e-mail para continuar.');
      return;
    }
    if (!EMAIL_REGEX.test(value)) {
      setError('Digite um e-mail válido (ex.: voce@exemplo.com).');
      return;
    }
    if (mode === 'signup' && String(name || '').trim().length < 2) {
      setError('Informe seu nome (ou como quer ser chamado).');
      return;
    }
    // Mínimo de 8 só na criação: no login, senhas antigas mais curtas
    // precisam poder tentar (quem valida é o servidor).
    if ((mode === 'signup' || mode === 'recover') && String(password || '').length < 8) {
      setError('A senha precisa de pelo menos 8 caracteres.');
      return;
    }
    if (!password) {
      setError('Informe sua senha.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      if (mode === 'recover') {
        await api.recoverOwner({ email: value, token: recoveryToken.trim(), newPassword: password });
        await api.signIn({ email: value, password });
      } else if (mode === 'signup') {
        await api.signUp({ name: String(name).trim(), email: value, password });
      } else {
        await api.signIn({ email: value, password });
      }
      onAuthSuccess?.({ email: value, name: String(name || '').trim() || value.split('@')[0] });
    } catch (err) {
      setError(err instanceof ApiError ? friendlyAuthError(err, mode) : 'Não foi possível conectar ao servidor agora. Tente novamente.');
    } finally {
      setBusy(false);
    }
  };

  // ---- Demonstração (API fora do ar) ----
  const submitDemo = (e) => {
    e.preventDefault();
    const value = String(email || '').trim().toLowerCase();
    if (!value) {
      setError('Informe seu e-mail para continuar.');
      return;
    }
    if (!EMAIL_REGEX.test(value)) {
      setError('Digite um e-mail válido (ex.: voce@exemplo.com).');
      return;
    }
    if (value !== ADMIN_EMAIL.toLowerCase()) {
      setError('Acesso restrito ao e-mail do administrador.');
      return;
    }
    setError('');
    onLogin?.(value);
  };

  const switchMode = (next) => {
    setMode(next);
    setError('');
  };

  const handleSubmit = apiReady ? submitReal : submitDemo;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Lado Esquerdo - Arte tema.webp sobre gradiente Azul/Roxo */}
      <div className="lg:w-1/2 bg-gradient-to-br from-[#6d28d9] via-[#4f46e5] to-[#0ea5e9] p-8 lg:p-12 flex flex-col justify-between min-h-[320px] lg:min-h-screen relative overflow-hidden">
        {/* Imagem temática de fundo (o gradiente acima permanece como reserva se falhar) */}
        {themeSrc && (
          <img
            src={themeSrc}
            alt=""
            aria-hidden="true"
            onError={() =>
              setThemeSrc(themeSrc === THEME_IMAGE_LOCAL ? THEME_IMAGE_REMOTE : null)
            }
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}
        {/* Véu escuro à esquerda para leitura, abrindo para a arte à direita */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#09090b]/90 via-[#09090b]/60 to-[#09090b]/15"
        />

        <div className="relative z-10 flex items-center gap-2.5 text-white font-bold text-lg">
          <Music2 className="w-6 h-6" aria-hidden="true" />
          <span>{artistName}</span>
        </div>

        <div className="relative z-10 my-10 max-w-lg">
          <h1 className="text-2xl lg:text-3xl font-bold text-white mb-6 leading-tight">
            Toda a música de {artistName} em um só lugar
          </h1>

          <div className="space-y-3.5 text-white/90 text-sm">
            <div className="flex items-center gap-3">
              <Headphones className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Ouça faixas e álbuns completos</span>
            </div>
            <div className="flex items-center gap-3">
              <Heart className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Favoritos salvos na sua conta, em qualquer aparelho</span>
            </div>
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Assine, alugue faixas e compre produtos oficiais</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-white/80">
          Música autoral, sem intermediários.
        </div>
      </div>

      {/* Lado Direito - Fundo Escuro + Card de Acesso */}
      <div className="lg:w-1/2 bg-[#09090b] flex items-center justify-center p-6 flex-1">
        <div className="w-full max-w-[380px] bg-[#121215] border border-[#222227] rounded-2xl p-7 shadow-2xl">
          {apiChecking ? (
            /* Sonda /api/health ainda em andamento */
            <div className="text-center py-4">
              <Loader2 className="w-6 h-6 text-purple-400 animate-spin mx-auto" aria-hidden="true" />
              <h2 className="text-base font-bold text-white mt-4">Conectando ao servidor…</h2>
              <p className="text-xs text-zinc-400 mt-1">Verificando a API do JM Music.</p>
              {onSkip && (
                <button
                  type="button"
                  onClick={onSkip}
                  className="mt-6 w-full text-center text-[11px] text-zinc-400 hover:text-white transition"
                >
                  Voltar ao site sem entrar
                </button>
              )}
            </div>
          ) : apiReady ? (
            /* ===== Conta real (Better Auth) ===== */
            <>
              <div className="text-center mb-5">
                <h2 className="text-lg font-bold text-white">
                  {mode === 'signin' ? 'Entrar na sua conta' : mode === 'recover' ? 'Recuperar acesso do dono' : 'Criar sua conta'}
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  {mode === 'signin'
                    ? 'Seus favoritos, assinatura e aluguéis ficam salvos na conta.'
                    : 'Crie a conta para favoritar, assinar e alugar faixas.'}
                </p>
              </div>

              {/* Login social */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try { await api.signInSocial('google'); }
                    catch { setError('Login com Google ainda não configurado no servidor.'); setBusy(false); }
                  }}
                  className="inline-flex items-center justify-center gap-2 bg-white hover:bg-zinc-100 disabled:opacity-60 text-zinc-900 text-xs font-semibold py-2.5 rounded-xl transition"
                >
                  <span aria-hidden="true" className="font-extrabold">G</span> Google
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try { await api.signInSocial('facebook'); }
                    catch { setError('Login com Facebook ainda não configurado no servidor.'); setBusy(false); }
                  }}
                  className="inline-flex items-center justify-center gap-2 bg-[#1877f2] hover:bg-[#166fe5] disabled:opacity-60 text-white text-xs font-semibold py-2.5 rounded-xl transition"
                >
                  <span aria-hidden="true" className="font-extrabold">f</span> Facebook
                </button>
              </div>
              <div className="flex items-center gap-3 mb-4" aria-hidden="true">
                <span className="flex-1 h-px bg-[#26262e]" />
                <span className="text-[10px] text-zinc-500">ou com e-mail e senha</span>
                <span className="flex-1 h-px bg-[#26262e]" />
              </div>

              {/* Alternador Entrar / Criar conta */}
              <div
                role="group"
                aria-label="Entrar ou criar conta"
                className="grid grid-cols-2 gap-1 bg-[#0d0d10] border border-[#22222a] rounded-xl p-1 mb-5"
              >
                <button
                  type="button"
                  aria-pressed={mode === 'signin'}
                  disabled={busy}
                  onClick={() => switchMode('signin')}
                  className={`py-2 rounded-lg text-xs font-semibold transition ${
                    mode === 'signin'
                      ? 'bg-[#2e1065] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  aria-pressed={mode === 'signup'}
                  disabled={busy}
                  onClick={() => switchMode('signup')}
                  className={`py-2 rounded-lg text-xs font-semibold transition ${
                    mode === 'signup'
                      ? 'bg-[#2e1065] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Criar conta
                </button>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-xs text-zinc-300 mb-1.5">
                      Nome
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        clearError();
                      }}
                      placeholder="Seu nome"
                      maxLength={80}
                      className={`w-full bg-[#0d0d10] border rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none transition ${
                        error ? 'border-red-500/60' : 'border-[#27272e] focus:border-purple-500'
                      }`}
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs text-zinc-300 mb-1.5">
                    E-mail
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearError();
                    }}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'auth-error' : undefined}
                    placeholder="voce@exemplo.com"
                    className={`w-full bg-[#0d0d10] border rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none transition ${
                      error ? 'border-red-500/60' : 'border-[#27272e] focus:border-purple-500'
                    }`}
                  />
                </div>

                <div>
                  <label htmlFor="auth-password" className="block text-xs text-zinc-300 mb-1.5">
                    Senha
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearError();
                    }}
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                      error ? 'auth-error' : mode === 'signup' ? 'auth-password-hint' : undefined
                    }
                    placeholder="••••••••"
                    className={`w-full bg-[#0d0d10] border rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none transition ${
                      error ? 'border-red-500/60' : 'border-[#27272e] focus:border-purple-500'
                    }`}
                  />
                  {mode === 'signup' && (
                    <p id="auth-password-hint" className="text-[10px] text-zinc-500 mt-1">
                      Mínimo de 8 caracteres.
                    </p>
                  )}
                </div>

                {mode === 'recover' && (
                  <div>
                    <label htmlFor="auth-token" className="block text-xs text-zinc-300 mb-1.5">
                      Token de recuperação (ADMIN_RECOVERY_TOKEN da Vercel)
                    </label>
                    <input
                      id="auth-token"
                      type="password"
                      autoComplete="off"
                      value={recoveryToken}
                      onChange={(e) => { setRecoveryToken(e.target.value); clearError(); }}
                      placeholder="Token definido por você na Vercel"
                      className="w-full bg-[#0d0d10] border border-[#27272e] focus:border-purple-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none transition"
                    />
                    <p className="text-[10px] text-zinc-500 mt-1">
                      A senha acima passa a ser a nova senha da conta do dono.
                    </p>
                  </div>
                )}

                {error && (
                  <p
                    id="auth-error"
                    role="alert"
                    className="flex items-start gap-1.5 text-[11px] text-red-400 mt-1"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-px" aria-hidden="true" />
                    <span className="break-words">{error}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#6d28d9] hover:bg-[#7c3aed] disabled:opacity-60 disabled:cursor-not-allowed text-white/90 text-xs font-medium py-3 rounded-xl transition"
                >
                  {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                  {busy
                    ? mode === 'signup'
                      ? 'Criando conta…'
                      : 'Entrando…'
                    : mode === 'signup'
                      ? 'Criar conta'
                      : mode === 'recover'
                        ? 'Redefinir senha e entrar'
                        : 'Entrar'}
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => switchMode(mode === 'recover' ? 'signin' : 'recover')}
                  className="w-full text-center text-[11px] text-zinc-400 hover:text-white transition"
                >
                  {mode === 'recover' ? 'Voltar para entrar' : 'Esqueci a senha (dono do site)'}
                </button>

                {onSkip && (
                  <button
                    type="button"
                    onClick={onSkip}
                    className="w-full text-center text-[11px] text-zinc-400 hover:text-white transition"
                  >
                    Voltar ao site sem entrar
                  </button>
                )}
              </form>
            </>
          ) : (
            /* ===== Demonstração (API offline) ===== */
            <>
              <div className="text-center mb-6">
                <h2 className="text-lg font-bold text-white">Acesso administrativo</h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Entre com o e-mail do administrador para gerenciar o site
                </p>
              </div>

              <div
                role="status"
                className="flex items-start gap-2 bg-[#18181d] border border-[#2a2a31] rounded-xl px-3.5 py-3 mb-4"
              >
                <WifiOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-[11px] text-zinc-400 break-words">
                  API offline — modo demonstração: contas de ouvinte, assinaturas e aluguéis
                  ficam indisponíveis até o servidor voltar.
                </p>
              </div>

              <form onSubmit={submitDemo} noValidate className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs text-zinc-300 mb-1.5">
                    E-mail
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearError();
                    }}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'login-email-error' : undefined}
                    placeholder="voce@exemplo.com"
                    className={`w-full bg-[#0d0d10] border rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none transition ${
                      error ? 'border-red-500/60' : 'border-[#27272e] focus:border-purple-500'
                    }`}
                  />
                  {error && (
                    <p id="login-email-error" role="alert" className="text-[11px] text-red-400 mt-1.5">
                      {error}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#6d28d9] hover:bg-[#7c3aed] text-white/90 text-xs font-medium py-3 rounded-xl transition"
                >
                  Entrar como administrador
                </button>

                <p className="text-[10px] text-zinc-500 text-center">
                  Modo local — contas reais de ouvinte voltam quando a API estiver no ar.
                </p>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => switchMode(mode === 'recover' ? 'signin' : 'recover')}
                  className="w-full text-center text-[11px] text-zinc-400 hover:text-white transition"
                >
                  {mode === 'recover' ? 'Voltar para entrar' : 'Esqueci a senha (dono do site)'}
                </button>

                {onSkip && (
                  <button
                    type="button"
                    onClick={onSkip}
                    className="w-full text-center text-[11px] text-zinc-400 hover:text-white transition"
                  >
                    Voltar ao site sem entrar
                  </button>
                )}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
