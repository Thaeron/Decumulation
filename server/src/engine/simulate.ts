import { rrifMinFactor } from "../config/rrifFactors";
import { lifMinFactor, lifMaxFactor, LIF_JURISDICTIONS } from "../config/lifRules";
import { withholdingRate } from "../config/taxBrackets";
import { DEFAULT_ASSUMPTIONS } from "../config/assumptions";
import { calculateTax } from "./taxEngine";
import { STRATEGIES, StrategyDefinition, AccountKey, currentFederalBracketCeiling } from "./strategies";
import { levelPaymentForYears, yearsForPayment, proportionalDraw } from "./customStrategy";
import { SimulationInput, StrategyResult, YearRow, CustomStrategyInput } from "../types";

interface AccountState {
  rrif: number;
  lif: number;
  tfsa: number;
  nonReg: number;
  nonRegACB: number;
}

function draw(available: number, needed: number): number {
  return Math.max(0, Math.min(available, needed));
}

function simulateOne(input: SimulationInput, strategy: StrategyDefinition): StrategyResult {
  const a = { ...DEFAULT_ASSUMPTIONS, ...(input.assumptions ?? {}) };
  const growth = input.accounts.rrifGrowthRate ?? a.annualInvestmentReturn;
  const lifGrowth = input.accounts.rrifGrowthRate ?? a.annualInvestmentReturn;
  const referenceRate =
    input.accounts.lifReferenceRate ??
    LIF_JURISDICTIONS[input.accounts.lifJurisdiction]?.defaultReferenceRate ??
    a.defaultLifReferenceRate;
  const nonRegGainPct = input.accounts.nonRegUnrealizedGainPct ?? a.nonRegUnrealizedGainPct;
  const inflation = a.inflationRate ?? 0;

  const state: AccountState = {
    rrif: input.accounts.rrifBalance,
    lif: input.accounts.lifBalance,
    tfsa: input.accounts.tfsaBalance ?? 0,
    nonReg: input.accounts.nonRegBalance ?? 0,
    nonRegACB: (input.accounts.nonRegBalance ?? 0) * (1 - nonRegGainPct)
  };

  const startAge = input.personal.retirementAge ?? input.personal.currentAge;
  const endAge = Math.min(input.personal.lifeExpectancy, a.maxSimulationAge);
  const baseTargetIncome = input.personal.desiredAnnualIncome ?? input.personal.retirementSpending;

  const years: YearRow[] = [];
  let regDepletedAtYear: number | null = null;
  let allDepletedAtYear: number | null = null;

  for (let age = startAge, yr = 0; age <= endAge; age++, yr++) {
    const infl = Math.pow(1 + inflation, yr);
    const pension = input.guaranteedIncome.annualPension * infl;
    const cpp = input.guaranteedIncome.cpp * infl;
    const oas = input.guaranteedIncome.oas * infl;
    const rental = (input.additionalIncome.rental ?? 0) * infl;
    const dividends = (input.additionalIncome.dividends ?? 0) * infl;
    const other = (input.additionalIncome.other ?? 0) * infl;
    const target = baseTargetIncome * infl;

    const rrifOpen = state.rrif;
    const lifOpen = state.lif;
    const tfsaOpen = state.tfsa;
    const nonRegOpen = state.nonReg;

    const rrifMinAmt = rrifOpen * rrifMinFactor(age);
    const lifMinAmt = lifOpen * lifMinFactor(age);
    const lifMaxAmt = lifOpen * lifMaxFactor(age, referenceRate);
    const lifExtraRoom = Math.max(0, lifMaxAmt - lifMinAmt);

    let rrifWithdrawal = rrifMinAmt;
    let lifWithdrawal = lifMinAmt;
    let tfsaWithdrawal = 0;
    let nonRegWithdrawal = 0;

    const guaranteedPlusMandatory = rrifMinAmt + lifMinAmt + pension + cpp + oas + rental + dividends + other;

    const applyOrder = (order: AccountKey[], gapNeeded: number) => {
      let remaining = gapNeeded;
      for (const key of order) {
        if (remaining <= 0.01) break;
        if (key === "rrifExtra") {
          const avail = Math.max(0, state.rrif - rrifWithdrawal);
          const take = draw(avail, remaining);
          rrifWithdrawal += take; remaining -= take;
        } else if (key === "lifExtra") {
          const avail = Math.max(0, lifExtraRoom - (lifWithdrawal - lifMinAmt));
          const take = draw(avail, remaining);
          lifWithdrawal += take; remaining -= take;
        } else if (key === "nonReg") {
          const avail = Math.max(0, state.nonReg - nonRegWithdrawal);
          const take = draw(avail, remaining);
          nonRegWithdrawal += take; remaining -= take;
        } else if (key === "tfsa") {
          const avail = Math.max(0, state.tfsa - tfsaWithdrawal);
          const take = draw(avail, remaining);
          tfsaWithdrawal += take; remaining -= take;
        }
      }
    };

    if (strategy.mode === "minimumOnly") {
      // no discretionary withdrawals
    } else if (strategy.mode === "levelAnnuity") {
      const n = Math.max(input.personal.lifeExpectancy - startAge, 1);
      const totalRegisteredStart = input.accounts.rrifBalance + input.accounts.lifBalance;
      const r = growth;
      const levelPayment = r > 0
        ? (totalRegisteredStart * r) / (1 - Math.pow(1 + r, -n))
        : totalRegisteredStart / n;
      const combinedOpen = rrifOpen + lifOpen;
      if (combinedOpen > 0) {
        const lifShare = combinedOpen > 0 ? (lifOpen / combinedOpen) * levelPayment : 0;
        let lifTarget = Math.min(Math.max(lifShare, lifMinAmt), lifMaxAmt);
        let rrifTarget = levelPayment - lifTarget;
        rrifTarget = Math.max(rrifTarget, rrifMinAmt);
        rrifWithdrawal = Math.min(rrifTarget, state.rrif);
        lifWithdrawal = Math.min(lifTarget, state.lif);
      }
    } else if (strategy.mode === "pensionFirst") {
      const guaranteed = pension + cpp + oas;
      const gap = Math.max(0, target - guaranteed - rrifMinAmt - lifMinAmt - rental - dividends - other);
      applyOrder(strategy.fillOrder, gap);
    } else if (strategy.mode === "fillBracketFirst") {
      const bracketCeiling = currentFederalBracketCeiling(guaranteedPlusMandatory);
      const roomInBracket = Math.max(0, bracketCeiling - guaranteedPlusMandatory);
      const gap = Math.max(0, target - guaranteedPlusMandatory);
      const bracketFill = Math.min(roomInBracket, gap, Math.max(0, state.rrif - rrifWithdrawal));
      rrifWithdrawal += bracketFill;
      const remainingGap = Math.max(0, gap - bracketFill);
      applyOrder(strategy.fillOrder.filter(k => k !== "rrifExtra"), remainingGap);
    } else if (strategy.mode === "fillGap") {
      const gap = Math.max(0, target - guaranteedPlusMandatory);
      applyOrder(strategy.fillOrder, gap);
    }

    // ---- Non-registered capital gain realization ----
    const gainRatio = state.nonReg > 0 ? Math.max(0, (state.nonReg - state.nonRegACB) / state.nonReg) : 0;
    const capitalGainRealized = nonRegWithdrawal * gainRatio;
    const acbUsed = nonRegWithdrawal - capitalGainRealized;

    // ---- Tax ----
    const tax = calculateTax({
      province: input.personal.province,
      age,
      registeredWithdrawals: rrifWithdrawal + lifWithdrawal,
      pension,
      pensionEligibleForCredit: input.guaranteedIncome.pensionEligibleForCredit ?? true,
      cpp,
      oas,
      rental,
      dividendsReceived: dividends,
      other,
      capitalGainRealized
    });

    const excessOverMin = Math.max(0, (rrifWithdrawal - rrifMinAmt) + (lifWithdrawal - lifMinAmt));
    const withholdingTax = excessOverMin * withholdingRate(excessOverMin, input.personal.province);

    const grossIncome =
      rrifWithdrawal + lifWithdrawal + tfsaWithdrawal + nonRegWithdrawal +
      pension + cpp + oas + rental + dividends + other;

    const netIncome = grossIncome - tax.totalTax;

    years.push({
      year: yr + 1,
      age,
      rrifOpen, rrifWithdrawal,
      lifOpen, lifWithdrawal,
      tfsaOpen, tfsaWithdrawal,
      nonRegOpen, nonRegWithdrawal,
      pension, cpp, oas, rental, dividends, other,
      grossIncome,
      taxableIncome: tax.taxableIncome,
      federalTax: tax.federalTax,
      provincialTax: tax.provincialTax,
      oasClawback: tax.oasClawback,
      totalTax: tax.totalTax,
      withholdingTax,
      netIncome,
      targetIncome: target,
      shortfallOrSurplus: netIncome - target
    });

    // ---- Update balances for next year ----
    state.rrif = Math.max(0, (rrifOpen - rrifWithdrawal)) * (1 + growth);
    state.lif = Math.max(0, (lifOpen - lifWithdrawal)) * (1 + lifGrowth);
    state.tfsa = Math.max(0, (tfsaOpen - tfsaWithdrawal)) * (1 + growth);
    state.nonRegACB = Math.max(0, state.nonRegACB - acbUsed);
    state.nonReg = Math.max(0, (nonRegOpen - nonRegWithdrawal)) * (1 + growth);

    if (regDepletedAtYear === null && state.rrif <= 0.01 && state.lif <= 0.01) {
      regDepletedAtYear = yr + 1;
    }
    if (allDepletedAtYear === null && state.rrif <= 0.01 && state.lif <= 0.01 && state.tfsa <= 0.01 && state.nonReg <= 0.01) {
      allDepletedAtYear = yr + 1;
    }
  }

  const totalLifetimeTax = years.reduce((s, y) => s + y.totalTax, 0);
  const totalAfterTaxIncome = years.reduce((s, y) => s + y.netIncome, 0);
  const totalOasClawback = years.reduce((s, y) => s + y.oasClawback, 0);
  const estateValue = state.rrif + state.lif + state.tfsa + state.nonReg;
  const avgAnnualNetIncome = years.length ? totalAfterTaxIncome / years.length : 0;
  const variance = years.length
    ? years.reduce((s, y) => s + Math.pow(y.netIncome - avgAnnualNetIncome, 2), 0) / years.length
    : 0;
  const netIncomeStdev = Math.sqrt(variance);
  const totalShortfall = years.reduce((s, y) => s + Math.max(0, -y.shortfallOrSurplus), 0);

  // Heuristic composite score (higher is better): strongly penalizes failing to
  // meet the client's stated income target, then rewards after-tax income and
  // estate value left behind, and penalizes lifetime tax and income volatility.
  // This is a ranking aid to surface a reasonable default, not a claim of
  // mathematical optimality — an advisor should review the full year-by-year
  // detail before recommending a strategy to a client.
  const score =
    totalAfterTaxIncome * 1.0 +
    estateValue * 0.5 -
    totalLifetimeTax * 0.25 -
    netIncomeStdev * 1.5 -
    totalShortfall * 2.0;

  return {
    id: strategy.id,
    name: strategy.name,
    description: strategy.description,
    years,
    totals: {
      totalLifetimeTax,
      totalAfterTaxIncome,
      totalOasClawback,
      estateValue,
      avgAnnualNetIncome,
      netIncomeStdev,
      yearsUntilRegisteredDepleted: regDepletedAtYear,
      yearsUntilAllDepleted: allDepletedAtYear,
      score
    }
  };
}

