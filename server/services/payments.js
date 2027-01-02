// server/services/payments.js
// ----------------------------------------------------------------------------
// Pagamentos — PONTO DE INTEGRAÇÃO (Fase C).
//
//   * createCheckout(): hoje é um stub honesto — devolve "não configurado".
//     Ao escolher o gateway (ex.: Mercado Pago, Stripe, Pagar.me), implementar
//     aqui a criação da cobrança e devolver checkoutUrl.
//   * verifyWebhookSignature(): HMAC SHA-256 do corpo bruto contra o header
//     "x-jm-signature" (comparação em tempo constante). O webhook é a ÚNICA
//     fonte que ativa assinaturas/aluguéis — nunca confiar no front.
//   * subscriptionExpiry(): validade calculada NO SERVIDOR.
// ----------------------------------------------------------------------------

import { createHmac, timingSafeEqual } from 'node:crypto';
import { RENTAL_TIERS } from './rentalPlans.js';

// Planos aprovados pelo dono em 2026-12-30: gratuito (prévia 30s),
// Premium mensal e Premium anual com desconto.
export const PLANS = {
  monthly: { label: 'Premium mensal', months: 1,  price: 19.9 },
  annual:  { label: 'Premium anual',  months: 12, price: 179.9 },
};

export function subscriptionExpiry(plan, from = new Date()) {
  // hasOwn: PLANS['constructor']/'__proto__' são truthy via protótipo.
  if (!Object.hasOwn(PLANS, plan)) throw invalid(`Plano inválido: ${plan}`);
  if (!(from instanceof Date) || Number.isNaN(from.getTime())) throw invalid('Data inicial inválida.');
  const expires = new Date(from);
  const day = expires.getDate();
  expires.setDate(1);
  expires.setMonth(expires.getMonth() + PLANS[plan].months);
  // Clamp do dia: 31/jan + 1 mês = 28/fev (setMonth puro transbordaria p/ mar).
  const lastDay = new Date(expires.getFullYear(), expires.getMonth() + 1, 0).getDate();
  expires.setDate(Math.min(day, lastDay));
  return expires;
}

/** Erro de validação do payload (webhook responde 400, sem detalhe interno). */
function invalid(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

const SITE_URL = process.env.SITE_URL || 'https://josephmatthos.vercel.app';
// Aceita os nomes usuais da variável na Vercel; o oficial é MP_ACCESS_TOKEN.
export const mpToken = () => (process.env.MP_ACCESS_TOKEN || process.env.MERCADOPAGO_ACCESS_TOKEN || process.env.MERCADO_PAGO_ACCESS_TOKEN || process.env.MP_TOKEN || '').trim() || null;

/** Preço SEMPRE do servidor — o cliente nunca informa valor. */
export const STORE_PRODUCTS = {
  1: { name: 'Camiseta Oficial Joseph Matthos', price: 89.9 },
  2: { name: 'Vinil O Tempo é Tempo', price: 199.9 },
  3: { name: 'CD Mentalidade de Ouro Vol. 1', price: 49.9 },
  4: { name: 'Pôster Autografado', price: 39.9 },
  5: { name: 'Caneca Poética', price: 44.9 },
  6: { name: 'Moletom Sessões', price: 189.9 },
};

export function checkoutPrice({ kind, plan, tier, albumId, productId }) {
  if (kind === 'store') return STORE_PRODUCTS[productId]?.price ?? null;
  if (kind === 'subscription') return PLANS[plan]?.price ?? null;
  const t = RENTAL_TIERS.find((x) => x.id === tier);
  if (!t) return null;
  return albumId ? t.albumPrice : t.trackPrice;
}

export async function createCheckout({ kind, userId, plan, tier, trackId, albumId, productId }) {
  const token = mpToken();
  const price = checkoutPrice({ kind, plan, tier, albumId, productId });
  if (!price) throw invalid('Item de checkout inválido.');
  if (!token) {
    return {
      provider: 'pending-config',
      checkoutUrl: null,
      status: 'pending',
      price,
      message:
        'Mercado Pago ainda não configurado no servidor (MP_ACCESS_TOKEN). Nada foi cobrado.',
    };
  }
  const title =
    kind === 'subscription'
      ? `Joseph Matthos — ${PLANS[plan].label}`
      : kind === 'store'
        ? `Joseph Matthos — ${STORE_PRODUCTS[productId].name}`
        : `Joseph Matthos — Aluguel ${albumId ? 'de álbum' : 'de música'} (${tier})`;
  const externalReference = JSON.stringify({ kind, userId, plan, tier, trackId, albumId, productId });
  const res = await fetch('https://api.mercadopago.com/checkout/preferences', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      items: [{ title, quantity: 1, unit_price: price, currency_id: 'BRL' }],
      external_reference: externalReference,
      notification_url: `${SITE_URL}/api/webhooks/mercadopago`,
      back_urls: {
        success: `${SITE_URL}/?pagamento=aprovado`,
        pending: `${SITE_URL}/?pagamento=pendente`,
        failure: `${SITE_URL}/?pagamento=recusado`,
      },
      auto_return: 'approved',
      expires: true,
      expiration_date_to: new Date(Date.now() + 24 * 3600_000).toISOString(),
    }),
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.init_point) {
    console.error('[payments] Mercado Pago recusou a preferência:', res.status, data?.message || '');
    const err = new Error('Não foi possível iniciar o pagamento no Mercado Pago.');
    err.statusCode = 502;
    throw err;
  }
  return {
    provider: 'mercadopago',
    checkoutUrl: data.init_point,
    status: 'pending',
    price,
    preferenceId: data.id,
  };
}

