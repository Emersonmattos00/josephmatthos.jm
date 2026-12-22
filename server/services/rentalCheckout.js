// server/services/rentalCheckout.js
// ----------------------------------------------------------------------------
// Reexporta os planos/níveis e o checkout — mantendo a fonte única dos níveis
// em rentalPlans.js e a lógica de cobrança em payments.js.
// ----------------------------------------------------------------------------

export { RENTAL_TIERS, resolveTier } from './rentalPlans.js';
export { createCheckout } from './payments.js';
