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

export interface SimulationInput {
  personal: PersonalInfo;
  accounts: AccountInputs;
  guaranteedIncome: GuaranteedIncome;
  additionalIncome: AdditionalIncome;
  assumptions?: AssumptionOverrides;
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

export const PROVINCE_OPTIONS: { value: string; label: string }[] = [
  { value: "ON", label: "Ontario" },
  { value: "BC", label: "British Columbia" },
  { value: "AB", label: "Alberta" },
  { value: "SK", label: "Saskatchewan" },
  { value: "MB", label: "Manitoba" },
  { value: "QC", label: "Quebec" },
  { value: "NB", label: "New Brunswick" },
  { value: "NS", label: "Nova Scotia" },
  { value: "PE", label: "Prince Edward Island" },
  { value: "NL", label: "Newfoundland and Labrador" },
  { value: "YT", label: "Yukon" },
  { value: "NT", label: "Northwest Territories" },
  { value: "NU", label: "Nunavut" }
];
