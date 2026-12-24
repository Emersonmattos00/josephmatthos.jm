// scripts/migrate-catalog-to-neon.mjs
// ============================================================================
// Migração do catálogo do JM Music (mockData.js → Neon PostgreSQL).
//
// PRINCÍPIOS (decisão de infraestrutura — seção 5):
//   * NÃO apaga nem substitui nada: por padrão (dry-run) apenas VALIDA e
//     gera o relatório de conferência + os arquivos de seed SQL.
//   * Nada é gravado no Neon sem `--apply` E a variável DATABASE_URL.
//   * Os IDs existentes (433 faixas / 38 álbuns) são preservados por INSERT
//     explícito + setval das sequências identity.
//
// Uso:
//   node scripts/migrate-catalog-to-neon.mjs            # dry-run + relatório + seed
//   node scripts/migrate-catalog-to-neon.mjs --apply    # grava no Neon (exige DATABASE_URL)
//   node scripts/migrate-catalog-to-neon.mjs --apply --force
//       # permite atualizar linhas existentes (INSERT … ON CONFLICT DO UPDATE)
//
// Saídas (dry-run e apply):
//   server/db/migrations/002_seed_albums.sql
//   server/db/migrations/003_seed_tracks.sql
//   docs/relatorio-conferencia-catalogo.md
//   docs/relatorio-conferencia-catalogo.json
// ============================================================================

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv, confirmOrExit, maskedDbTarget, sslOption } from './_confirm.mjs';

await loadEnv();

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const MIGRATIONS_DIR = join(ROOT, 'server', 'db', 'migrations');
const DOCS_DIR = join(ROOT, 'docs');
const R2_BASE = 'https://pub-9eaf26fd8c784a62bae2457a45edc7d2.r2.dev';

const APPLY = process.argv.includes('--apply');
const FORCE = process.argv.includes('--force');

// ---------------------------------------------------------------------------
// 1. Carrega o catálogo ATUAL (fonte única da verdade até a migração ser
//    confirmada). Import ESM — sem regex, títulos com apóstrofo incluídos.
// ---------------------------------------------------------------------------
const { INITIAL_ALBUMS, INITIAL_TRACKS, CATALOG_VERSION } = await import(
  join(ROOT, 'src', 'data', 'mockData.js')
);

