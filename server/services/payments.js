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

export const PLANS = {
  monthly:    { label: 'Mensal',     months: 1 },
  quarterly:  { label: 'Trimestral', months: 3 },
  semiannual: { label: 'Semestral',  months: 6 },
  annual:     { label: 'Anual',      months: 12 },
};

export function subscriptionExpiry(plan, from = new Date()) {
  const definition = PLANS[plan];
  if (!definition) throw new Error(`Plano inválido: ${plan}`);
  const expires = new Date(from);
  expires.setMonth(expires.getMonth() + definition.months);
  return expires;
}

export async function createCheckout({ kind, userId, plan, tier, trackId }) {
  // TODO (Fase C): criar cobrança real no gateway escolhido e devolver a URL.
  // Por enquanto registra a intenção e devolve um objeto claro de "pendente".
  console.log('[payments] checkout solicitado (stub):', { kind, userId, plan, tier, trackId });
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
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signatureHeader));
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Aplica um pagamento confirmado (chamado pelo webhook).
 * kind: "subscription" | "rental" — validade SEMPRE calculada aqui.
 */
export async function applyConfirmedPayment(query, tx, payload) {
  const { kind, userId, plan, tier, trackId, paymentRef } = payload;
  const now = new Date();

  if (kind === 'subscription') {
    const expiresAt = subscriptionExpiry(plan, now);
    return tx(async (client) => {
      await client.query(
        `UPDATE subscriptions
            SET status = 'expired'
          WHERE user_id = $1 AND status = 'active'`,
        [userId]
      );
      const { rows } = await client.query(
        `INSERT INTO subscriptions (user_id, plan, status, starts_at, expires_at, payment_ref)
         VALUES ($1, $2, 'active', $3, $4, $5)
         RETURNING id, plan, starts_at, expires_at`,
        [userId, plan, now, expiresAt, paymentRef ?? null]
      );
      return rows[0];
    });
  }

  if (kind === 'rental') {
    const hours = RENTAL_HOURS[tier];
    if (!hours) throw new Error(`Nível de aluguel inválido: ${tier}`);
    const expiresAt = new Date(now.getTime() + hours * 3_600_000);
    return tx(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO rentals (user_id, track_id, tier, starts_at, expires_at, status, payment_ref)
         VALUES ($1, $2, $3, $4, $5, 'active', $6)
         RETURNING id, tier, starts_at, expires_at`,
        [userId, trackId, tier, now, expiresAt, paymentRef ?? null]
      );
      return rows[0];
    });
  }

  throw new Error(`Tipo de pagamento desconhecido: ${kind}`);
}

// Mapa local para o applyConfirmedPayment (fonte única: rentalPlans.js)
import { RENTAL_TIERS } from './rentalPlans.js';
export const RENTAL_HOURS = Object.fromEntries(RENTAL_TIERS.map((t) => [t.id, t.hours]));
