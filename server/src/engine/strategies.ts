import { FEDERAL_TAX } from "../config/taxBrackets";

export type AccountKey = "rrifExtra" | "lifExtra" | "nonReg" | "tfsa";

export interface StrategyDefinition {
  id: string;
  name: string;
  description: string;
  /** Priority order in which discretionary (above-minimum) withdrawals are drawn to close an income gap. */
  fillOrder: AccountKey[];
  /** Special-cased behaviour flag used by the simulation loop. */
  mode: "minimumOnly" | "levelAnnuity" | "fillGap" | "pensionFirst" | "fillBracketFirst";
}

export const STRATEGIES: StrategyDefinition[] = [
  {
    id: "minimum_rrif",
    name: "Minimum RRIF/LIF Withdrawals",
    description: "Withdraws only the legally required RRIF and LIF minimum each year. No other accounts are touched.",
    fillOrder: [],
    mode: "minimumOnly"
  },
  {
    id: "equal_rrif_life_expectancy",
    name: "Equal RRIF/LIF Withdrawals to Life Expectancy",
    description: "Amortizes the combined RRIF + LIF balance into a level annual payment over the years remaining to life expectancy, never falling below the legal minimum or above the LIF maximum.",
    fillOrder: [],
    mode: "levelAnnuity"
  },
  {
    id: "spend_nonreg_first",
    name: "Spend Non-Registered First",
    description: "After mandatory minimums, draws first from the non-registered account to meet the income target, then RRIF, LIF, and TFSA.",
    fillOrder: ["nonReg", "rrifExtra", "lifExtra", "tfsa"],
    mode: "fillGap"
  },
  {
    id: "spend_tfsa_first",
    name: "Spend TFSA First",
    description: "After mandatory minimums, draws first from the TFSA to meet the income target, then non-registered, RRIF, and LIF.",
    fillOrder: ["tfsa", "nonReg", "rrifExtra", "lifExtra"],
    mode: "fillGap"
  },
  {
    id: "preserve_tfsa_last",
    name: "Preserve TFSA Until Last",
    description: "After mandatory minimums, draws from non-registered and then registered accounts, leaving the TFSA untouched until all other accounts are exhausted.",
    fillOrder: ["nonReg", "rrifExtra", "lifExtra", "tfsa"],
    mode: "fillGap"
  },
  {
    id: "fill_bracket_rrif",
    name: "Fill Current Tax Bracket with RRIF",
    description: "Each year, withdraws extra from the RRIF up to the top of the current federal tax bracket before touching other accounts, then draws non-registered and TFSA for any remaining gap.",
    fillOrder: ["rrifExtra", "nonReg", "lifExtra", "tfsa"],
    mode: "fillBracketFirst"
  },
  {
    id: "pension_first",
    name: "Pension-First",
    description: "Relies on pension, CPP and OAS to cover spending; only draws the RRIF/LIF minimum if guaranteed income already meets the target. Any shortfall is filled with extra RRIF, then non-registered, then TFSA, then LIF.",
    fillOrder: ["rrifExtra", "nonReg", "tfsa", "lifExtra"],
    mode: "pensionFirst"
  },
  {
    id: "equal_total_income",
    name: "Equal Total Retirement Income",
    description: "Targets a level total net income every year, drawing extra RRIF first (unlimited headroom), then non-registered, then LIF (capped), then TFSA.",
    fillOrder: ["rrifExtra", "nonReg", "lifExtra", "tfsa"],
    mode: "fillGap"
  }
];

/** Returns the top of the federal bracket the given taxable income currently falls in. */
export function currentFederalBracketCeiling(taxableIncome: number): number {
  const brackets = FEDERAL_TAX.brackets;
  for (let i = 0; i < brackets.length; i++) {
    const upper = i + 1 < brackets.length ? brackets[i + 1][0] : Infinity;
    if (taxableIncome < upper) return upper;
  }
  return Infinity;
}