// ---------------------------------------------------------------------------
// 2. Utilitários
// ---------------------------------------------------------------------------
const slugify = (text) =>
  String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove acentos
    .toLowerCase()
    .replace(/['’]/g, '')            // apóstrofos somem (Let's → lets)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const q = (value) => {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`Número não finito no catálogo: ${value}`);
    return String(value);
  }
  // Aspas simples dobradas (escape SQL) e barras invertidas escapadas:
  // com standard_conforming_strings=off, '\' + "'" escaparia a aspa.
  return `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
};

const audioKeyFromUrl = (url) => {
  if (!url) return null;
  const prefix = `${R2_BASE}/premium/`;
  if (!url.startsWith(prefix)) return { __erro: `URL fora do prefixo ${prefix}` };
  return url.slice(prefix.length);
};

const coverKeyFromUrl = (url) => {
  if (!url) return null;
  const prefix = `${R2_BASE}/`;
  if (!url.startsWith(prefix)) return { __erro: `URL fora do domínio ${R2_BASE}` };
  // Chave completa a partir da raiz do bucket (ex.: assets/img/x.webp).
  return url.slice(prefix.length);
};

// Chave segura: nenhum segmento do caminho pode ser '.'/'..' (traversal) ou
// vazio. Nomes de ARQUIVO com ".." no meio (ex.: "ninguem..mp3", verificados
// no R2 com HTTP 200) são legítimos — o que se rejeita é segmento inteiro.
const isSafeKey = (key) =>
  String(key)
    .split('/')
    .every((segment) => segment !== '.' && segment !== '..' && segment.length > 0);

// ---------------------------------------------------------------------------
// 3. Mapeia e valida — NADA é escrito antes de todas as validações passarem
// ---------------------------------------------------------------------------
const errors = [];
const warnings = [];

// 3a. Álbuns
const albums = INITIAL_ALBUMS.map((a) => ({
  id: a.id,
  title: a.title,
  slug: slugify(a.title),
  description: a.description ?? null,
  cover_key: coverKeyFromUrl(a.cover),
  release_year: a.year ?? null,
  featured: !!a.featured,
  published: a.published !== false,
}));

const albumIds = new Set();
for (const a of albums) {
  if (albumIds.has(a.id)) errors.push(`Álbum com id duplicado: ${a.id} (${a.title})`);
  albumIds.add(a.id);
  if (!Number.isSafeInteger(a.id) || a.id <= 0) errors.push(`Álbum com id inválido: ${a.id}`);
  if (typeof a.title !== 'string' || !a.title.trim()) errors.push(`Álbum ${a.id} sem título.`);
  if (!a.slug) errors.push(`Álbum ${a.id} (${a.title}) não gera slug.`);
  if (a.release_year !== null && !Number.isInteger(a.release_year)) {
    errors.push(`Álbum ${a.id} com ano inválido: ${a.release_year}`);
  }
  if (a.cover_key && a.cover_key.__erro) errors.push(`Álbum ${a.id}: ${a.cover_key.__erro}`);
  else if (a.cover_key && !isSafeKey(a.cover_key)) {
    errors.push(`Álbum ${a.id}: chave de capa insegura (${a.cover_key})`);
  }
}
{
  const slugs = new Map();
  for (const a of albums) {
    if (slugs.has(a.slug)) errors.push(`Slug de álbum duplicado: "${a.slug}" (${slugs.get(a.slug)} e ${a.id})`);
    slugs.set(a.slug, a.id);
  }
}

// 3b. Faixas (albumId já anexado pelo próprio mockData; reconfere por título)
const titleToAlbum = new Map(INITIAL_ALBUMS.map((a) => [a.title, a.id]));
const tracks = INITIAL_TRACKS.map((t) => {
  const albumId = t.albumId ?? titleToAlbum.get(t.album) ?? null;
  let audio_key = audioKeyFromUrl(t.audioUrl);
  if (audio_key && audio_key.__erro) {
    errors.push(`Faixa ${t.id} "${t.title}": ${audio_key.__erro}`);
    audio_key = null;
  }
  if (audio_key && !isSafeKey(audio_key)) {
    errors.push(`Faixa ${t.id} "${t.title}": chave de áudio insegura (${audio_key})`);
    audio_key = null;
  }
  return {
    id: t.id,
    album_id: albumId,
    title: t.title,
    track_order: t.order ?? 0,
    duration_seconds: Number.isFinite(t.duration) && t.duration > 0 ? Math.round(t.duration) : 0,
    preview_key: null, // prévias de 30 s ainda não existem no R2 — campo fica para a Fase 3
    audio_key,
    plays: Number.isFinite(t.plays) && t.plays > 0 ? Math.round(t.plays) : 0,
    featured: !!t.featured,
    published: t.published !== false,
  };
});

const trackIds = new Set();
const pairOrder = new Set();
for (const t of tracks) {
  if (!Number.isSafeInteger(t.id) || t.id <= 0) errors.push(`Faixa com id inválido: ${t.id}`);
  if (typeof t.title !== 'string' || !t.title.trim()) errors.push(`Faixa ${t.id} sem título.`);
  if (!Number.isInteger(t.track_order) || t.track_order < 0) {
    errors.push(`Faixa ${t.id} com ordem inválida: ${t.track_order}`);
  }
  if (trackIds.has(t.id)) errors.push(`Faixa com id duplicado: ${t.id} (${t.title})`);
  trackIds.add(t.id);
  if (t.album_id == null) errors.push(`Faixa ${t.id} "${t.title}" sem álbum (albumId nulo)`);
  const pair = `${t.album_id}#${t.track_order}`;
  if (pairOrder.has(pair)) warnings.push(`Posição repetida no álbum ${t.album_id}: ordem ${t.track_order}`);
  pairOrder.add(pair);
}

// 3c. Consistências de catálogo
const withAudio = tracks.filter((t) => t.audio_key);
const withoutAudio = tracks.filter((t) => !t.audio_key);
const distinctAudioKeys = [...new Set(withAudio.map((t) => t.audio_key))];
const dur30 = tracks.filter((t) => t.duration_seconds === 30);
const tracksWithOwnCover = INITIAL_TRACKS.filter((t) => t.coverUrl).length;

if (withAudio.length !== INITIAL_TRACKS.filter((t) => t.audioUrl).length) {
  errors.push('Contagem de faixas com áudio divergiu do mockData — interromper.');
}

const check = (label, ok, detail) => ({ label, ok, detail });

