// scripts/verify-audio-urls.mjs
// Verifica se todos os MP3 e capas cadastrados no catálogo existem no
// Cloudflare R2 — importando mockData.js diretamente (ESM), sem regex.
// Assim faixas com apóstrofos (ex.: "Let's Go!") e qualquer outro título
// são sempre incluídas na verificação.
//
// Uso:
//   node scripts/verify-audio-urls.mjs
//
// Classifica cada faixa em: OK (200), ERRO (404/410/outros) ou PENDENTE
// (sem endereço de áudio — modo simulado). Também verifica as capas dos
// álbuns, aponta faixas com duração de 30s (placeholder a conferir) e
// caminhos suspeitos (pontos duplicados, maiúsculas no nome do arquivo).

import { INITIAL_TRACKS, INITIAL_ALBUMS, CATALOG_VERSION } from '../src/data/mockData.js';

const TIMEOUT_MS = 15000;
const RETRIES = 2;
const CONCURRENCY = 16;

const results = { ok: [], broken: [], pending: [] };

async function head(url) {
  // Só verifica URLs https do catálogo (nada de file:/http interno etc.).
  let parsed;
  try { parsed = new URL(url); } catch { return 'url-invalida'; }
  if (parsed.protocol !== 'https:') return 'url-nao-https';
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { method: 'HEAD', signal: controller.signal, redirect: 'manual' });
      clearTimeout(timer);
      return res.status;
    } catch (err) {
      clearTimeout(timer);
      if (attempt === RETRIES) return `rede: ${err?.name || 'erro'}`;
    }
  }
}

const urlCache = new Map();
async function checkUrl(url) {
  if (urlCache.has(url)) return urlCache.get(url);
  const status = await head(url);
  urlCache.set(url, status);
  return status;
}

// ---- Faixas ----
console.log(`Catálogo v${CATALOG_VERSION}: ${INITIAL_TRACKS.length} faixas, ${INITIAL_ALBUMS.length} álbuns.\n`);

const audioPaths = [...new Set(INITIAL_TRACKS.filter((t) => t.audioUrl).map((t) => t.audioUrl))];
console.log(`Endereços de MP3 distintos a verificar: ${audioPaths.length}\n`);

let done = 0;
async function worker(queue) {
  while (queue.length) {
    const url = queue.shift();
    const status = await checkUrl(url);
    if (status === 200) results.ok.push(url);
    else results.broken.push({ url, status });
    done++;
    process.stdout.write(`\rMP3 verificados: ${done}/${audioPaths.length}`);
  }
}
const queue = [...audioPaths];
await Promise.all(Array.from({ length: CONCURRENCY }, () => worker(queue)));
console.log('\n');

// ---- Capas dos álbuns ----
const coverUrls = [...new Set(INITIAL_ALBUMS.map((a) => a.cover).filter(Boolean))];
let coverBroken = [];
for (const url of coverUrls) {
  const status = await checkUrl(url);
  if (status !== 200) coverBroken.push({ url, status });
}
console.log(`Capas de álbuns verificadas: ${coverUrls.length - coverBroken.length}/${coverUrls.length} OK\n`);

// ---- Relatório ----
const tracksByUrl = (url) =>
  INITIAL_TRACKS.filter((t) => t.audioUrl === url).map((t) => `#id ${t.id} "${t.title}" (${t.album})`);

console.log('=== RESUMO ===');
console.log(`Faixas no catálogo:        ${INITIAL_TRACKS.length}`);
console.log(`Com MP3 cadastrado:        ${INITIAL_TRACKS.filter((t) => t.audioUrl).length}`);
console.log(`Sem MP3 (modo simulado):   ${INITIAL_TRACKS.filter((t) => !t.audioUrl).length}`);
console.log(`MP3 distintos verificados: ${audioPaths.length}`);
console.log(`MP3 OK (HTTP 200):         ${results.ok.length}`);
console.log(`MP3 com problema:          ${results.broken.length}`);
console.log(`Capas com problema:        ${coverBroken.length}\n`);

if (results.broken.length) {
  console.log('=== MP3 COM PROBLEMA ===');
  for (const { url, status } of results.broken) {
    console.log(`  [${status}] ${url}`);
    for (const t of tracksByUrl(url)) console.log(`        ${t}`);
  }
  console.log('');
}

if (coverBroken.length) {
  console.log('=== CAPAS COM PROBLEMA ===');
  for (const { url, status } of coverBroken) console.log(`  [${status}] ${url}`);
  console.log('');
}

// Faixas sem áudio (pendentes de envio)
const pendentes = INITIAL_TRACKS.filter((t) => !t.audioUrl);
if (pendentes.length) {
  console.log(`=== ${pendentes.length} FAIXAS SEM ENDEREÇO DE ÁUDIO (MODO SIMULADO) ===`);
  for (const t of pendentes) console.log(`  id ${t.id}  "${t.title}"  — álbum: ${t.album}`);
  console.log('');
}

// Durações placeholder de 30s a conferir
const dur30 = INITIAL_TRACKS.filter((t) => t.duration === 30);
if (dur30.length) {
  console.log(`=== ${dur30.length} FAIXAS COM DURAÇÃO 30s (CONFERIR COM O ARQUIVO REAL) ===`);
  for (const t of dur30) console.log(`  id ${t.id}  "${t.title}"  — álbum: ${t.album}  — MP3: ${t.audioUrl ? 'sim' : 'não'}`);
  console.log('');
}

// Caminhos suspeitos: pontos duplicados ou maiúsculas no nome do arquivo
const suspeitos = audioPaths.filter(
  (p) => /\.\./.test(p) || /[A-Z]/.test(p.split('/').pop() || '')
);
if (suspeitos.length) {
  console.log(`=== ${suspeitos.length} CAMINHOS SUSPEITOS (conferir no bucket) ===`);
  for (const p of suspeitos) console.log(`  ${p}`);
  console.log('');
}

if (results.broken.length || coverBroken.length) process.exitCode = 1;
