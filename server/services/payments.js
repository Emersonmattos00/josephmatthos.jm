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

export async function createCheckout({ kind, userId, plan, tier, trackId }) {
  // TODO (Fase C): criar cobrança real no gateway escolhido e devolver a URL.
  // Por enquanto registra a intenção e devolve um objeto claro de "pendente".
  console.log('[payments] checkout solicitado (stub, gateway não configurado):', { kind, plan, tier });
  return {
    provider: 'pending-config',
    checkoutUrl: null,
    status: 'pending',
    message:
      'Gateway de pagamento ainda não configurado. Assinaturas e aluguéis ficam "pending" até o webhook confirmar o pagamento.',
  };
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
  const { kind, userId, plan, tier, trackId, albumId, paymentRef } = payload;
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