const checks = [
  check('Faixas no catálogo = 433', tracks.length === 433, `${tracks.length}`),
  check('Álbuns no catálogo = 38', albums.length === 38, `${albums.length}`),
  check('Relação faixa→álbum mapeada (433/433)', tracks.every((t) => t.album_id != null),
    `${tracks.filter((t) => t.album_id != null).length}/433`),
  check('Sem ids duplicados (faixas)', new Set(tracks.map((t) => t.id)).size === tracks.length,
    `${new Set(tracks.map((t) => t.id)).size}/${tracks.length}`),
  check('Sem ids duplicados (álbuns)', new Set(albums.map((a) => a.id)).size === albums.length,
    `${new Set(albums.map((a) => a.id)).size}/${albums.length}`),
  check('Sem slugs de álbum duplicados', new Set(albums.map((a) => a.slug)).size === albums.length,
    `${new Set(albums.map((a) => a.slug)).size}`),
  check('Sem posições repetidas dentro do álbum', pairOrder.size === tracks.length,
    `${pairOrder.size}/${tracks.length}`),
  check('Chaves de áudio seguras (sem traversal)', withAudio.every((t) => isSafeKey(t.audio_key)),
    `${distinctAudioKeys.length} chaves distintas`),
  check('Faixas com MP3 cadastrado = 404', withAudio.length === 404, `${withAudio.length}`),
  check('Faixas sem MP3 (modo simulado) = 29', withoutAudio.length === 29, `${withoutAudio.length}`),
  check('Nenhuma faixa com capa própria (herdam capa do álbum)', tracksWithOwnCover === 0,
    `${tracksWithOwnCover} faixas com capa própria`),
];

// Contagens históricas (433/38/404/29) são informativas — o catálogo evolui.
// Já as verificações estruturais reprovadas bloqueiam o --apply (antes o
// relatório mostrava FALHOU e o script gravava mesmo assim).
const STRUCTURAL_CHECKS = [
  'Relação faixa→álbum mapeada (433/433)',
  'Sem ids duplicados (faixas)',
  'Sem ids duplicados (álbuns)',
  'Sem slugs de álbum duplicados',
  'Sem posições repetidas dentro do álbum',
  'Chaves de áudio seguras (sem traversal)',
];
const structuralFailures = checks.filter((c) => STRUCTURAL_CHECKS.includes(c.label) && !c.ok);
if (APPLY && structuralFailures.length) {
  console.error('\nERROS estruturais — --apply bloqueado:');
  for (const c of structuralFailures) console.error(`  ✗ ${c.label} — ${c.detail}`);
  process.exit(1);
}

