/**
 * Simplified federal + provincial/territorial tax configuration.
 * Figures are approximate 2025/2026-vintage brackets for PLANNING
 * ILLUSTRATION ONLY — they are not a substitute for current CRA /
 * provincial published tables and do not model every credit
 * (e.g. surtaxes, provincial age/pension credit nuances, indexing).
 * Kept in one file so the numbers can be refreshed independently of
 * the simulation engine.
 */

export type Bracket = [threshold: number, rate: number];

export interface ProvinceTaxConfig {
  name: string;
  bpa: number;
  brackets: Bracket[];
}

export const FEDERAL_TAX = {
  bpa: 16129,
  brackets: [
    [0, 0.15],
    [55867, 0.205],
    [111733, 0.26],
    [173205, 0.29],
    [246752, 0.33]
  ] as Bracket[]
};

export const PROVINCES: Record<string, ProvinceTaxConfig> = {
  ON: { name: "Ontario", bpa: 12399, brackets: [[0,0.0505],[51446,0.0915],[102894,0.1116],[150000,0.1216],[220000,0.1316]] },
  BC: { name: "British Columbia", bpa: 12580, brackets: [[0,0.0506],[47937,0.0770],[95875,0.1050],[110076,0.1229],[133664,0.1470],[181232,0.1680],[252752,0.2050]] },
  AB: { name: "Alberta", bpa: 21885, brackets: [[0,0.10],[148269,0.12],[177922,0.13],[237230,0.14],[355845,0.15]] },
  SK: { name: "Saskatchewan", bpa: 18491, brackets: [[0,0.105],[52057,0.125],[148734,0.145]] },
  MB: { name: "Manitoba", bpa: 15780, brackets: [[0,0.108],[47000,0.1275],[100000,0.174]] },
  QC: { name: "Quebec", bpa: 18056, brackets: [[0,0.14],[51780,0.19],[103545,0.24],[126000,0.2575]] },
  NB: { name: "New Brunswick", bpa: 13044, brackets: [[0,0.094],[49958,0.14],[99916,0.16],[185064,0.195]] },
  NS: { name: "Nova Scotia", bpa: 8481, brackets: [[0,0.0879],[29590,0.1495],[59180,0.1667],[93000,0.175],[150000,0.21]] },
  PE: { name: "Prince Edward Island", bpa: 13500, brackets: [[0,0.0965],[32656,0.1363],[64313,0.1665],[105000,0.18],[140000,0.1875]] },
  NL: { name: "Newfoundland and Labrador", bpa: 10818, brackets: [[0,0.087],[43198,0.145],[86395,0.158],[154244,0.178],[215943,0.198],[275870,0.208],[551739,0.213],[1103478,0.218]] },
  YT: { name: "Yukon", bpa: 15705, brackets: [[0,0.064],[55867,0.09],[111733,0.109],[173205,0.128],[500000,0.15]] },
  NT: { name: "Northwest Territories", bpa: 17373, brackets: [[0,0.059],[51964,0.086],[103930,0.122],[168967,0.1405]] },
  NU: { name: "Nunavut", bpa: 18767, brackets: [[0,0.04],[54707,0.07],[109413,0.09],[177881,0.115]] }
};

export const OAS_CLAWBACK_THRESHOLD = 95323; // 2026 approx.
export const OAS_CLAWBACK_RATE = 0.15;
export const AGE_AMOUNT_MAX = 8790;
export const AGE_AMOUNT_THRESHOLD = 45522;
export const AGE_AMOUNT_MIN_AGE = 65;
export const PENSION_CREDIT_MAX = 2000;
export const PENSION_CREDIT_MIN_AGE = 65;
export const ELIGIBLE_DIVIDEND_GROSSUP = 0.38;
/** Rough combined (federal+provincial) dividend tax credit as a % of the grossed-up amount. */
export const ELIGIBLE_DIVIDEND_CREDIT_RATE = 0.25;
/** Capital gains inclusion rate applied to realized gains on non-registered withdrawals. */
export const CAPITAL_GAINS_INCLUSION_RATE = 0.5;

/** Withholding tax withheld at source on RRIF/LIF amounts ABOVE the legal minimum. */
export function withholdingRate(excessAmount: number, province: string): number {
  const qc = province === "QC";
  if (excessAmount <= 5000) return qc ? 0.19 : 0.10;
  if (excessAmount <= 15000) return qc ? 0.24 : 0.20;
  return qc ? 0.29 : 0.30;
}

export function progressiveTax(income: number, brackets: Bracket[]): number {
  if (income <= 0) return 0;
  let tax = 0;
  for (let i = 0; i < brackets.length; i++) {
    const [lower, rate] = brackets[i];
    const upper = i + 1 < brackets.length ? brackets[i + 1][0] : Infinity;
    if (income > lower) {
      tax += (Math.min(income, upper) - lower) * rate;
    } else break;
  }
  return tax;
}
