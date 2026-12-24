// scripts/_confirm.mjs — utilidades compartilhadas dos scripts operacionais.
// Nenhum script escreve em banco/arquivo de produção sem confirmação
// explícita: prompt interativo no terminal ou flag --yes (automação).

import { createInterface } from 'node:readline/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Carrega o .env da raiz (os scripts antigos só liam process.env). */
export async function loadEnv() {
  try {
    const { default: dotenv } = await import('dotenv');
    dotenv.config({ path: resolve(ROOT, '.env') });
  } catch {
    console.warn('[env] pacote dotenv indisponível — usando só variáveis do ambiente.');
  }
}

/** Descrição do destino SEM credenciais (host + banco) para o prompt. */
export function maskedDbTarget(conn) {
  try {
    const url = new URL(conn);
    return `${url.hostname}${url.pathname}`;
  } catch {
    return '(URL de banco inválida)';
  }
}

/** TLS verificado por padrão; ver server/db/neon.js. */
export function sslOption(conn) {
  if (!conn || conn.includes('sslmode=disable')) return false;
  return { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== 'false' };
}

/**
 * Exige confirmação antes de uma escrita. Com --yes, segue direto (o
 * operador assumiu). Sem TTY e sem --yes, aborta em vez de escrever.
 */
export async function confirmOrExit(action, argv = process.argv) {
  if (argv.includes('--yes')) return;
  if (!process.stdin.isTTY) {
    console.error(`\nAbortado: "${action}" exige confirmação. Rode no terminal ou passe --yes.`);
    process.exit(1);
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(`\n${action}\nDigite "sim" para continuar: `);
    if (answer.trim().toLowerCase() !== 'sim') {
      console.error('Abortado pelo operador. Nada foi escrito.');
      process.exit(1);
    }
  } finally {
    rl.close();
  }
}
