import React, { useState } from 'react';
import { Music2, Headphones, Heart, ShoppingBag } from 'lucide-react';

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

/**
 * Tela de entrada (autenticação simulada, ambiente de demonstração).
 * Restringe o acesso ao e-mail do administrador.
 */
export default function Login({ onLogin, artistName = 'Joseph Matthos' }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [themeSrc, setThemeSrc] = useState(THEME_IMAGE_LOCAL);

  const validateAndLogin = (inputEmail) => {
    const value = String(inputEmail || '').trim().toLowerCase();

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
    onLogin(value);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    validateAndLogin(email);
  };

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
              <span>Salve suas músicas favoritas</span>
            </div>
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Compre produtos oficiais na loja</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-white/80">
          Música autoral, sem intermediários.
        </div>
      </div>

      {/* Lado Direito - Fundo Escuro + Card de Login */}
      <div className="lg:w-1/2 bg-[#09090b] flex items-center justify-center p-6 flex-1">
        <div className="w-full max-w-[380px] bg-[#121215] border border-[#222227] rounded-2xl p-7 shadow-2xl">
          <div className="text-center mb-6">
            <h2 className="text-lg font-bold text-white">{artistName}</h2>
            <p className="text-xs text-zinc-400 mt-1">
              Entre para ouvir e salvar seus favoritos
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => validateAndLogin(ADMIN_EMAIL)}
              className="w-full flex items-center justify-center gap-2.5 bg-[#18181c] hover:bg-[#222228] border border-[#2c2c34] text-white text-xs font-medium py-3 px-4 rounded-xl transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"/>
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"/>
                <path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.9z"/>
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5L1.6 17c1.9 3.9 5.8 7 10.4 7z"/>
              </svg>
              Continue com Google
            </button>

            <button
              type="button"
              onClick={() => validateAndLogin(ADMIN_EMAIL)}
              className="w-full flex items-center justify-center gap-2.5 bg-[#18181c] hover:bg-[#222228] border border-[#2c2c34] text-white text-xs font-medium py-3 px-4 rounded-xl transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 21 21" aria-hidden="true">
                <rect x="1" y="1" width="9" height="9" fill="#f25022"/>
                <rect x="1" y="11" width="9" height="9" fill="#00a4ef"/>
                <rect x="11" y="1" width="9" height="9" fill="#7fba00"/>
                <rect x="11" y="11" width="9" height="9" fill="#ffb900"/>
              </svg>
              Continue com Microsoft
            </button>
          </div>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#222227]" />
            </div>
            <div className="relative flex justify-center text-[11px] text-zinc-500">
              <span className="bg-[#121215] px-2">ou</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
                  if (error) setError('');
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'login-email-error' : undefined}
                placeholder="emerson.mattos00@gmail.com"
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
              Continuar com e-mail
            </button>

            <p className="text-[10px] text-zinc-500 text-center">
              Ambiente de demonstração — nenhum dado é enviado a servidores.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}