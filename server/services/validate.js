// server/services/validate.js — validação compartilhada de entrada.
// IDs do catálogo são BIGINT positivos; qualquer outra coisa é 400, nunca
// NaN/float/negativo chegando ao PostgreSQL (que responderia 500).

export function positiveInt(value) {
  const n = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/** String aparada com teto; null se não for string ou passar do limite. */
export function boundedString(value, max) {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  return s.length <= max ? s : null;
}

/**
 * Chave de objeto R2 segura: sem barra inicial, sem segmento '.'/'..',
 * sem barra invertida nem caracteres de controle. Impede que uma chave
 * cadastrada (ex.: audio_key='../assets/x') escape do prefixo privado
 * quando a URL assinada é montada (streaming.js prefixa 'premium/').
 */
export function isSafeObjectKey(key) {
  if (typeof key !== 'string' || !key || key.length > 512) return false;
  if (key.startsWith('/') || key.includes('\\') || /[\u0000-\u001f\u007f]/.test(key)) return false;
  return key.split('/').every((seg) => seg && seg !== '.' && seg !== '..');
}