/** Busca o pagamento no Mercado Pago (fonte da verdade do webhook). */
export async function fetchMercadoPagoPayment(paymentId) {
  const token = mpToken();
  if (!token) return null;
  const res = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  return res.json();
}

/**
 * Valida a assinatura x-signature do Mercado Pago
 * (manifest: id:<data.id>;request-id:<x-request-id>;ts:<ts>;).
 * Sem MP_WEBHOOK_SECRET configurado, aceita apenas após conferir o
 * pagamento direto na API (o chamador faz isso) — nunca confia no corpo.
 */
export function verifyMercadoPagoSignature(req, dataId) {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) return true;
  const header = String(req.get('x-signature') || '');
  const parts = Object.fromEntries(
    header.split(',').map((p) => p.trim().split('=').map((x) => x.trim()))
  );
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${String(dataId).toLowerCase()};request-id:${req.get('x-request-id') || ''};ts:${parts.ts};`;
  const expected = createHmac('sha256', secret).update(manifest).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(parts.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verifyWebhookSignature(rawBody, signatureHeader) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret || !signatureHeader || !rawBody) return false;
  // Formato estrito: HMAC-SHA256 em hex (64 chars). Qualquer outra coisa é
  // rejeitada antes da comparação em tempo constante.
  const provided = String(signatureHeader).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(provided) || rawBody.length === 0) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
}

/**
 * Aplica um pagamento confirmado (chamado pelo webhook).
 * kind: "subscription" | "rental" — validade SEMPRE calculada aqui.
 *
 * Segurança/idempotência:
 *  - paymentRef é OBRIGATÓRIO e funciona como chave de idempotência: replay
 *    do mesmo webhook (retry do gateway ou reenvio malicioso com assinatura
 *    capturada) devolve o registro existente, sem estender validade de novo.
 *  - Advisory locks por paymentRef e por usuário serializam webhooks
 *    concorrentes (sem eles, dois INSERTs disputariam o índice parcial
 *    subscriptions_one_active e um falharia com 500).
 *  - Renovação de assinatura soma a partir do fim da vigente (não rouba
 *    dias já pagos); vencida/inexistente começa agora.
 *  - Usuário/faixa são conferidos dentro da transação.
 */
export async function applyConfirmedPayment(query, tx, payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw invalid('Payload inválido.');
  }
  const { kind, userId, plan, tier, trackId, albumId, productId, paymentRef } = payload;
  if (typeof userId !== 'string' || !userId || userId.length > 128) {
    throw invalid('userId inválido.');
  }
  if (typeof paymentRef !== 'string' || !paymentRef.trim() || paymentRef.length > 128) {
    throw invalid('paymentRef obrigatório (idempotência do webhook).');
  }
  const ref = paymentRef.trim();
  const now = new Date();

  if (kind === 'subscription') {
    if (!Object.hasOwn(PLANS, plan)) throw invalid(`Plano inválido: ${plan}`);
    return tx(async (client) => {
      await lockPayment(client, ref, userId);
      const existing = await findByPaymentRef(client, 'subscriptions', ref);
      if (existing) return { ...existing, duplicate: true };
      await assertUser(client, userId);

      const { rows: current } = await client.query(
        `SELECT id, expires_at FROM subscriptions
          WHERE user_id = $1 AND status = 'active'
          ORDER BY expires_at DESC LIMIT 1 FOR UPDATE`,
        [userId]
      );
      const base =
        current[0] && new Date(current[0].expires_at) > now
          ? new Date(current[0].expires_at)
          : now;
      const expiresAt = subscriptionExpiry(plan, base);
      await client.query(
        `UPDATE subscriptions SET status = 'expired'
          WHERE user_id = $1 AND status = 'active'`,
        [userId]
      );
      const { rows } = await client.query(
        `INSERT INTO subscriptions (user_id, plan, status, starts_at, expires_at, payment_ref)
         VALUES ($1, $2, 'active', $3, $4, $5)
         RETURNING id, plan, starts_at, expires_at`,
        [userId, plan, now, expiresAt, ref]
      );
      return rows[0];
    });
  }

  if (kind === 'rental') {
    const hours = Object.hasOwn(RENTAL_HOURS, tier) ? RENTAL_HOURS[tier] : null;
    if (!hours) throw invalid(`Nível de aluguel inválido: ${tier}`);
    const isAlbum = Number.isSafeInteger(albumId) && albumId > 0;
    if (!isAlbum && (!Number.isSafeInteger(trackId) || trackId <= 0)) throw invalid('trackId inválido.');
    const expiresAt = new Date(now.getTime() + hours * 3_600_000);
    return tx(async (client) => {
      await lockPayment(client, ref, userId);
      const existing = await findByPaymentRef(client, 'rentals', ref);
      if (existing) return { ...existing, duplicate: true };
      await assertUser(client, userId);
      // Álbum: aluga todas as faixas publicadas dele, mesmo período/ref.
      const { rows: trackRows } = isAlbum
        ? await client.query(
            'SELECT id FROM tracks WHERE album_id = $1 AND published = TRUE ORDER BY track_order, id',
            [albumId]
          )
        : await client.query(
            'SELECT id FROM tracks WHERE id = $1 AND published = TRUE',
            [trackId]
          );
      if (!trackRows.length) throw invalid('Faixa/álbum inexistente ou não publicado.');
      let first = null;
      for (const t of trackRows) {
        const { rows } = await client.query(
          `INSERT INTO rentals (user_id, track_id, tier, starts_at, expires_at, status, payment_ref)
           VALUES ($1, $2, $3, $4, $5, 'active', $6)
           RETURNING id, tier, starts_at, expires_at`,
          [userId, t.id, tier, now, expiresAt, ref]
        );
        first ??= rows[0];
      }
      return { ...first, tracks: trackRows.length };
    });
  }

  if (kind === 'store') {
    const product = STORE_PRODUCTS[productId];
    if (!product) throw invalid('Produto inválido.');
    return tx(async (client) => {
      await lockPayment(client, ref, userId);
      const { rows: existing } = await client.query(
        'SELECT id, status, total_cents FROM orders WHERE payment_ref = $1', [ref]);
      if (existing[0]) return { ...existing[0], duplicate: true };
      await assertUser(client, userId);
      let rows;
      try {
        ({ rows } = await client.query(
          `INSERT INTO orders (user_id, status, total_cents, payment_ref, product_id_text, product_name)
           VALUES ($1, 'paid', $2, $3, $4, $5) RETURNING id, status, total_cents`,
          [userId, Math.round(product.price * 100), ref, String(productId), product.name]
        ));
      } catch (e) {
        if (e.code !== '42703') throw e; // migração 009 ainda não rodada
        ({ rows } = await client.query(
          `INSERT INTO orders (user_id, status, total_cents, payment_ref)
           VALUES ($1, 'paid', $2, $3) RETURNING id, status, total_cents`,
          [userId, Math.round(product.price * 100), ref]
        ));
      }
      return { ...rows[0], product: product.name };
    });
  }

  throw invalid(`Tipo de pagamento desconhecido: ${kind}`);
}

async function lockPayment(client, ref, userId) {
  // Locks transacionais (liberados no COMMIT/ROLLBACK), ordem fixa p/ não
  // deadlockar: primeiro o pagamento, depois o usuário.
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`jm-payment:${ref}`]);
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`jm-user:${userId}`]);
}

async function findByPaymentRef(client, table, ref) {
  // `table` é literal interno ('subscriptions'|'rentals'), nunca entrada.
  const cols =
    table === 'subscriptions'
      ? 'id, plan, starts_at, expires_at'
      : 'id, tier, starts_at, expires_at';
  const { rows } = await client.query(
    `SELECT ${cols} FROM ${table} WHERE payment_ref = $1 ORDER BY id LIMIT 1`,
    [ref]
  );
  if (rows[0]) return rows[0];
  // O mesmo paymentRef não pode valer para os dois tipos de compra.
  const other = table === 'subscriptions' ? 'rentals' : 'subscriptions';
  const { rows: clash } = await client.query(
    `SELECT id FROM ${other} WHERE payment_ref = $1 LIMIT 1`,
    [ref]
  );
  if (clash[0]) throw invalid('paymentRef já utilizado em outro tipo de pagamento.');
  return null;
}

async function assertUser(client, userId) {
  const { rows } = await client.query('SELECT 1 FROM profiles WHERE id = $1', [userId]);
  if (!rows[0]) throw invalid('Usuário inexistente.');
}

// Mapa local para o applyConfirmedPayment (fonte única: rentalPlans.js)
export const RENTAL_HOURS = Object.fromEntries(RENTAL_TIERS.map((t) => [t.id, t.hours]));

export async function logPaymentEvent(query, event) {
  try {
    await query(
      `INSERT INTO payment_events (provider, payment_ref, event_type, amount_cents, detail)
       VALUES ($1,$2,$3,$4,$5)`,
      [event.provider||'mercadopago', event.paymentRef||null, event.type, event.amountCents??null, JSON.stringify(event.detail||{})]
    );
  } catch { /* migração 009 pendente: log é best-effort */ }
}
