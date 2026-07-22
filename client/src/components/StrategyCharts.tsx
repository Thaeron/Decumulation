import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid
} from "recharts";
import { StrategyResult } from "../types";

const COLORS = {
  rrif: "#EC111A",
  lif: "#B10E16",
  tfsa: "#0B5FFF",
  nonReg: "#0F7B4E",
  pension: "#63676D",
  cpp: "#8A8E93",
  oas: "#B7BABE",
  other: "#D1A400",
  fed: "#EC111A",
  prov: "#7A0A10",
  clawback: "#B15A00"
};

function currencyTick(v: number) {
  if (Math.abs(v) >= 1000) return `$${Math.round(v / 1000)}k`;
  return `$${v}`;
}

export default function StrategyCharts({ strategy }: { strategy: StrategyResult }) {
  const balanceData = strategy.years.map(y => ({
    age: y.age,
    RRIF: y.rrifOpen,
    LIF: y.lifOpen,
    TFSA: y.tfsaOpen,
    "Non-Registered": y.nonRegOpen
  }));

  const incomeData = strategy.years.map(y => ({
    age: y.age,
    RRIF: y.rrifWithdrawal,
    LIF: y.lifWithdrawal,
    TFSA: y.tfsaWithdrawal,
    "Non-Registered": y.nonRegWithdrawal,
    Pension: y.pension,
    CPP: y.cpp,
    OAS: y.oas,
    Other: y.rental + y.dividends + y.other
  }));

  const taxData = strategy.years.map(y => ({
    age: y.age,
    Federal: y.federalTax,
    Provincial: y.provincialTax,
    "OAS Clawback": y.oasClawback
  }));

  return (
    <div className="chart-grid">
      <div className="chart-card">
        <h3>Account Balances Over Time</h3>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={balanceData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E1E3E6" />
            <XAxis dataKey="age" fontSize={11} />
            <YAxis tickFormatter={currencyTick} fontSize={11} width={50} />
            <Tooltip formatter={(v: number) => v.toLocaleString("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 })} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="RRIF" stackId="1" stroke={COLORS.rrif} fill={COLORS.rrif} fillOpacity={0.75} />
            <Area type="monotone" dataKey="LIF" stackId="1" stroke={COLORS.lif} fill={COLORS.lif} fillOpacity={0.75} />
            <Area type="monotone" dataKey="TFSA" stackId="1" stroke={COLORS.tfsa} fill={COLORS.tfsa} fillOpacity={0.75} />
            <Area type="monotone" dataKey="Non-Registered" stackId="1" stroke={COLORS.nonReg} fill={COLORS.nonReg} fillOpacity={0.75} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-card">
        <h3>Income Sources Over Time</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={incomeData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E1E3E6" />
            <XAxis dataKey="age" fontSize={11} />
            <YAxis tickFormatter={currencyTick} fontSize={11} width={50} />
            <Tooltip formatter={(v: number) => v.toLocaleString("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 })} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="RRIF" stackId="a" fill={COLORS.rrif} />
            <Bar dataKey="LIF" stackId="a" fill={COLORS.lif} />
            <Bar dataKey="TFSA" stackId="a" fill={COLORS.tfsa} />
            <Bar dataKey="Non-Registered" stackId="a" fill={COLORS.nonReg} />
            <Bar dataKey="Pension" stackId="a" fill={COLORS.pension} />
            <Bar dataKey="CPP" stackId="a" fill={COLORS.cpp} />
            <Bar dataKey="OAS" stackId="a" fill={COLORS.oas} />
            <Bar dataKey="Other" stackId="a" fill={COLORS.other} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-card" style={{ gridColumn: "1 / -1" }}>
        <h3>Taxes Paid Over Time</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={taxData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E1E3E6" />
            <XAxis dataKey="age" fontSize={11} />
            <YAxis tickFormatter={currencyTick} fontSize={11} width={50} />
            <Tooltip formatter={(v: number) => v.toLocaleString("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 })} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Federal" stackId="t" fill={COLORS.fed} />
            <Bar dataKey="Provincial" stackId="t" fill={COLORS.prov} />
            <Bar dataKey="OAS Clawback" stackId="t" fill={COLORS.clawback} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
