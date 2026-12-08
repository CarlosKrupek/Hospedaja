import type { LoyaltyTier } from '../types';

// Programa de fidelidade: 1 ponto a cada R$ 10 gastos.
export const TIERS: LoyaltyTier[] = [
  { name: 'Bronze', min: 0, discount: 0 },
  { name: 'Prata', min: 500, discount: 0.05 },
  { name: 'Ouro', min: 1500, discount: 0.1 },
];

export function getTier(points = 0): LoyaltyTier {
  return [...TIERS].reverse().find((tier) => points >= tier.min) ?? TIERS[0];
}

export function getNextTier(points = 0): LoyaltyTier | null {
  return TIERS.find((tier) => tier.min > points) ?? null;
}

export function discountFor(points = 0): number {
  return getTier(points).discount;
}

export function pointsFor(total = 0): number {
  return Math.floor(total / 10);
}
