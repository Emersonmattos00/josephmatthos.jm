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
const trustedOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

export const auth = betterAuth({
  database: pool, // Better Auth aceita o Pool do node-postgres diretamente
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:8787',
  ...(trustedOrigins.length ? { trustedOrigins } : {}),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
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
          // Perfil de negócio 1:1 com o usuário (id TEXT = "user".id)
          await pool.query(
            `INSERT INTO profiles (id, email, display_name, role)
             VALUES ($1, $2, $3, 'listener')
             ON CONFLICT (id) DO NOTHING`,
            [user.id, user.email, user.name ?? null]
          );
        },
      },
    },
  },
});
