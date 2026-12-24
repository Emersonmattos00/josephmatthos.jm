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
import { verifyWebhookSignature, applyConfirmedPayment } from '../services/payments.js';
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

export default router;
