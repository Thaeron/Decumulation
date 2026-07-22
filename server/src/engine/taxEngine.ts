import {
  FEDERAL_TAX, PROVINCES, progressiveTax, OAS_CLAWBACK_THRESHOLD, OAS_CLAWBACK_RATE,
  AGE_AMOUNT_MAX, AGE_AMOUNT_THRESHOLD, AGE_AMOUNT_MIN_AGE, PENSION_CREDIT_MAX,
  PENSION_CREDIT_MIN_AGE, ELIGIBLE_DIVIDEND_GROSSUP, ELIGIBLE_DIVIDEND_CREDIT_RATE,
  CAPITAL_GAINS_INCLUSION_RATE
} from "../config/taxBrackets";

export interface TaxCalcInput {
  province: string;
  age: number;
  /** Fully taxable registered withdrawals: RRIF + LIF withdrawals for the year. */
  registeredWithdrawals: number;
  pension: number;
  pensionEligibleForCredit: boolean;
  cpp: number;
  oas: number;
  rental: number;
  dividendsReceived: number; // actual cash eligible dividends received
  other: number;
  /** Taxable (50%-includible) portion of any non-registered capital gain realized this year. */
  capitalGainRealized: number;
}

export interface TaxCalcResult {
  taxableIncome: number;
  federalTax: number;
  provincialTax: number;
  oasClawback: number;
  totalTax: number;
  netCashIncome: number; // gross cash received (pre-tax, excluding TFSA/non-reg return of capital) - for reference
}

export function calculateTax(input: TaxCalcInput): TaxCalcResult {
  const prov = PROVINCES[input.province] ?? PROVINCES["ON"];

  const dividendGrossUp = input.dividendsReceived * ELIGIBLE_DIVIDEND_GROSSUP;
  const grossedUpDividends = input.dividendsReceived + dividendGrossUp;
  const capitalGainTaxable = input.capitalGainRealized * CAPITAL_GAINS_INCLUSION_RATE;

  const taxableIncome =
    input.registeredWithdrawals +
    input.pension +
    input.cpp +
    input.oas +
    input.rental +
    input.other +
    grossedUpDividends +
    capitalGainTaxable;

  // ---- Federal ----
  let fedTax = progressiveTax(taxableIncome, FEDERAL_TAX.brackets);
  fedTax -= FEDERAL_TAX.bpa * FEDERAL_TAX.brackets[0][1]; // BPA credit at lowest rate

  if (input.age >= AGE_AMOUNT_MIN_AGE) {
    const reduction = Math.max(0, (taxableIncome - AGE_AMOUNT_THRESHOLD) * 0.15);
    const ageAmount = Math.max(0, AGE_AMOUNT_MAX - reduction);
    fedTax -= ageAmount * FEDERAL_TAX.brackets[0][1];
  }

  const pensionEligibleIncome =
    (input.pensionEligibleForCredit ? input.pension : 0) +
    (input.age >= PENSION_CREDIT_MIN_AGE ? input.registeredWithdrawals : 0);
  const pensionCreditBase = Math.min(pensionEligibleIncome, PENSION_CREDIT_MAX);
  fedTax -= pensionCreditBase * FEDERAL_TAX.brackets[0][1];

  fedTax -= dividendGrossUp > 0 ? grossedUpDividends * ELIGIBLE_DIVIDEND_CREDIT_RATE * 0.6 : 0; // ~60% of combined credit attributed to federal
  fedTax = Math.max(0, fedTax);

  // ---- Provincial ----
  let provTax = progressiveTax(taxableIncome, prov.brackets);
  provTax -= prov.bpa * prov.brackets[0][1];
  if (input.age >= AGE_AMOUNT_MIN_AGE) {
    const reduction = Math.max(0, (taxableIncome - AGE_AMOUNT_THRESHOLD) * 0.15);
    const ageAmount = Math.max(0, AGE_AMOUNT_MAX - reduction);
    provTax -= ageAmount * prov.brackets[0][1];
  }
  provTax -= pensionCreditBase * prov.brackets[0][1];
  provTax -= dividendGrossUp > 0 ? grossedUpDividends * ELIGIBLE_DIVIDEND_CREDIT_RATE * 0.4 : 0; // ~40% attributed to provincial
  provTax = Math.max(0, provTax);

  // ---- OAS recovery tax (clawback) ----
  const oasClawback = input.oas > 0
    ? Math.min(input.oas, Math.max(0, (taxableIncome - OAS_CLAWBACK_THRESHOLD) * OAS_CLAWBACK_RATE))
    : 0;

  const totalTax = fedTax + provTax + oasClawback;

  return {
    taxableIncome,
    federalTax: fedTax,
    provincialTax: provTax,
    oasClawback,
    totalTax,
    netCashIncome:
      input.registeredWithdrawals + input.pension + input.cpp + input.oas +
      input.rental + input.other + input.dividendsReceived
  };
}
