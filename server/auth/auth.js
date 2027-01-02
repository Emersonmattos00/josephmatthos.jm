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
import { ADMIN_EMAILS, isAdminEmail } from '../services/adminEmails.js';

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

// Dono do site: conta criada com este e-mail nasce admin (e é promovida
// no login se já existia como listener). Configurável por ADMIN_EMAIL.
// Os quatro e-mails do dono são administradores mesmo em contas de senha
// antigas sem e-mail verificado; cadastro novo por senha neles é bloqueado
// abaixo, então ninguém novo consegue reivindicar um desses e-mails.
const roleFor = (user) => (isAdminEmail(user?.email) ? 'admin' : 'listener');

// Em produção na Vercel, a URL pública é conhecida mesmo sem BETTER_AUTH_URL.
const validUrl = (v) => {
  try { const u = new URL(String(v || '').trim()); return ['http:', 'https:'].includes(u.protocol) ? u.origin : null; }
  catch { return null; }
};
const publicBaseUrl =
  validUrl(process.env.BETTER_AUTH_URL) ||
  validUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  'https://josephmatthos.vercel.app';
for (const origin of [
  publicBaseUrl,
  'https://josephmatthos.vercel.app',
  'https://www.josephmatthos.com.br',
  'https://josephmatthos.com.br',
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
  process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : null,
]) {
  if (origin && origin.startsWith('https://') && !trustedOrigins.includes(origin)) {
    trustedOrigins.push(origin);
  }
}

export const auth = betterAuth({
  database: pool, // Better Auth aceita o Pool do node-postgres diretamente
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: publicBaseUrl,
  ...(trustedOrigins.length ? { trustedOrigins } : {}),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  // Login social (pedido do dono 2026-12-30): cada rede só liga quando as
  // credenciais dela estão nas variáveis da Vercel.
  account: { accountLinking: { enabled: true, trustedProviders: ['google'], requireLocalEmailVerified: false } },
  socialProviders: {
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          },
        }
      : {}),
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
    session: {
      create: {
        after: async (session) => {
          // Conta do dono criada antes desta regra: promove no login.
          await pool.query(
            `UPDATE profiles p SET role = 'admin' FROM "user" u
              WHERE p.id = $1 AND u.id = p.id
                AND lower(p.email) = ANY($2::text[]) AND p.role <> 'admin'`,
            [session.userId, [...ADMIN_EMAILS]]
          );
        },
      },
    },
    user: {
      create: {
        before: async (user, context) => {
          const path = context?.path || '';
          const isCredentialSignup = path.includes('sign-up');
          if (isCredentialSignup && isAdminEmail(user?.email) && context?.headers?.get?.('x-owner-recovery') !== '1') {
            throw new Error('Cadastro por senha bloqueado para e-mails administrativos. Use Continuar com Google.');
          }
          return { data: user };
        },
        after: async (user) => {
          // Perfil de negócio 1:1 com o usuário (id TEXT = "user".id).
          // Se falhar, o erro SOBE: cadastro sem perfil quebraria favoritos/
          // playlists/assinaturas (FK para profiles) de forma silenciosa.
          await pool.query(
            `INSERT INTO profiles (id, email, display_name, role)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (id) DO UPDATE
               SET email = EXCLUDED.email,
                   display_name = COALESCE(EXCLUDED.display_name, profiles.display_name),
                   role = CASE WHEN EXCLUDED.role = 'admin' THEN 'admin' ELSE profiles.role END`,
            [user.id, user.email, user.name ?? null, roleFor(user)]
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
