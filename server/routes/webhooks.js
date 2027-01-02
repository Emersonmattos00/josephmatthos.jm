// server/routes/webhooks.js
// ----------------------------------------------------------------------------
// Webhook do gateway de pagamento — a ÚNICA via que ativa assinaturas e
// aluguéis. Corpo bruto (raw) é obrigatório para a verificação HMAC.
// Header de assinatura: x-jm-signature (segredo em PAYMENT_WEBHOOK_SECRET).
//
// Payload esperado (JSON):
//   { "kind": "subscription", "userId": "...", "plan": "monthly", "paymentRef": "..." }
//   { "kind": "rental", "userId": "...", "tier": "3d", "trackId": 151, "paymentRef": "..." }
// ----------------------------------------------------------------------------

import { Router } from 'express';
import { verifyWebhookSignature, applyConfirmedPayment, fetchMercadoPagoPayment, verifyMercadoPagoSignature, checkoutPrice, logPaymentEvent } from '../services/payments.js';
import { query, tx } from '../db/neon.js';

const router = Router();

router.post('/payments', (req, res) => {
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(String(req.body ?? ''));

  if (!verifyWebhookSignature(rawBody, req.get('x-jm-signature'))) {
    // Assinatura inválida → 401 SEM detalhes (evita sonda de atacante)
    return res.status(401).json({ error: 'Assinatura inválida.' });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return res.status(400).json({ error: 'JSON inválido.' });
  }

  applyConfirmedPayment(query, tx, payload)
    .then((result) => {
      console.log(`[webhook] pagamento ${result?.duplicate ? 'duplicado (idempotente)' : 'aplicado'}: ${payload.kind}`);
      res.json({ ok: true, result });
    })
    .catch((err) => {
      // Sem vazar detalhe interno (mensagem do Postgres etc.) ao chamador.
      // Validação do payload = 400 (gateway não deve retentar); falha
      // interna = 500 (gateway DEVE retentar — antes tudo era 400 e um
      // pagamento pago podia se perder numa indisponibilidade momentânea).
      console.error('[webhook] erro ao aplicar pagamento:', err.message);
      const status = err?.statusCode === 400 ? 400 : 500;
      res.status(status).json({ error: 'Não foi possível aplicar o pagamento.' });
    });
});

// POST /api/webhooks/mercadopago — notificação do Mercado Pago.
// Nunca confia no corpo: busca o pagamento na API com o token do servidor,
// confere status aprovado, valor e external_reference, e só então ativa.
router.post('/mercadopago', async (req, res) => {
  try {
    let payload = {};
    try {
      payload = JSON.parse(Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body ?? ''));
    } catch { /* corpo vazio/inválido: usa query */ }
    const paymentId = payload?.data?.id || req.query['data.id'] || req.query.id;
    const type = payload?.type || req.query.type || req.query.topic;
    if (!paymentId || (type && type !== 'payment')) return res.json({ ok: true, ignored: true });
    if (!verifyMercadoPagoSignature(req, paymentId)) {
      return res.status(401).json({ error: 'Assinatura inválida.' });
    }
    const payment = await fetchMercadoPagoPayment(paymentId);
    if (!payment) return res.status(502).json({ error: 'Pagamento não conferido.' });
    const refundedAmt = Number(payment.transaction_amount_refunded || 0);
    const totalAmt = Number(payment.transaction_amount || 0);
    if (payment.status === 'approved' && refundedAmt > 0 && refundedAmt < totalAmt) {
      await logPaymentEvent(query, { paymentRef: `mp:${payment.id}`, type: 'partial_refund', amountCents: Math.round(refundedAmt*100), detail: { total: totalAmt } });
      return res.json({ ok: true, status: 'partial_refund', refunded: refundedAmt });
    }
    if (['refunded', 'charged_back'].includes(payment.status) || (totalAmt > 0 && refundedAmt >= totalAmt)) {
      const ref0 = `mp:${payment.id}`;
      await query(`UPDATE rentals SET status = 'expired' WHERE payment_ref = $1`, [ref0]);
      await query(`UPDATE subscriptions SET status = 'expired' WHERE payment_ref = $1`, [ref0]);
      await query(`UPDATE orders SET status = 'cancelled' WHERE payment_ref = $1`, [ref0]);
      return res.json({ ok: true, status: payment.status });
    }
    if (payment.status !== 'approved') return res.json({ ok: true, status: payment.status });
    if (payment.currency_id && payment.currency_id !== 'BRL') {
      console.error('[webhook-mp] moeda divergente:', payment.currency_id);
      return res.json({ ok: true, ignored: true });
    }

    let ref;
    try {
      ref = JSON.parse(payment.external_reference || '');
    } catch {
      return res.json({ ok: true, ignored: true });
    }
    const expected = checkoutPrice(ref);
    if (!expected || Math.abs(Number(payment.transaction_amount) - expected) > 0.01) {
      console.error('[webhook-mp] valor divergente:', payment.transaction_amount, 'esperado', expected);
      await logPaymentEvent(query, { paymentRef: `mp:${payment.id}`, type: 'amount_mismatch', amountCents: Math.round(Number(payment.transaction_amount||0)*100), detail: { expected } });
      return res.json({ ok: true, ignored: true, reason: 'amount_mismatch' });
    }
    const result = await applyConfirmedPayment(query, tx, {
      ...ref,
      paymentRef: `mp:${payment.id}`,
    });
    console.log(`[webhook-mp] pagamento ${result?.duplicate ? 'duplicado' : 'aplicado'}: ${ref.kind}`);
    res.json({ ok: true });
  } catch (err) {
    console.error('[webhook-mp] erro:', err.message);
    res.status(err?.statusCode === 400 ? 400 : 500).json({ error: 'Não foi possível aplicar o pagamento.' });
  }
});

export default router;
