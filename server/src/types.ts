export interface PersonalInfo {
  province: string;
  currentAge: number;
  retirementAge: number;
  lifeExpectancy: number;
  retirementSpending: number;
  desiredAnnualIncome?: number;
}

export interface AccountInputs {
  rrifBalance: number;
  rrifGrowthRate?: number;
  lifBalance: number;
  lifJurisdiction: string;
  lifReferenceRate?: number;
  tfsaBalance?: number;
  nonRegBalance?: number;
  nonRegUnrealizedGainPct?: number;
}

export interface GuaranteedIncome {
  annualPension: number;
  pensionEligibleForCredit?: boolean;
  cpp: number;
  oas: number;
}

export interface AdditionalIncome {
  rental?: number;
  dividends?: number;
  other?: number;
}

export interface AssumptionOverrides {
  annualInvestmentReturn?: number;
  inflationRate?: number;
  nonRegUnrealizedGainPct?: number;
  defaultLifReferenceRate?: number;
}

export interface CustomStrategyInput {
  id: string;
  name: string;
  /** "maxIncomeForYears": solve for the level payment that depletes the pool over N years.
   *  "maxYearsForIncome": solve for how many years a level payment of X per year will last. */
  type: "maxIncomeForYears" | "maxYearsForIncome";
  years?: number;
  incomeAmount?: number;
  /** Include TFSA & non-registered balances in the level-payment pool (default: false — RRIF/LIF only). */
  includeTfsaNonReg?: boolean;
}

export interface SimulationInput {
  personal: PersonalInfo;
  accounts: AccountInputs;
  guaranteedIncome: GuaranteedIncome;
  additionalIncome: AdditionalIncome;
  assumptions?: AssumptionOverrides;
  strategyOptions?: {
    equalPaymentHorizonYears?: number;
  };
  customStrategies?: CustomStrategyInput[];
}

export interface YearRow {
  year: number;
  age: number;
  rrifOpen: number;
  rrifWithdrawal: number;
  lifOpen: number;
  lifWithdrawal: number;
  tfsaOpen: number;
  tfsaWithdrawal: number;
  nonRegOpen: number;
  nonRegWithdrawal: number;
  pension: number;
  cpp: number;
  oas: number;
  rental: number;
  dividends: number;
  other: number;
  grossIncome: number;
  taxableIncome: number;
  federalTax: number;
  provincialTax: number;
  oasClawback: number;
  totalTax: number;
  withholdingTax: number;
  netIncome: number;
  targetIncome: number;
  shortfallOrSurplus: number;
}

export interface StrategyResult {
  id: string;
  name: string;
  description: string;
  isCustom?: boolean;
  years: YearRow[];
  totals: {
    totalLifetimeTax: number;
    totalAfterTaxIncome: number;
    totalOasClawback: number;
    estateValue: number;
    avgAnnualNetIncome: number;
    netIncomeStdev: number;
    yearsUntilRegisteredDepleted: number | null;
    yearsUntilAllDepleted: number | null;
    score: number;
  };
}

export interface SimulationResponse {
  strategies: StrategyResult[];
  recommendedStrategyId: string;
  meta: {
    yearsSimulated: number;
    assumptions: Record<string, number | boolean>;
  };
}
