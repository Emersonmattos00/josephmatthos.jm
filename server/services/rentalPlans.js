// server/services/rentalPlans.js
// ----------------------------------------------------------------------------
// Níveis de aluguel — seção 22 da auditoria. A duração é um mapa FIXO no
// SERVIDOR: expires_at = starts_at + horas. O relógio do navegador nunca é
// usado para autorizar (o cliente pode exibir o contador, mas quem decide é
// o servidor em toda requisição de streaming).
// ----------------------------------------------------------------------------

// Preços aprovados pelo dono em 2026-12-30 (música / álbum, em R$).
export const RENTAL_TIERS = [
  { id: '24h', label: '24 horas', hours: 24,  trackPrice: 2.9,  albumPrice: 9.9 },
  { id: '48h', label: '48 horas', hours: 48,  trackPrice: 4.9,  albumPrice: 16.9 },
  { id: '3d',  label: '3 dias',   hours: 72,  trackPrice: 6.9,  albumPrice: 22.9 },
  { id: '5d',  label: '5 dias',   hours: 120, trackPrice: 9.9,  albumPrice: 34.9 },
  { id: '10d', label: '10 dias',  hours: 240, trackPrice: 14.9, albumPrice: 49.9 },
  { id: '15d', label: '15 dias',  hours: 360, trackPrice: 19.9, albumPrice: 65.9 },
];

export function resolveTier(tierId) {
  return RENTAL_TIERS.find((t) => t.id === tierId) ?? null;
}

/** expires_at calculado no servidor a partir de starts_at. */
export function computeExpiry(tierId, from = new Date()) {
  if (!(from instanceof Date) || Number.isNaN(from.getTime())) {
    throw new Error('Data inicial inválida.');
  }
  const tier = resolveTier(tierId);
  if (!tier) throw new Error(`Nível de aluguel inválido: ${tierId}`);
  return new Date(from.getTime() + tier.hours * 3_600_000);
}

/** Aluguel ativo? (comparação contra o relógio do SERVIDOR) */
export function isRentalActive(rental) {
  return (
    rental?.status === 'active' &&
    new Date(rental.expires_at).getTime() > Date.now()
  );
}
