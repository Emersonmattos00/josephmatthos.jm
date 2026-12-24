// server/auth/auth.js
// ----------------------------------------------------------------------------
// Autenticação com Better Auth sobre o Neon (integração recomendada pela
// documentação do Neon). Cadastro/login/sessões ficam nas tabelas do Better
// Auth ("user", "session", "account", "verification") e o perfil de negócio
// fica em `profiles`, sincronizado por databaseHooks a cada cadastro.
//
// Se mais tarde optar pela integração GERENCIADA (Neon Auth no painel), o
// ponto de troca é isolado aqui — as rotas e middlewares não mudam.
//
// OAuth (Google etc.) pode ser ligado depois adicionando socialProviders.
// ----------------------------------------------------------------------------

import { betterAuth } from 'better-auth';
import { pool } from '../db/neon.js';

// Origens confiáveis para o navegador (Fase 3 — front em :3000 falando com a
// API via proxy de mesma origem). O Better Auth valida o cabeçalho Origin em
// POSTs; sem esta lista, o login pelo site seria rejeitado como CSRF.
// Configure em .env: BETTER_AUTH_TRUSTED_ORIGINS=http://localhost:3000,https://seu-dominio
// Só origens http(s) explícitas: um '*' aqui anularia a proteção CSRF do
// Better Auth, então curingas e valores malformados são descartados com aviso.
const trustedOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter((origin) => {
    if (!origin) return false;
    try {
      const url = new URL(origin);
      if (!['http:', 'https:'].includes(url.protocol) || origin.includes('*')) throw new Error();
      return true;
    } catch {
      console.warn(`[auth] BETTER_AUTH_TRUSTED_ORIGINS: origem ignorada (inválida/curinga): ${origin}`);
      return false;
    }
  });

if (process.env.NODE_ENV === 'production' && !process.env.BETTER_AUTH_URL) {
  console.warn('[auth] BETTER_AUTH_URL ausente em produção — usando http://localhost:8787; cookies/origens podem quebrar.');
}

export const auth = betterAuth({
  database: pool, // Better Auth aceita o Pool do node-postgres diretamente
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:8787',
  ...(trustedOrigins.length ? { trustedOrigins } : {}),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  // Limite próprio do Better Auth nos endpoints de autenticação (além do
  // rateLimit 'sensitive' aplicado em server/index.js no sign-in/sign-up).
  rateLimit: {
    enabled: true,
    window: 60,
    max: 30,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 dias
    updateAge: 60 * 60 * 24,       // renova a cada dia
  },
  advanced: {
    cookiePrefix: 'jm',
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          // Perfil de negócio 1:1 com o usuário (id TEXT = "user".id).
          // Se falhar, o erro SOBE: cadastro sem perfil quebraria favoritos/
          // playlists/assinaturas (FK para profiles) de forma silenciosa.
          await pool.query(
            `INSERT INTO profiles (id, email, display_name, role)
             VALUES ($1, $2, $3, 'listener')
             ON CONFLICT (id) DO UPDATE
               SET email = EXCLUDED.email,
                   display_name = COALESCE(EXCLUDED.display_name, profiles.display_name)`,
            [user.id, user.email, user.name ?? null]
          );
        },
      },
      update: {
        // Mantém profiles sincronizado (e-mail/nome): set-admin e o painel
        // resolvem o usuário por profiles.email.
        after: async (user) => {
          await pool.query(
            `UPDATE profiles
                SET email = $2, display_name = COALESCE($3, display_name)
              WHERE id = $1`,
            [user.id, user.email, user.name ?? null]
          );
        },
      },
    },
  },
});
