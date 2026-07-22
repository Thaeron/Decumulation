/**
 * Helpers for the two custom strategy types:
 *  - "maxIncomeForYears": solve the level annual payment that exactly
 *    depletes a pool of money over N years.
 *  - "maxYearsForIncome": solve how many years a level annual payment
 *    of $X will last, drawing down the same pool.
 *
 * Both use the standard level-annuity (amortization) formula:
 *    payment = pool * r / (1 - (1+r)^-n)      [r > 0]
 *    payment = pool / n                        [r == 0]
 */
export function levelPaymentForYears(pool: number, rate: number, years: number): number {
  const n = Math.max(years, 1);
  if (pool <= 0) return 0;
  if (rate <= 0) return pool / n;
  return (pool * rate) / (1 - Math.pow(1 + rate, -n));
}

/** Returns Infinity if the payment is fully sustained by interest (pool never depletes). */
export function yearsForPayment(pool: number, rate: number, payment: number): number {
  if (payment <= 0) return Infinity;
  if (pool <= 0) return 0;
  if (rate <= 0) return pool / payment;
  if (payment <= pool * rate) return Infinity; // interest alone covers the payment forever
  const n = -Math.log(1 - (pool * rate) / payment) / Math.log(1 + rate);
  return n;
}

export interface DrawAccount {
  key: "rrif" | "lif" | "tfsa" | "nonReg";
  balance: number; // weight used for proportional allocation
  cap: number; // maximum that can be drawn from this account this year
}

/**
 * Distributes `target` across the given accounts proportionally to their
 * balances, respecting each account's individual cap, using a small number
 * of water-filling passes so capped accounts' shortfall is picked up by
 * accounts with remaining room.
 */
export function proportionalDraw(target: number, accounts: DrawAccount[]): Record<string, number> {
  const drawn: Record<string, number> = {};
  const capRemaining: Record<string, number> = {};
  for (const a of accounts) { drawn[a.key] = 0; capRemaining[a.key] = Math.max(0, a.cap); }

  let remaining = Math.max(0, target);
  for (let iter = 0; iter < 6 && remaining > 0.01; iter++) {
    const active = accounts.filter(a => capRemaining[a.key] > 0.01);
    const activeBalanceTotal = active.reduce((s, a) => s + Math.max(a.balance, 0), 0);
    if (activeBalanceTotal <= 0 || active.length === 0) break;
    for (const a of active) {
      const share = (Math.max(a.balance, 0) / activeBalanceTotal) * remaining;
      const take = Math.min(share, capRemaining[a.key]);
      drawn[a.key] += take;
      capRemaining[a.key] -= take;
    }
    const drawnThisIter = accounts.reduce((s, a) => s + drawn[a.key], 0);
    remaining = target - drawnThisIter;
  }
  return drawn;
}

export interface BalancePoolConfig {
  rrifBalance: number;
  lifBalance: number;
  tfsaBalance: number;
  nonRegBalance: number;
  includeOthers: boolean;
  growth: number;
  referenceRate: number;
  startAge: number;
  maxAge: number;
}

/**
 * Fast, tax-free forward simulation of just the account balances for a given
 * level payment, respecting RRIF/LIF minimums and the LIF maximum cap. Used
 * to find the year the pool actually depletes under a candidate payment —
 * needed because the closed-form annuity formula assumes withdrawals are
 * unconstrained, which is not true once the LIF's legal maximum binds and an
 * uncapped RRIF has to absorb the shortfall (draining faster than the
 * formula assumes, while the LIF then can't keep pace once RRIF is gone).
 * Returns the 1-indexed year the relevant pool reaches ~0, or null if it
 * hasn't by maxAge.
 */
