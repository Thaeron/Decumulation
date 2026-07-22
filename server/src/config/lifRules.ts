import { rrifMinFactor } from "./rrifFactors";

/**
 * LIF withdrawal rules (simplified/illustrative).
 *
 * Minimum: identical to the RRIF minimum factor for the annuitant's age.
 *
 * Maximum: approximated using the actuarial annuity-factor method that
 * OSFI / provincial regulators use in practice:
 *
 *    maxFactor = 1 / [ (1 - (1+i)^-n) / i ]     where n = years to age 90
 *
 * "i" is the jurisdiction's LIF reference rate for the year (an editable
 * assumption — the OSFI federal rate was ~3.49% for 2026; some provinces,
 * e.g. Quebec, have historically published rates nearer 6%). Actual
 * published provincial tables vary slightly from this formula; this
 * approximation is documented here so it can be swapped for an exact
 * lookup table later without touching the simulation engine.
 */
export interface LifJurisdictionConfig {
  name: string;
  /** Whether this jurisdiction follows the harmonized federal/OSFI-style formula */
  usesHarmonizedFormula: boolean;
  /** Default LIF reference rate (%) used in the annuity-factor formula */
  defaultReferenceRate: number;
}

export const LIF_JURISDICTIONS: Record<string, LifJurisdictionConfig> = {
  FEDERAL: { name: "Federal (PBSA)", usesHarmonizedFormula: true, defaultReferenceRate: 3.49 },
  ON: { name: "Ontario", usesHarmonizedFormula: true, defaultReferenceRate: 3.49 },
  BC: { name: "British Columbia", usesHarmonizedFormula: true, defaultReferenceRate: 3.49 },
  NS: { name: "Nova Scotia", usesHarmonizedFormula: true, defaultReferenceRate: 3.49 },
  NL: { name: "Newfoundland and Labrador", usesHarmonizedFormula: true, defaultReferenceRate: 3.49 },
  AB: { name: "Alberta", usesHarmonizedFormula: false, defaultReferenceRate: 6.00 },
  QC: { name: "Quebec", usesHarmonizedFormula: false, defaultReferenceRate: 6.00 },
  MB: { name: "Manitoba", usesHarmonizedFormula: false, defaultReferenceRate: 6.00 },
  SK: { name: "Saskatchewan", usesHarmonizedFormula: false, defaultReferenceRate: 6.00 },
  NB: { name: "New Brunswick", usesHarmonizedFormula: true, defaultReferenceRate: 3.49 },
  PE: { name: "Prince Edward Island", usesHarmonizedFormula: true, defaultReferenceRate: 3.49 },
  NT: { name: "Northwest Territories", usesHarmonizedFormula: true, defaultReferenceRate: 3.49 },
  NU: { name: "Nunavut", usesHarmonizedFormula: true, defaultReferenceRate: 3.49 },
  YT: { name: "Yukon", usesHarmonizedFormula: true, defaultReferenceRate: 3.49 }
};

export function lifMinFactor(age: number): number {
  return rrifMinFactor(age);
}

export function lifMaxFactor(age: number, referenceRatePct: number): number {
  const min = rrifMinFactor(age);
  if (age >= 90) return 1.0;
  const i = referenceRatePct / 100;
  const n = Math.max(90 - age, 1);
  const annuityFactor = i <= 0 ? n : (1 - Math.pow(1 + i, -n)) / i;
  const maxPct = 1 / annuityFactor;
  return Math.max(maxPct, min);
}
