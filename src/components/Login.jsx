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
 * Tela de acesso do administrador (autenticação de demonstração).
 * O site é público — esta tela existe apenas para liberar o Painel.
 * Os botões sociais simulados foram removidos: sem OAuth real eles
 * permitiam entrar como administrador com um clique (falha de segurança).
 * Autenticação com servidor fica para a Fase 2.
 */
export default function Login({ onLogin, onSkip, artistName = 'Joseph Matthos' }) {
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
            <h2 className="text-lg font-bold text-white">Acesso administrativo</h2>
            <p className="text-xs text-zinc-400 mt-1">
              Entre com o e-mail do administrador para gerenciar o site
            </p>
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
              Ambiente de demonstração — a validação real com servidor entra na Fase 2.
            </p>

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
        </div>
      </div>
    </div>
  );
}