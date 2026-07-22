import { useState } from "react";
import { SimulationInput, SimulationResponse } from "../types";
import SummaryCards from "../components/SummaryCards";
import ComparisonTable from "../components/ComparisonTable";
import StrategyCharts from "../components/StrategyCharts";
import YearDetailTable from "../components/YearDetailTable";

export default function ResultsPage({ response, input }: { response: SimulationResponse; input: SimulationInput }) {
  const { strategies, recommendedStrategyId } = response;
  const [selectedId, setSelectedId] = useState(recommendedStrategyId);
  const selected = strategies.find(s => s.id === selectedId) ?? strategies[0];
  const recommended = strategies.find(s => s.id === recommendedStrategyId);

  return (
    <>
      <h1 className="page-title">Strategy Comparison</h1>
      <p className="page-lede">
        {response.meta.yearsSimulated} years simulated, from age {input.personal.retirementAge} to{" "}
        {input.personal.retirementAge + response.meta.yearsSimulated - 1}, in {input.personal.province}.
        Click any row or chip below to inspect a strategy in detail.
      </p>

      {recommended && (
        <div className="recommended-banner">
          <span className="tag">Recommended</span>
          <div>
            <strong>{recommended.name}</strong>
            <div style={{ fontSize: 13.5, color: "var(--muted)", marginTop: 4 }}>
              {recommended.description} Ranked highest among the eight strategies on a blended measure of
              after-tax income, estate value, lifetime tax, and how consistently it meets the stated income target.
            </div>
          </div>
        </div>
      )}

      <div className="strategy-toggle">
        {strategies.map(s => (
          <button
            key={s.id}
            className={`chip ${s.id === selectedId ? "active" : ""}`}
            onClick={() => setSelectedId(s.id)}
          >
            {s.name}
            {s.id === recommendedStrategyId && <span className="badge">Best</span>}
          </button>
        ))}
      </div>

      <SummaryCards strategy={selected} />

      <div className="breakdown-header">
        <h3>All Strategies — Key Metrics</h3>
      </div>
      <ComparisonTable
        strategies={strategies}
        recommendedId={recommendedStrategyId}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />

      <div className="breakdown-header">
        <h3>{selected.name} — Charts</h3>
      </div>
      <StrategyCharts strategy={selected} />

      <div className="breakdown-header">
        <h3>{selected.name} — Year-by-Year Breakdown</h3>
      </div>
      <YearDetailTable strategy={selected} />

      <div className="foot-note">
        <strong>Assumptions &amp; limitations:</strong> This tool uses simplified, approximate 2025/26-vintage
        federal and provincial tax brackets, credits, RRIF minimum factors, and an actuarial-formula
        approximation of LIF maximum withdrawal limits. Tax brackets, RRIF/LIF rules, and account growth
        rates are held constant for the length of the simulation. The "Retirement Spending" / "Desired
        Annual Retirement Income" figure is treated as a gross annual target, not grossed-up for tax. The
        recommended strategy is chosen by a documented scoring heuristic, not a mathematically optimal
        tax solver — please review the full year-by-year detail before relying on any strategy for a
        real client. This is an internal proof-of-concept and not a production financial planning tool.
      </div>
    </>
  );
}