if (errors.length) {
  console.error('\nERROS — migração interrompida antes de gerar qualquer arquivo:\n');
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// 4. Gera o SQL de seed (executado só com --apply)
// ---------------------------------------------------------------------------
const albumValues = albums
  .map((a) => `  (${a.id}, ${q(a.title)}, ${q(a.slug)}, ${q(a.description)}, ${q(a.cover_key)}, ${q(a.release_year)}, ${a.featured}, ${a.published})`)
  .join(',\n');

const albumsSql = `-- 002_seed_albums.sql — gerado em ${new Date().toISOString()}
-- Catálogo v${CATALOG_VERSION} — ${albums.length} álbuns com IDs preservados.
-- Idempotente apenas com --force (INSERT … ON CONFLICT); nunca apaga dados.
BEGIN;
INSERT INTO albums (id, title, slug, description, cover_key, release_year, featured, published) VALUES
${albumValues}
${FORCE ? 'ON CONFLICT (id) DO UPDATE SET\n  title = EXCLUDED.title,\n  slug = EXCLUDED.slug,\n  description = EXCLUDED.description,\n  cover_key = EXCLUDED.cover_key,\n  release_year = EXCLUDED.release_year,\n  featured = EXCLUDED.featured,\n  published = EXCLUDED.published' : ''};
SELECT setval(pg_get_serial_sequence('albums','id'), (SELECT MAX(id) FROM albums));
COMMIT;
`;

const trackValues = tracks
  .map((t) => `  (${t.id}, ${t.album_id}, ${q(t.title)}, ${t.track_order}, ${t.duration_seconds}, ${q(t.preview_key)}, ${q(t.audio_key)}, ${t.plays}, ${t.featured}, ${t.published})`)
  .join(',\n');

const tracksSql = `-- 003_seed_tracks.sql — gerado em ${new Date().toISOString()}
-- Catálogo v${CATALOG_VERSION} — ${tracks.length} faixas com IDs preservados,
-- relacionadas por album_id (chave estrangeira real, fim do relacionamento por texto).
BEGIN;
INSERT INTO tracks (id, album_id, title, track_order, duration_seconds, preview_key, audio_key, plays, featured, published) VALUES
${trackValues}
${FORCE ? 'ON CONFLICT (id) DO UPDATE SET\n  album_id = EXCLUDED.album_id,\n  title = EXCLUDED.title,\n  track_order = EXCLUDED.track_order,\n  duration_seconds = EXCLUDED.duration_seconds,\n  preview_key = EXCLUDED.preview_key,\n  audio_key = EXCLUDED.audio_key,\n  plays = EXCLUDED.plays,\n  featured = EXCLUDED.featured,\n  published = EXCLUDED.published' : ''};
SELECT setval(pg_get_serial_sequence('tracks','id'), (SELECT MAX(id) FROM tracks));
COMMIT;
`;

// ---------------------------------------------------------------------------
// 5. Relatório de conferência (o que o cliente revisa ANTES do --apply)
// ---------------------------------------------------------------------------
const generatedAt = new Date().toISOString();
const report = {
  gerado_em: generatedAt,
  modo: APPLY ? 'apply' : 'dry-run',
  catalogo: {
    versao: CATALOG_VERSION,
    fonte: 'src/data/mockData.js',
    albuns: albums.length,
    faixas: tracks.length,
    faixas_com_audio: withAudio.length,
    faixas_sem_audio: withoutAudio.length,
    audio_keys_distintos: distinctAudioKeys.length,
    faixas_com_capa_propria: tracksWithOwnCover,
  },
  validacoes: checks,
  avisos: warnings,
  erros_bloqueantes: errors,
  albuns: albums.map((a) => ({
    ...a,
    faixas: tracks.filter((t) => t.album_id === a.id).length,
    faixas_sem_audio: tracks.filter((t) => t.album_id === a.id && !t.audio_key).length,
  })),
  faixas_sem_audio: withoutAudio.map((t) => ({
    id: t.id, titulo: t.title, album_id: t.album_id,
    album: INITIAL_ALBUMS.find((a) => a.id === t.album_id)?.title ?? `#${t.album_id}`,
    duracao_segundos: t.duration_seconds,
  })),
  duracoes_30s_a_conferir: dur30.map((t) => ({
    id: t.id, titulo: t.title, album: INITIAL_ALBUMS.find((a) => a.id === t.album_id)?.title,
  })),
  arquivos_gerados: [
    'server/db/migrations/002_seed_albums.sql',
    'server/db/migrations/003_seed_tracks.sql',
  ],
  proximo_passo: APPLY
    ? 'Dados GRAVADOS no Neon. Conferir com 004_verify.sql.'
    : 'Nada foi gravado no Neon. Criar o projeto, aplicar 001_schema.sql e conferir este relatório antes de rodar com --apply.',
};

const md = `# Relatório de conferência do catálogo — migração para Neon

Gerado em **${generatedAt}** (UTC) · modo: **${report.modo}** · catálogo **v${CATALOG_VERSION}**
Fonte: \`src/data/mockData.js\` — **nenhum dado foi gravado no Neon nesta execução${APPLY ? '… exceto com --apply ativo acima' : ''}.**

## 1. Resumo

| Métrica | Valor |
| --- | --- |
| Álbuns | **${albums.length}** |
| Faixas | **${tracks.length}** |
| Faixas com MP3 cadastrado | ${withAudio.length} |
| Faixas sem MP3 (modo simulado) | ${withoutAudio.length} |
| Chaves de áudio distintas | ${distinctAudioKeys.length} |
| Faixas com capa própria | ${tracksWithOwnCover} (todas herdam a capa do álbum) |
| Relacionamento por \`album_id\` | ${tracks.filter((t) => t.album_id != null).length}/${tracks.length} |
| IDs preservados | faixas ${Math.min(...tracks.map((t) => t.id))}–${Math.max(...tracks.map((t) => t.id))} · álbuns ${Math.min(...albums.map((a) => a.id))}–${Math.max(...albums.map((a) => a.id))} |

## 2. Validações

| Verificação | Situação | Detalhe |
| --- | --- | --- |
${checks.map((c) => `| ${c.label} | ${c.ok ? 'OK' : 'FALHOU'} | ${c.detail} |`).join('\n')}
${warnings.length ? `\n### Avisos\n${warnings.map((w) => `- ${w}`).join('\n')}` : ''}

## 3. Álbuns (ordem do catálogo)

| id | Título | slug | Ano | Capa (R2) | Faixas | Sem áudio |
| --- | --- | --- | --- | --- | --- | --- |
${report.albuns.map((a) => `| ${a.id} | ${a.title} | ${a.slug} | ${a.release_year ?? '—'} | \`${a.cover_key ?? '—'}\` | ${a.faixas} | ${a.faixas_sem_audio} |`).join('\n')}

## 4. Faixas sem endereço de áudio (${withoutAudio.length}) — modo simulado

| id | Título | Álbum | Duração |
| --- | --- | --- | --- |
${report.faixas_sem_audio.map((t) => `| ${t.id} | ${t.titulo} | ${t.album} | ${t.duracao_segundos}s |`).join('\n')}

## 5. Durações de 30 s a conferir (${dur30.length}) — possível placeholder

| id | Título | Álbum |
| --- | --- | --- |
${report.duracoes_30s_a_conferir.map((t) => `| ${t.id} | ${t.titulo} | ${t.album} |`).join('\n')}

## 6. Próximos passos

1. Revisar este relatório (contagens batem com a auditoria: 433 / 38 / 404 / 29).
2. Criar o projeto no Neon e aplicar \`server/db/migrations/001_schema.sql\` (\`node scripts/run-migrations.mjs\`).
3. Gravar o catálogo: \`node scripts/migrate-catalog-to-neon.mjs --apply\` (exige \`DATABASE_URL\`).
4. Conferir no Neon com \`server/db/migrations/004_verify.sql\`.
5. O catálogo local (\`mockData.js\`) permanece intacto — só deixa de ser a fonte
   depois que a conferência no Neon for aprovada.
`;

mkdirSync(MIGRATIONS_DIR, { recursive: true });
mkdirSync(DOCS_DIR, { recursive: true });
writeFileSync(join(MIGRATIONS_DIR, '002_seed_albums.sql'), albumsSql);
writeFileSync(join(MIGRATIONS_DIR, '003_seed_tracks.sql'), tracksSql);
writeFileSync(join(DOCS_DIR, 'relatorio-conferencia-catalogo.json'), JSON.stringify(report, null, 2));
writeFileSync(join(DOCS_DIR, 'relatorio-conferencia-catalogo.md'), md);

console.log(`Catálogo v${CATALOG_VERSION}: ${albums.length} álbuns, ${tracks.length} faixas.`);
console.log(`Com áudio: ${withAudio.length} · Sem áudio (simulado): ${withoutAudio.length} · Chaves distintas: ${distinctAudioKeys.length}`);
for (const c of checks) console.log(`  ${c.ok ? '✓' : '✗'} ${c.label} — ${c.detail}`);
if (warnings.length) for (const w of warnings) console.log(`  ⚠ ${w}`);
console.log(`\nRelatório: docs/relatorio-conferencia-catalogo.md (+ .json)`);
console.log(`Seeds:     server/db/migrations/002_seed_albums.sql, 003_seed_tracks.sql`);

// ---------------------------------------------------------------------------
// 6. --apply: gravação real no Neon (exige DATABASE_URL; nunca apaga dados)
// ---------------------------------------------------------------------------
if (APPLY) {
  const DATABASE_URL = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!DATABASE_URL) {
    console.error('\n--apply exige DATABASE_URL (string pooled do Neon). Nada foi gravado.');
    process.exit(1);
  }
  await confirmOrExit(
    `Gravar catálogo (${albums.length} álbuns, ${tracks.length} faixas${FORCE ? ', --force/upsert' : ''}) em ${maskedDbTarget(DATABASE_URL)}?`
  );
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({
    connectionString: DATABASE_URL,
    ssl: sslOption(DATABASE_URL),
  });
  try {
    const existing = await pool.query('SELECT COUNT(*)::int AS n FROM albums');
    if (existing.rows[0].n > 0 && !FORCE) {
      console.error(`\nO banco já tem ${existing.rows[0].n} álbuns. Use --force para atualizar (upsert por id). Nada foi gravado.`);
      process.exit(1);
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(albumsSql.replace(/^BEGIN;\n/, '').replace(/COMMIT;\n?$/, ''));
      await client.query(tracksSql.replace(/^BEGIN;\n/, '').replace(/COMMIT;\n?$/, ''));
      await client.query(
        `INSERT INTO schema_migrations (filename) VALUES ('002_seed_albums.sql'), ('003_seed_tracks.sql')
         ON CONFLICT (filename) DO UPDATE SET applied_at = NOW()`
      );
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
    const after = await pool.query(
      `SELECT (SELECT COUNT(*) FROM albums) AS albums, (SELECT COUNT(*) FROM tracks) AS tracks,
              (SELECT COUNT(*) FROM tracks WHERE audio_key IS NULL) AS sem_audio`
    );
    console.log('\nGravado no Neon:', after.rows[0]);
  } finally {
    await pool.end();
  }
} else {
  console.log('\nModo dry-run: nada foi gravado no Neon.');
}
