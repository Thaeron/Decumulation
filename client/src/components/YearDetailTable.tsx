import { StrategyResult } from "../types";

function fmt(n: number): string {
  return n.toLocaleString("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 });
}

export default function YearDetailTable({ strategy }: { strategy: StrategyResult }) {
  return (
    <div className="table-wrap">
      <table className="cmp">
        <thead>
          <tr>
            <th>Age</th>
            <th>RRIF WD</th>
            <th>LIF WD</th>
            <th>TFSA WD</th>
            <th>Non-Reg WD</th>
            <th>Pension</th>
            <th>CPP</th>
            <th>OAS</th>
            <th>Other</th>
            <th>Total Tax</th>
            <th>Net Income</th>
            <th>Target</th>
          </tr>
        </thead>
        <tbody>
          {strategy.years.map(y => (
            <tr key={y.year}>
              <td style={{ textAlign: "left", fontWeight: 600 }}>{y.age}</td>
              <td>{fmt(y.rrifWithdrawal)}</td>
              <td>{fmt(y.lifWithdrawal)}</td>
              <td>{fmt(y.tfsaWithdrawal)}</td>
              <td>{fmt(y.nonRegWithdrawal)}</td>
              <td>{fmt(y.pension)}</td>
              <td>{fmt(y.cpp)}</td>
              <td>{fmt(y.oas)}</td>
              <td>{fmt(y.rental + y.dividends + y.other)}</td>
              <td>{fmt(y.totalTax)}</td>
              <td style={{ fontWeight: 600 }}>{fmt(y.netIncome)}</td>
              <td>{fmt(y.targetIncome)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
