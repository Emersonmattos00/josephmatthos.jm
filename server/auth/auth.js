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

export const auth = betterAuth({
  database: pool, // Better Auth aceita o Pool do node-postgres diretamente
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:8787',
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