function simulateCustomStrategy(input: SimulationInput, custom: CustomStrategyInput): StrategyResult {
  const a = { ...DEFAULT_ASSUMPTIONS, ...(input.assumptions ?? {}) };
  const growth = input.accounts.rrifGrowthRate ?? a.annualInvestmentReturn;
  const referenceRate =
    input.accounts.lifReferenceRate ??
    LIF_JURISDICTIONS[input.accounts.lifJurisdiction]?.defaultReferenceRate ??
    a.defaultLifReferenceRate;
  const nonRegGainPct = input.accounts.nonRegUnrealizedGainPct ?? a.nonRegUnrealizedGainPct;
  const inflation = a.inflationRate ?? 0;
  const includeOthers = custom.includeTfsaNonReg ?? false;

  const state = {
    rrif: input.accounts.rrifBalance,
    lif: input.accounts.lifBalance,
    tfsa: input.accounts.tfsaBalance ?? 0,
    nonReg: input.accounts.nonRegBalance ?? 0,
    nonRegACB: (input.accounts.nonRegBalance ?? 0) * (1 - nonRegGainPct)
  };

  const startAge = input.personal.retirementAge ?? input.personal.currentAge;
  const endAge = Math.min(input.personal.lifeExpectancy, a.maxSimulationAge);
  const baseTargetIncome = input.personal.desiredAnnualIncome ?? input.personal.retirementSpending;

  const initialPool = state.rrif + state.lif + (includeOthers ? state.tfsa + state.nonReg : 0);

  let levelPayment: number;
  let impliedYears: number;
  if (custom.type === "maxIncomeForYears") {
    const n = Math.max(custom.years ?? (input.personal.lifeExpectancy - startAge), 1);
    levelPayment = levelPaymentForYears(initialPool, growth, n);
    impliedYears = n;
  } else {
    levelPayment = Math.max(custom.incomeAmount ?? 0, 0);
    impliedYears = yearsForPayment(initialPool, growth, levelPayment);
  }

  const years: YearRow[] = [];
  let regDepletedAtYear: number | null = null;
  let allDepletedAtYear: number | null = null;

  for (let age = startAge, yr = 0; age <= endAge; age++, yr++) {
    const infl = Math.pow(1 + inflation, yr);
    const pension = input.guaranteedIncome.annualPension * infl;
    const cpp = input.guaranteedIncome.cpp * infl;
    const oas = input.guaranteedIncome.oas * infl;
    const rental = (input.additionalIncome.rental ?? 0) * infl;
    const dividends = (input.additionalIncome.dividends ?? 0) * infl;
    const other = (input.additionalIncome.other ?? 0) * infl;
    const target = baseTargetIncome * infl;

    const rrifOpen = state.rrif;
    const lifOpen = state.lif;
    const tfsaOpen = state.tfsa;
    const nonRegOpen = state.nonReg;

    const rrifMinAmt = rrifOpen * rrifMinFactor(age);
    const lifMinAmt = lifOpen * lifMinFactor(age);
    const lifMaxAmt = lifOpen * lifMaxFactor(age, referenceRate);

    const mandatoryTotal = rrifMinAmt + lifMinAmt;
    const effectiveTarget = Math.max(levelPayment, mandatoryTotal);
    const extraNeeded = Math.max(0, effectiveTarget - mandatoryTotal);

    const drawAccounts = [
      { key: "rrif" as const, balance: rrifOpen, cap: Math.max(0, state.rrif - rrifMinAmt) },
      { key: "lif" as const, balance: lifOpen, cap: Math.max(0, lifMaxAmt - lifMinAmt) },
      ...(includeOthers ? [
        { key: "tfsa" as const, balance: tfsaOpen, cap: Math.max(0, state.tfsa) },
        { key: "nonReg" as const, balance: nonRegOpen, cap: Math.max(0, state.nonReg) }
      ] : [])
    ];
    const drawn = proportionalDraw(extraNeeded, drawAccounts);

    const rrifWithdrawal = rrifMinAmt + (drawn["rrif"] ?? 0);
    const lifWithdrawal = lifMinAmt + (drawn["lif"] ?? 0);
    const tfsaWithdrawal = drawn["tfsa"] ?? 0;
    const nonRegWithdrawal = drawn["nonReg"] ?? 0;

    const gainRatio = state.nonReg > 0 ? Math.max(0, (state.nonReg - state.nonRegACB) / state.nonReg) : 0;
    const capitalGainRealized = nonRegWithdrawal * gainRatio;
    const acbUsed = nonRegWithdrawal - capitalGainRealized;

    const tax = calculateTax({
      province: input.personal.province,
      age,
      registeredWithdrawals: rrifWithdrawal + lifWithdrawal,
      pension,
      pensionEligibleForCredit: input.guaranteedIncome.pensionEligibleForCredit ?? true,
      cpp, oas, rental,
      dividendsReceived: dividends,
      other,
      capitalGainRealized
    });

    const excessOverMin = Math.max(0, (rrifWithdrawal - rrifMinAmt) + (lifWithdrawal - lifMinAmt));
    const withholdingTax = excessOverMin * withholdingRate(excessOverMin, input.personal.province);

    const grossIncome =
      rrifWithdrawal + lifWithdrawal + tfsaWithdrawal + nonRegWithdrawal +
      pension + cpp + oas + rental + dividends + other;
    const netIncome = grossIncome - tax.totalTax;

    years.push({
      year: yr + 1, age, rrifOpen, rrifWithdrawal, lifOpen, lifWithdrawal, tfsaOpen, tfsaWithdrawal,
      nonRegOpen, nonRegWithdrawal, pension, cpp, oas, rental, dividends, other, grossIncome,
      taxableIncome: tax.taxableIncome, federalTax: tax.federalTax, provincialTax: tax.provincialTax,
      oasClawback: tax.oasClawback, totalTax: tax.totalTax, withholdingTax, netIncome,
      targetIncome: target, shortfallOrSurplus: netIncome - target
    });

    state.rrif = Math.max(0, rrifOpen - rrifWithdrawal) * (1 + growth);
    state.lif = Math.max(0, lifOpen - lifWithdrawal) * (1 + growth);
    state.tfsa = Math.max(0, tfsaOpen - tfsaWithdrawal) * (1 + growth);
    state.nonRegACB = Math.max(0, state.nonRegACB - acbUsed);
    state.nonReg = Math.max(0, nonRegOpen - nonRegWithdrawal) * (1 + growth);

    if (regDepletedAtYear === null && state.rrif <= 0.01 && state.lif <= 0.01) regDepletedAtYear = yr + 1;
    if (allDepletedAtYear === null && state.rrif <= 0.01 && state.lif <= 0.01 && state.tfsa <= 0.01 && state.nonReg <= 0.01) {
      allDepletedAtYear = yr + 1;
    }
  }

  const totalLifetimeTax = years.reduce((s, y) => s + y.totalTax, 0);
  const totalAfterTaxIncome = years.reduce((s, y) => s + y.netIncome, 0);
  const totalOasClawback = years.reduce((s, y) => s + y.oasClawback, 0);
  const estateValue = state.rrif + state.lif + state.tfsa + state.nonReg;
  const avgAnnualNetIncome = years.length ? totalAfterTaxIncome / years.length : 0;
  const variance = years.length
    ? years.reduce((s, y) => s + Math.pow(y.netIncome - avgAnnualNetIncome, 2), 0) / years.length
    : 0;
  const netIncomeStdev = Math.sqrt(variance);
  const totalShortfall = years.reduce((s, y) => s + Math.max(0, -y.shortfallOrSurplus), 0);
  const score =
    totalAfterTaxIncome * 1.0 + estateValue * 0.5 - totalLifetimeTax * 0.25 -
    netIncomeStdev * 1.5 - totalShortfall * 2.0;

  const pretty = (n: number) => n.toLocaleString("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 });
  const description = custom.type === "maxIncomeForYears"
    ? `Solves for the maximum level annual payment (${pretty(levelPayment)}/yr) that depletes the selected pool over ${custom.years ?? "the chosen"} years.`
    : `Targets a level annual payment of ${pretty(levelPayment)}; at the assumed growth rate this pool is projected to last ${isFinite(impliedYears) ? Math.round(impliedYears) + " years" : "indefinitely"}.`;

  return {
    id: custom.id,
    name: custom.name || (custom.type === "maxIncomeForYears" ? "Custom: Max Income for Years" : "Custom: Max Years for Income"),
    description,
    isCustom: true,
    years,
    totals: {
      totalLifetimeTax, totalAfterTaxIncome, totalOasClawback, estateValue, avgAnnualNetIncome,
      netIncomeStdev, yearsUntilRegisteredDepleted: regDepletedAtYear, yearsUntilAllDepleted: allDepletedAtYear, score
    }
  };
}

export function runAllStrategies(input: SimulationInput) {
  const predefined = STRATEGIES.map(s => simulateOne(input, s));
  const custom = (input.customStrategies ?? []).map(c => simulateCustomStrategy(input, c));
  const results = [...predefined, ...custom];
  const recommended = results.reduce((best, r) => (r.totals.score > best.totals.score ? r : best), results[0]);
  return { results, recommendedId: recommended.id };
}
