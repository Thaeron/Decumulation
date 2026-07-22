import { StrategyResult } from "../types";

function fmt(n: number): string {
  return n.toLocaleString("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 });
}

interface Props {
  strategies: StrategyResult[];
  recommendedId: string;
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function ComparisonTable({ strategies, recommendedId, selectedId, onSelect }: Props) {
  return (
    <div className="table-wrap">
      <table className="cmp">
        <thead>
          <tr>
            <th>Strategy</th>
            <th>Total Lifetime Tax</th>
            <th>Total After-Tax Income</th>
            <th>Avg Annual Net Income</th>
            <th>Estate Value</th>
            <th>Registered Depleted</th>
          </tr>
        </thead>
        <tbody>
          {strategies.map(s => (
            <tr
              key={s.id}
              className={`${s.id === recommendedId ? "recommended-row" : ""}`}
              style={{ cursor: "pointer", outline: s.id === selectedId ? "2px solid var(--scotia-red)" : "none" }}
              onClick={() => onSelect(s.id)}
            >
              <td>{s.name}{s.id === recommendedId ? " ★" : ""}</td>
              <td>{fmt(s.totals.totalLifetimeTax)}</td>
              <td>{fmt(s.totals.totalAfterTaxIncome)}</td>
              <td>{fmt(s.totals.avgAnnualNetIncome)}</td>
              <td>{fmt(s.totals.estateValue)}</td>
              <td>{s.totals.yearsUntilRegisteredDepleted ? `Year ${s.totals.yearsUntilRegisteredDepleted}` : "Never"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
