// server/env.js
// ----------------------------------------------------------------------------
// Carrega o .env da RAIZ do projeto independente do diretório de execução.
//
// Este módulo DEVE ser o primeiro import de server/index.js: em ESM as
// dependências são avaliadas na ordem dos imports — assim o .env está no
// process.env ANTES de db/neon.js (que lê DATABASE_URL na avaliação do
// módulo) e de auth/auth.js serem executados.
//
// Colocar dotenv.config() no corpo de index.js NÃO funciona: os imports são
// içados (hoisted) e rodam antes de qualquer linha do corpo do módulo.
//
// Ordem: raiz primeiro (prioridade); server/.env só preenche variáveis
// ainda ausentes (dotenv nunca sobrescreve variáveis existentes).
// ----------------------------------------------------------------------------

import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const SERVER_DIR = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(SERVER_DIR, '..', '.env') }); // raiz (prioridade)
dotenv.config({ path: resolve(SERVER_DIR, '.env') });       // fallback local
