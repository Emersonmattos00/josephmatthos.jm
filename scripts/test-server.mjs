// scripts/test-server.mjs
// Teste de fumaça da API (somente leitura por padrão): sobe contra uma API
// JÁ no ar e confere saúde, catálogo público, matriz de acesso sem sessão e
// rejeição de webhook sem assinatura válida. Não cria usuário nem grava
// pagamento — os testes autenticados/de ativação são manuais (ver README),
// para este script poder rodar contra qualquer ambiente sem efeito colateral.
//
// Uso:
//   npm run test:server                      # http://localhost:8787
//   API_URL=https://... npm run test:server  # outro alvo
//
// Sai com código 1 se qualquer verificação falhar.

const BASE = (process.env.API_URL || 'http://localhost:8787').replace(/\/+$/, '');
let passed = 0;
let failed = 0;

async function check(label, path, { method = 'GET', body, headers, expect, validate } = {}) {
  let res;
  let payload = null;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers },
      body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    });
    payload = await res.json().catch(() => null);
  } catch (err) {
    failed += 1;
    console.log(`✗ ${label} — sem resposta (${err.name}). A API está no ar em ${BASE}?`);
    return null;
  }
  const statusOk = Array.isArray(expect) ? expect.includes(res.status) : res.status === expect;
  const contentOk = validate ? validate(payload, res) : true;
  if (statusOk && contentOk) {
    passed += 1;
    console.log(`✓ ${label} (${res.status})`);
  } else {
    failed += 1;
    console.log(`✗ ${label} — esperado ${expect}, veio ${res.status}: ${JSON.stringify(payload)?.slice(0, 200)}`);
  }
  return payload;
}

console.log(`Teste de fumaça contra ${BASE}\n`);

// Saúde e catálogo público
await check('GET /api/health', '/api/health', { expect: 200, validate: (p) => p?.status === 'ok' });
const albums = await check('GET /api/albums', '/api/albums', {
  expect: 200, validate: (p) => Array.isArray(p?.albums),
});
await check('GET /api/tracks', '/api/tracks?limite=5', {
  expect: 200, validate: (p) => Array.isArray(p?.tracks) && p.tracks.length <= 5,
});
await check('GET /api/tracks?busca=% (curinga escapado)', '/api/tracks?busca=%25', { expect: 200 });
await check('GET /api/tracks/:id inexistente → 404', '/api/tracks/999999999', { expect: 404 });
await check('GET /api/tracks/abc → 400', '/api/tracks/abc', { expect: 400 });
await check('GET /api/albums/:slug inexistente → 404', '/api/albums/nao-existe-xyz', { expect: 404 });
if (albums?.albums?.[0]?.slug) {
  await check('GET /api/albums/:slug', `/api/albums/${albums.albums[0].slug}`, { expect: 200 });
}
await check('GET /api/subscriptions/plans (4 planos)', '/api/subscriptions/plans', {
  expect: 200, validate: (p) => p?.plans?.length === 4,
});
await check('GET /api/rentals/tiers (6 níveis)', '/api/rentals/tiers', {
  expect: 200, validate: (p) => p?.tiers?.length === 6,
});
await check('GET /api/rota-inexistente → 404', '/api/rota-inexistente', { expect: 404 });

// Matriz de acesso sem sessão: tudo que é do usuário responde 401
await check('GET /api/me sem sessão → 401', '/api/me', { expect: 401 });
await check('GET /api/favorites sem sessão → 401', '/api/favorites', { expect: 401 });
await check('GET /api/playlists sem sessão → 401', '/api/playlists', { expect: 401 });
await check('GET /api/radio sem sessão → 401', '/api/radio', { expect: 401 });
await check('GET /api/subscriptions/me sem sessão → 401', '/api/subscriptions/me', { expect: 401 });
await check('GET /api/rentals/me sem sessão → 401', '/api/rentals/me', { expect: 401 });
await check('GET /api/admin/stats sem sessão → 401', '/api/admin/stats', { expect: 401 });
await check('POST /api/subscriptions/checkout sem sessão → 401', '/api/subscriptions/checkout', {
  method: 'POST', body: { plan: 'monthly' }, expect: 401,
});
await check('POST /api/rentals/checkout sem sessão → 401', '/api/rentals/checkout', {
  method: 'POST', body: { trackId: 1, tier: '24h' }, expect: 401,
});

// Streaming: id inválido 400; faixa inexistente 404 (nunca URL assinada)
await check('GET /api/stream/abc → 400', '/api/stream/abc', { expect: 400 });
await check('GET /api/stream/999999999 → 404', '/api/stream/999999999', { expect: 404 });

// Webhook: sem assinatura / assinatura forjada → 401, sem ativar nada
await check('POST /api/webhooks/payments sem assinatura → 401', '/api/webhooks/payments', {
  method: 'POST', body: { kind: 'subscription', userId: 'x', plan: 'monthly', paymentRef: 'teste' },
  expect: 401,
});
await check('POST /api/webhooks/payments assinatura forjada → 401', '/api/webhooks/payments', {
  method: 'POST',
  headers: { 'x-jm-signature': '0'.repeat(64) },
  body: { kind: 'subscription', userId: 'x', plan: 'monthly', paymentRef: 'teste' },
  expect: 401,
});

// JSON inválido → 400 (não 500)
await check('POST /api/tracks/1/plays JSON inválido → 400', '/api/tracks/1/plays', {
  method: 'POST', body: '{invalido', expect: 400,
});

console.log(`\n${passed} verificações OK · ${failed} falhas`);
if (failed) process.exit(1);
