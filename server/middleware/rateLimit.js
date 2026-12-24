// server/middleware/rateLimit.js
// ----------------------------------------------------------------------------
// Limitador de requisições simples em memória (primeira camada; o limite
// definitivo de produção pode ser o do gateway/proxy — Fase C).
// Janela de 1 minuto por IP; 90 requisições normais, 15 sensíveis (login).
// ----------------------------------------------------------------------------

const buckets = new Map(); // ip → { count, resetAt }

const LIMITS = { normal: 90, sensitive: 15, webhook: 120, plays: 120 };
const MAX_BUCKETS = 10_000; // teto de memória: IPs forjados não crescem o Map sem limite
const WINDOW_MS = 60_000;

export function rateLimit(kind = 'normal') {
  return (req, res, next) => {
    const max = LIMITS[kind] ?? LIMITS.normal;
    const key = `${kind}:${req.ip}`;
    const now = Date.now();
    const bucket = buckets.get(key);
    if (!bucket && buckets.size >= MAX_BUCKETS) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
      // Ainda cheio de janelas ativas: nega o IP novo em vez de crescer.
      if (buckets.size >= MAX_BUCKETS) {
        res.setHeader('Retry-After', 60);
        return res.status(429).json({ error: 'Muitas requisições. Tente novamente em instantes.' });
      }
    }

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
      return next();
    }
    bucket.count += 1;
    res.setHeader('RateLimit-Limit', max);
    res.setHeader('RateLimit-Remaining', Math.max(0, max - bucket.count));
    if (bucket.count > max) {
      res.setHeader('Retry-After', Math.ceil((bucket.resetAt - now) / 1000));
      return res.status(429).json({ error: 'Muitas requisições. Tente novamente em instantes.' });
    }
    next();
  };
}

// Limpeza periódica para não crescer sem limite
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
}, 5 * 60_000).unref();
