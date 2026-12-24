// scripts/fill-durations.mjs
// Lê a duração real dos MP3 no Cloudflare R2 e reescreve o mockData.js
// com os tempos reais em segundos.
//
// Uso:
//   node scripts/fill-durations.mjs           # dry-run: só mostra o que faria
//   node scripts/fill-durations.mjs --apply   # grava (com confirmação e .bak)
// Requer o pacote music-metadata (não está nas dependências — ver relatório).

import fs from 'node:fs/promises';
import path from 'node:path';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { confirmOrExit } from './_confirm.mjs';

let parseBuffer;
try {
  ({ parseBuffer } = await import('music-metadata'));
} catch {
  console.error('Pacote "music-metadata" não instalado. Instale como devDependency para usar este script.');
  process.exit(1);
}

const APPLY = process.argv.includes('--apply');
const MAX_BYTES = 64 * 1024 * 1024; // teto por MP3 (não baixar arquivo gigante p/ memória)
const TIMEOUT_MS = 30_000;

const R2 = 'https://pub-9eaf26fd8c784a62bae2457a45edc7d2.r2.dev';
const MOCK_PATH = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'mockData.js');

// Regex para capturar todas as chamadas makeTrack(...) no mockData.js
const TRACK_RE =
  /makeTrack\(\s*(\d+)\s*,\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*(\d+)\s*,\s*'([^']*)'/g;

async function fetchDuration(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return null;
    const declared = Number(res.headers.get('content-length'));
    if (Number.isFinite(declared) && declared > MAX_BYTES) {
      console.warn(`Arquivo grande demais (${declared} bytes), pulando:`, url);
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) return null;
    const meta = await parseBuffer(buf, 'audio/mpeg');
    const d = meta?.format?.duration;
    return Number.isFinite(d) && d > 0 ? Math.round(d) : null;
  } catch (e) {
    console.warn('Falha ao ler duração:', url, e.message);
    return null;
  }
}

async function main() {
  const content = await fs.readFile(MOCK_PATH, 'utf8');

  // 1. Extrai todas as faixas com audioUrl preenchido
  const matches = [...content.matchAll(TRACK_RE)];
  console.log(`Faixas encontradas: ${matches.length}`);

  const durations = new Map();

  // 2. Processa em lotes de 8 para não sobrecarregar
  const batchSize = 8;
  for (let i = 0; i < matches.length; i += batchSize) {
    const batch = matches.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (m) => {
        const [, id, title, album, , audioPath] = m;
        if (!audioPath) return;
        // Caminho vindo do mockData: sem traversal nem URL absoluta embutida.
        if (audioPath.includes('..') || audioPath.startsWith('/') || audioPath.includes('://')) {
          console.warn(`#${id} caminho de áudio suspeito, pulando: ${audioPath}`);
          return;
        }
        const url = `${R2}/premium/${audioPath.split('/').map(encodeURIComponent).join('/')}`;
        const dur = await fetchDuration(url);
        if (dur) {
          durations.set(Number(id), dur);
          console.log(`#${id} ${title} → ${dur}s`);
        }
      })
    );
    console.log(`Progresso: ${Math.min(i + batchSize, matches.length)}/${matches.length}`);
  }

  // 3. Reescreve as chamadas makeTrack(...) incluindo { duration: X }
  let updated = content;
  for (const [id, dur] of durations) {
    // Procura a chamada makeTrack cujo primeiro argumento é este id
    const re = new RegExp(
      `(makeTrack\\(\\s*${id}\\s*,[^\\n]*?)(\\))(,?\\s*//|,?\\s*$)`,
      'm'
    );
    updated = updated.replace(re, (full, prefix, _close, suffix) => {
      // Se já tem opts { ... }, insere duration dentro
      if (prefix.includes('{')) {
        if (prefix.includes('duration')) return full;
        return `${prefix.replace('{', `{ duration: ${dur}, `)})${suffix}`;
      }
      return `${prefix}, { duration: ${dur} })${suffix}`;
    });
  }

  if (!APPLY) {
    console.log(`\nDry-run: ${durations.size} durações seriam gravadas em src/data/mockData.js. Use --apply para gravar.`);
    return;
  }
  await confirmOrExit(`Reescrever src/data/mockData.js com ${durations.size} durações (backup .bak será criado)?`);
  await fs.copyFile(MOCK_PATH, `${MOCK_PATH}.bak`);
  await fs.writeFile(MOCK_PATH, updated, 'utf8');
  console.log('mockData.js atualizado com as durações reais (backup em mockData.js.bak).');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
