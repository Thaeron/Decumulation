/**
 * RRIF minimum withdrawal factors.
 * Source (simplified, for illustration): CRA Regulation 7308, post-2015
 * Federal Budget schedule. Ages 71-95+ use the prescribed table below.
 * Ages younger than 71 use the formula 1 / (90 - age).
 *
 * NOTE: kept in its own config file so it can be updated in one place
 * if CRA publishes revised factors.
 */
export const RRIF_MIN_FACTORS: Record<number, number> = {
  71: 5.28, 72: 5.40, 73: 5.53, 74: 5.67, 75: 5.82, 76: 5.98, 77: 6.17,
  78: 6.36, 79: 6.58, 80: 6.82, 81: 7.08, 82: 7.38, 83: 7.71, 84: 8.08,
  85: 8.51, 86: 8.99, 87: 9.55, 88: 10.21, 89: 10.99, 90: 11.92, 91: 13.06,
  92: 14.49, 93: 16.34, 94: 18.79, 95: 20.00
};

/** Returns the CRA prescribed minimum withdrawal factor (as a decimal, e.g. 0.0528) for a given age. */
export function rrifMinFactor(age: number): number {
  const a = Math.max(Math.floor(age), 0);
  if (a >= 95) return 0.20;
  if (a >= 71) return RRIF_MIN_FACTORS[a] / 100;
  if (a >= 90) return 1 / (90 - a); // unreachable guard, kept for clarity
  return 1 / (90 - a);
}
