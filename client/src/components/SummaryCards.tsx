import { StrategyResult } from "../types";

function fmt(n: number): string {
  return n.toLocaleString("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 });
}

export default function SummaryCards({ strategy }: { strategy: StrategyResult }) {
  const t = strategy.totals;
  return (
    <div className="summary-cards">
      <div className="stat-card">
        <div className="label">Total Lifetime Tax</div>
        <div className="value">{fmt(t.totalLifetimeTax)}</div>
        <div className="sub">incl. OAS clawback of {fmt(t.totalOasClawback)}</div>
      </div>
      <div className="stat-card">
        <div className="label">Total After-Tax Income</div>
        <div className="value good">{fmt(t.totalAfterTaxIncome)}</div>
        <div className="sub">avg {fmt(t.avgAnnualNetIncome)}/yr</div>
      </div>
      <div className="stat-card">
        <div className="label">Estate Value at Life Expectancy</div>
        <div className="value">{fmt(t.estateValue)}</div>
        <div className="sub">remaining across all accounts</div>
      </div>
      <div className="stat-card">
        <div className="label">Income Consistency</div>
        <div className="value">{fmt(t.netIncomeStdev)}</div>
        <div className="sub">std. dev. of annual net income</div>
      </div>
      <div className="stat-card">
        <div className="label">Registered Funds Exhausted</div>
        <div className="value">{t.yearsUntilRegisteredDepleted ? `Year ${t.yearsUntilRegisteredDepleted}` : "Never"}</div>
        <div className="sub">RRIF + LIF combined</div>
      </div>
    </div>
  );
}
