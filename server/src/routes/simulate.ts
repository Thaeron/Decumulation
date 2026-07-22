import { Router, Request, Response } from "express";
import { runAllStrategies } from "../engine/simulate";
import { DEFAULT_ASSUMPTIONS } from "../config/assumptions";
import { SimulationInput, SimulationResponse } from "../types";

export const simulateRouter = Router();

function validate(body: any): string | null {
  if (!body || typeof body !== "object") return "Request body is required.";
  if (!body.personal) return "personal is required.";
  if (!body.accounts) return "accounts is required.";
  if (!body.guaranteedIncome) return "guaranteedIncome is required.";
  const { currentAge, retirementAge, lifeExpectancy } = body.personal;
  if (typeof currentAge !== "number" || typeof lifeExpectancy !== "number") {
    return "personal.currentAge and personal.lifeExpectancy must be numbers.";
  }
  if ((retirementAge ?? currentAge) >= lifeExpectancy) {
    return "lifeExpectancy must be greater than retirementAge.";
  }
  return null;
}

simulateRouter.post("/", (req: Request, res: Response) => {
  const error = validate(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const input: SimulationInput = {
    personal: {
      province: req.body.personal.province ?? "ON",
      currentAge: req.body.personal.currentAge,
      retirementAge: req.body.personal.retirementAge ?? req.body.personal.currentAge,
      lifeExpectancy: req.body.personal.lifeExpectancy,
      retirementSpending: req.body.personal.retirementSpending ?? 0,
      desiredAnnualIncome: req.body.personal.desiredAnnualIncome
    },
    accounts: {
      rrifBalance: req.body.accounts.rrifBalance ?? 0,
      rrifGrowthRate: req.body.accounts.rrifGrowthRate,
      lifBalance: req.body.accounts.lifBalance ?? 0,
      lifJurisdiction: req.body.accounts.lifJurisdiction ?? req.body.personal.province ?? "ON",
      lifReferenceRate: req.body.accounts.lifReferenceRate,
      tfsaBalance: req.body.accounts.tfsaBalance ?? 0,
      nonRegBalance: req.body.accounts.nonRegBalance ?? 0,
      nonRegUnrealizedGainPct: req.body.accounts.nonRegUnrealizedGainPct
    },
    guaranteedIncome: {
      annualPension: req.body.guaranteedIncome.annualPension ?? 0,
      pensionEligibleForCredit: req.body.guaranteedIncome.pensionEligibleForCredit ?? true,
      cpp: req.body.guaranteedIncome.cpp ?? 0,
      oas: req.body.guaranteedIncome.oas ?? 0
    },
    additionalIncome: {
      rental: req.body.additionalIncome?.rental ?? 0,
      dividends: req.body.additionalIncome?.dividends ?? 0,
      other: req.body.additionalIncome?.other ?? 0
    },
    assumptions: req.body.assumptions ?? {},
    customStrategies: Array.isArray(req.body.customStrategies)
      ? req.body.customStrategies
          .filter((c: any) => c && typeof c === "object" && (c.type === "maxIncomeForYears" || c.type === "maxYearsForIncome"))
          .map((c: any, i: number) => ({
            id: c.id || `custom_${i}`,
            name: c.name || "",
            type: c.type,
            years: typeof c.years === "number" ? c.years : undefined,
            incomeAmount: typeof c.incomeAmount === "number" ? c.incomeAmount : undefined,
            includeTfsaNonReg: !!c.includeTfsaNonReg
          }))
      : []
  };

  try {
    const { results, recommendedId } = runAllStrategies(input);
    const response: SimulationResponse = {
      strategies: results,
      recommendedStrategyId: recommendedId,
      meta: {
        yearsSimulated: results[0]?.years.length ?? 0,
        assumptions: { ...DEFAULT_ASSUMPTIONS, ...(input.assumptions ?? {}) }
      }
    };
    res.json(response);
  } catch (e: any) {
    res.status(500).json({ error: e?.message ?? "Simulation failed." });
  }
});
