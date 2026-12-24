// scripts/dev-confirm-payment.mjs
// Utilitário de DESENVOLVIMENTO: dispara o webhook de pagamento assinado
// (HMAC-SHA256, header x-jm-signature) como o gateway faria, para testar a
// ativação de assinatura/aluguel sem gateway real (stub da Fase C).
//
// ⚠️ Quem tem PAYMENT_WEBHOOK_SECRET pode conceder premium a qualquer conta.
// Por isso: alvo padrão é localhost, alvo remoto exige --allow-remote,
// produção (NODE_ENV=production) é recusada e toda execução pede confirmação.
//
// Uso:
//   npm run pay:confirm -- --email pessoa@exemplo.com --plan monthly
//   npm run pay:confirm -- --email pessoa@exemplo.com --tier 24h --track 151
//   opções: --url http://localhost:8787  --ref <paymentRef>  --yes
//
// paymentRef padrão é único por execução; repetir o MESMO --ref testa a
// idempotência do webhook (segunda chamada não estende a validade).

import { createHmac, randomUUID } from 'node:crypto';
import { loadEnv, confirmOrExit, maskedDbTarget, sslOption } from './_confirm.mjs';

await loadEnv();

if (process.env.NODE_ENV === 'production') {
  console.error('Recusado: dev-confirm-payment não roda com NODE_ENV=production. Em produção quem confirma é o gateway.');
  process.exit(1);
}

const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const email = opt('email')?.trim().toLowerCase();
const plan = opt('plan');
const tier = opt('tier');
const trackId = opt('track') ? Number(opt('track')) : undefined;
const baseUrl = (opt('url') || process.env.API_URL || 'http://localhost:8787').replace(/\/+$/, '');
const paymentRef = opt('ref') || `dev-${randomUUID()}`;

const PLANS = ['monthly', 'quarterly', 'semiannual', 'annual'];
const TIERS = ['24h', '48h', '3d', '5d', '10d', '15d'];

if (!email || (!plan && !tier) || (plan && tier)) {
  console.error('Uso: npm run pay:confirm -- --email <email> (--plan monthly | --tier 24h --track <id>) [--url ...] [--ref ...] [--yes]');
  process.exit(1);
}
if (plan && !PLANS.includes(plan)) { console.error(`Plano inválido: ${plan}`); process.exit(1); }
if (tier && (!TIERS.includes(tier) || !Number.isSafeInteger(trackId) || trackId <= 0)) {
  console.error('Aluguel exige --tier válido e --track <id positivo>.');
  process.exit(1);
}

let target;
try { target = new URL(baseUrl); } catch { console.error(`--url inválida: ${baseUrl}`); process.exit(1); }
const isLocal = ['localhost', '127.0.0.1', '::1'].includes(target.hostname);
if (!isLocal && !argv.includes('--allow-remote')) {
  console.error(`Recusado: alvo não-local (${target.origin}) exige --allow-remote explícito.`);
  process.exit(1);
}

const secret = process.env.PAYMENT_WEBHOOK_SECRET;
const conn = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!secret) { console.error('PAYMENT_WEBHOOK_SECRET ausente no .env — o webhook rejeitaria a assinatura.'); process.exit(1); }
if (!conn) { console.error('Faltam DIRECT_URL/DATABASE_URL no .env (para resolver o usuário por e-mail).'); process.exit(1); }

// Resolve o usuário por e-mail (profiles), como documentado no README.
const { default: pg } = await import('pg');
const pool = new pg.Pool({ connectionString: conn, ssl: sslOption(conn) });
let userId;
try {
  const { rows } = await pool.query('SELECT id FROM profiles WHERE lower(email) = $1', [email]);
  userId = rows[0]?.id;
} finally {
  await pool.end();
}
if (!userId) { console.error(`Nenhum perfil com e-mail ${email} em ${maskedDbTarget(conn)}.`); process.exit(1); }

const payload = plan
  ? { kind: 'subscription', userId, plan, paymentRef }
  : { kind: 'rental', userId, tier, trackId, paymentRef };

await confirmOrExit(
  `Confirmar pagamento de TESTE (${plan ? `assinatura ${plan}` : `aluguel ${tier} da faixa ${trackId}`}) ` +
  `para ${email} via ${target.origin}/api/webhooks/payments (ref ${paymentRef})?`
);

const body = JSON.stringify(payload);
const signature = createHmac('sha256', secret).update(body).digest('hex');
const res = await fetch(`${target.origin}/api/webhooks/payments`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-jm-signature': signature },
  body,
  signal: AbortSignal.timeout(15_000),
});
const text = await res.text();
console.log(`Webhook respondeu ${res.status}: ${text}`);
if (!res.ok) process.exit(1);
