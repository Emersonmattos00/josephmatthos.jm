// server/services/rentalPlans.js
// ----------------------------------------------------------------------------
// Níveis de aluguel — seção 22 da auditoria. A duração é um mapa FIXO no
// SERVIDOR: expires_at = starts_at + horas. O relógio do navegador nunca é
// usado para autorizar (o cliente pode exibir o contador, mas quem decide é
// o servidor em toda requisição de streaming).
// ----------------------------------------------------------------------------

export const RENTAL_TIERS = [
  { id: '24h', label: '24 horas', hours: 24 },
  { id: '48h', label: '48 horas', hours: 48 },
  { id: '3d',  label: '3 dias',   hours: 72 },
  { id: '5d',  label: '5 dias',   hours: 120 },
  { id: '10d', label: '10 dias',  hours: 240 },
  { id: '15d', label: '15 dias',  hours: 360 },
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
