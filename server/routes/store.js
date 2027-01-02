import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { createCheckout, STORE_PRODUCTS } from '../services/payments.js';

const router = Router();

router.post('/checkout', rateLimit('sensitive'), authenticate, async (req, res, next) => {
  try {
    const productId = Number(req.body?.productId);
    if (!STORE_PRODUCTS[productId]) return res.status(400).json({ error: 'Produto inválido.' });
    const checkout = await createCheckout({ kind: 'store', userId: req.user.id, productId });
    res.json(checkout);
  } catch (err) { next(err); }
});

export default router;
