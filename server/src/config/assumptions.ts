/**
 * Editable default assumptions for the simulation. All can be overridden
 * per-request by the client.
 */
export const DEFAULT_ASSUMPTIONS = {
  /** Annual nominal investment return applied to all account balances. */
  annualInvestmentReturn: 0.024,
  /** Optional inflation rate; when > 0, guaranteed income & spending targets are indexed. */
  inflationRate: 0.0,
  /** Tax brackets/credits/thresholds are held constant for the life of the simulation. */
  taxBracketsConstant: true,
  /** Assumed starting % of a non-registered account balance that represents unrealized capital gain. */
  nonRegUnrealizedGainPct: 0.30,
  /** Default LIF reference rate (%) used for the maximum-withdrawal annuity-factor formula. */
  defaultLifReferenceRate: 3.49,
  /** Ceiling age for any simulation, regardless of life expectancy input. */
  maxSimulationAge: 105
};

export type Assumptions = typeof DEFAULT_ASSUMPTIONS;
