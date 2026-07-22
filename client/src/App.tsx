import { useState } from "react";
import InputPage from "./pages/InputPage";
import ResultsPage from "./pages/ResultsPage";
import { SimulationInput, SimulationResponse } from "./types";
import { runSimulation } from "./api";

const DEFAULT_INPUT: SimulationInput = {
  personal: {
    province: "ON",
    currentAge: 62,
    retirementAge: 62,
    lifeExpectancy: 92,
    retirementSpending: 60000,
    desiredAnnualIncome: undefined
  },
  accounts: {
    rrifBalance: 218750,
    lifBalance: 0,
    lifJurisdiction: "ON",
    lifReferenceRate: undefined,
    tfsaBalance: 0,
    nonRegBalance: 0,
    nonRegUnrealizedGainPct: 0.3
  },
  guaranteedIncome: {
    annualPension: 0,
    pensionEligibleForCredit: true,
    cpp: 0,
    oas: 0
  },
  additionalIncome: {
    rental: 0,
    dividends: 0,
    other: 0
  },
  assumptions: {
    annualInvestmentReturn: 0.024,
    inflationRate: 0
  }
};

export default function App() {
  const [view, setView] = useState<"inputs" | "results">("inputs");
  const [input, setInput] = useState<SimulationInput>(DEFAULT_INPUT);
  const [response, setResponse] = useState<SimulationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRun() {
    setLoading(true);
    setError(null);
    try {
      const result = await runSimulation(input);
      setResponse(result);
      setView("results");
    } catch (e: any) {
      setError(e?.message ?? "Something went wrong running the simulation.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="brand">
        <div className="brand-inner">
          <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="19" fill="none" stroke="#fff" strokeWidth="2" />
            <path d="M9 24c4-8 10-12 22-10" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path d="M9 17c4 8 10 12 22 10" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </svg>
          <div className="brand-word">Scotiabank</div>
          <div className="brand-sub">RRIF &amp; LIF Decumulation Planner</div>
          <div className="brand-spacer" />
          <div className="brand-badge">Advisor Prototype</div>
        </div>
      </header>

      <nav className="tabs">
        <div className="tabs-inner">
          <button className={`tab-btn ${view === "inputs" ? "active" : ""}`} onClick={() => setView("inputs")}>
            1. Client &amp; Account Inputs
          </button>
          <button
            className={`tab-btn ${view === "results" ? "active" : ""}`}
            onClick={() => setView("results")}
            disabled={!response}
          >
            2. Strategy Comparison
          </button>
        </div>
      </nav>

      <main className="content">
        {view === "inputs" && (
          <InputPage
            input={input}
            onChange={setInput}
            onRun={handleRun}
            loading={loading}
            error={error}
          />
        )}
        {view === "results" && response && <ResultsPage response={response} input={input} />}
      </main>
    </div>
  );
}
