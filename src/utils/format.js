/**
 * Utilidades de formatação e helpers (pt-BR).
 * Centraliza conversões que antes ficavam espalhadas/duplicadas nos componentes.
 */

/** Formata valor numérico como moeda brasileira (ex.: 89.9 -> "R$ 89,90").
 *  Valores inválidos (NaN, texto, negativos) são tratados como zero. */
export function formatPrice(value) {
  const num = Number(value);
  const safe = Number.isFinite(num) && num > 0 ? num : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(safe);
}

/** Converte segundos em "m:ss". Valores inválidos/negativos viram "0:00". */
export function formatSeconds(total) {
  const safe = Number.isFinite(Number(total)) && Number(total) > 0 ? Number(total) : 0;
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Converte duração em texto ("m:ss" ou "h:mm:ss") ou número (segundos)
 * para segundos numéricos.
 * Ex.: "4:00" -> 240 | "1:02:03" -> 3723 | 240 -> 240
 */
export function parseDuration(duration) {
  if (typeof duration === 'number' && Number.isFinite(duration)) {
    return Math.max(0, duration);
  }
  if (typeof duration !== 'string') return 0;

  const parts = duration
    .trim()
    .split(':')
    .map((part) => Number(part));

  if (!parts.length || parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
  // Formato convencional m:ss / h:mm:ss: o último componente (segundos) vai
  // de 0 a 59. "4:90" não é uma duração válida — dado errado, retorna 0.
  // (Duração 0 no player não encadeia faixas instantaneamente; há guard.)
  if (parts.length >= 2 && parts[parts.length - 1] >= 60) return 0;

  const total = parts.reduce((acc, part) => acc * 60 + part, 0);
  return Math.max(0, total);
}

/** Formata data ISO em formato curto pt-BR (ex.: 18/12/2026 14:30). */
export function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Normaliza texto para busca: minúsculas e sem acentos,
 * para que "albuns" encontre "Álbuns".
 */
export function normalizeText(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Gera um id incremental a partir de uma lista de objetos com `id`.
 *  Ignora ids não numéricos para o spread do Math.max nunca virar NaN. */
export function uid(list) {
  const ids = (Array.isArray(list) ? list : [])
    .map((item) => Number(item?.id))
    .filter((n) => Number.isFinite(n));
  return ids.length ? Math.max(...ids) + 1 : 1;
}

/** Escapa caracteres especiais de XML — o texto entra em um atributo SVG. */
const escapeXml = (text) =>
  String(text).replace(/[<>&"']/g, (c) =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c])
  );

/**
 * Capa placeholder em SVG (data URI) para álbuns cadastrados sem URL de imagem.
 * Mostra as iniciais do título sobre gradiente da marca.
 */
export function albumPlaceholder(title = '') {
  const initials =
    title
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join('') || 'JM';
  const safeInitials = escapeXml(initials);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6d28d9"/><stop offset="1" stop-color="#0ea5e9"/></linearGradient></defs><rect width="150" height="150" fill="url(#g)"/><text x="50%" y="55%" font-family="Arial, sans-serif" font-size="44" font-weight="bold" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">${safeInitials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}