export function simulateDepletionYear(cfg: BalancePoolConfig, levelPayment: number): number | null {
  let rrif = cfg.rrifBalance;
  let lif = cfg.lifBalance;
  let tfsa = cfg.tfsaBalance;
  let nonReg = cfg.nonRegBalance;

  for (let age = cfg.startAge, yr = 0; age <= cfg.maxAge; age++, yr++) {
    const rrifMinAmt = rrif * rrifMinFactorLocal(age);
    const lifMinAmt = lif * rrifMinFactorLocal(age);
    const lifMaxAmt = lif * lifMaxFactorLocal(age, cfg.referenceRate);
    const mandatoryTotal = rrifMinAmt + lifMinAmt;
    const effectiveTarget = Math.max(levelPayment, mandatoryTotal);
    const extraNeeded = Math.max(0, effectiveTarget - mandatoryTotal);

    const accounts: DrawAccount[] = [
      { key: "rrif", balance: rrif, cap: Math.max(0, rrif - rrifMinAmt) },
      { key: "lif", balance: lif, cap: Math.max(0, lifMaxAmt - lifMinAmt) },
      ...(cfg.includeOthers ? [
        { key: "tfsa" as const, balance: tfsa, cap: Math.max(0, tfsa) },
        { key: "nonReg" as const, balance: nonReg, cap: Math.max(0, nonReg) }
      ] : [])
    ];
    const drawn = proportionalDraw(extraNeeded, accounts);

    const rrifWd = rrifMinAmt + (drawn["rrif"] ?? 0);
    const lifWd = lifMinAmt + (drawn["lif"] ?? 0);
    const tfsaWd = drawn["tfsa"] ?? 0;
    const nonRegWd = drawn["nonReg"] ?? 0;

    rrif = Math.max(0, rrif - rrifWd) * (1 + cfg.growth);
    lif = Math.max(0, lif - lifWd) * (1 + cfg.growth);
    if (cfg.includeOthers) {
      tfsa = Math.max(0, tfsa - tfsaWd) * (1 + cfg.growth);
      nonReg = Math.max(0, nonReg - nonRegWd) * (1 + cfg.growth);
    }

    const depleted = cfg.includeOthers
      ? rrif <= 0.01 && lif <= 0.01 && tfsa <= 0.01 && nonReg <= 0.01
      : rrif <= 0.01 && lif <= 0.01;
    if (depleted) return yr + 1;
  }
  return null;
}

/**
 * Solves (via bisection) for the level annual payment that depletes the pool
 * as close as possible to `targetYears`. The closed-form annuity formula is
 * used only to seed the initial search bracket — see the note on
 * simulateDepletionYear for why it can understate the true depletion time.
 */
export function solveLevelPaymentForTargetYears(cfg: BalancePoolConfig, targetYears: number): number {
  const pool = cfg.rrifBalance + cfg.lifBalance + (cfg.includeOthers ? cfg.tfsaBalance + cfg.nonRegBalance : 0);
  let lo = 0;
  let hi = levelPaymentForYears(pool, cfg.growth, targetYears) * 1.6 + 1000;
  for (let i = 0; i < 8; i++) {
    const yr = simulateDepletionYear(cfg, hi);
    if (yr !== null && yr <= targetYears) break;
    hi *= 1.6;
  }
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const yr = simulateDepletionYear(cfg, mid);
    if (yr === null || yr > targetYears) lo = mid;
    else hi = mid;
  }
  return hi;
}

// Local, dependency-free copies (avoids a circular import between engine modules).
function rrifMinFactorLocal(age: number): number {
  const RRIF_MIN_FACTORS: Record<number, number> = {
    71: 5.28, 72: 5.40, 73: 5.53, 74: 5.67, 75: 5.82, 76: 5.98, 77: 6.17,
    78: 6.36, 79: 6.58, 80: 6.82, 81: 7.08, 82: 7.38, 83: 7.71, 84: 8.08,
    85: 8.51, 86: 8.99, 87: 9.55, 88: 10.21, 89: 10.99, 90: 11.92, 91: 13.06,
    92: 14.49, 93: 16.34, 94: 18.79, 95: 20.00
  };
  const a = Math.max(Math.floor(age), 0);
  if (a >= 95) return 0.20;
  if (a >= 71) return RRIF_MIN_FACTORS[a] / 100;
  return 1 / (90 - a);
}
function lifMaxFactorLocal(age: number, referenceRatePct: number): number {
  const min = rrifMinFactorLocal(age);
  if (age >= 90) return 1.0;
  const i = referenceRatePct / 100;
  const n = Math.max(90 - age, 1);
  const annuityFactor = i <= 0 ? n : (1 - Math.pow(1 + i, -n)) / i;
  return Math.max(1 / annuityFactor, min);
}
