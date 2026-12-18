// scripts/fill-durations.mjs
// Lê a duração real dos MP3 no Cloudflare R2 e reescreve o mockData.js
// com os tempos reais em segundos.

import fs from 'node:fs/promises';
import path from 'node:path';
import { parseBuffer } from 'music-metadata';

const R2 = 'https://pub-9eaf26fd8c784a62bae2457a45edc7d2.r2.dev';
const MOCK_PATH = path.resolve('src/data/mockData.js');

// Regex para capturar todas as chamadas makeTrack(...) no mockData.js
const TRACK_RE =
  /makeTrack\(\s*(\d+)\s*,\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*(\d+)\s*,\s*'([^']*)'/g;

async function fetchDuration(url) {
  try {
    const res = await fetch(url, {
      headers: { Range: 'bytes=0-' }, // garante leitura parcial
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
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
        const url = `${R2}/premium/${audioPath}`;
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

  await fs.writeFile(MOCK_PATH, updated, 'utf8');
  console.log('mockData.js atualizado com as durações reais.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
