import { SimulationInput, PROVINCE_OPTIONS } from "../types";

interface Props {
  input: SimulationInput;
  onChange: (i: SimulationInput) => void;
  onRun: () => void;
  loading: boolean;
  error: string | null;
}

function num(v: string): number {
  const n = parseFloat(v);
  return isNaN(n) ? 0 : n;
}

export default function InputPage({ input, onChange, onRun, loading, error }: Props) {
  const set = <K extends keyof SimulationInput>(key: K, value: SimulationInput[K]) =>
    onChange({ ...input, [key]: value });

  const setPersonal = (patch: Partial<SimulationInput["personal"]>) =>
    set("personal", { ...input.personal, ...patch });
  const setAccounts = (patch: Partial<SimulationInput["accounts"]>) =>
    set("accounts", { ...input.accounts, ...patch });
  const setGuaranteed = (patch: Partial<SimulationInput["guaranteedIncome"]>) =>
    set("guaranteedIncome", { ...input.guaranteedIncome, ...patch });
  const setAdditional = (patch: Partial<SimulationInput["additionalIncome"]>) =>
    set("additionalIncome", { ...input.additionalIncome, ...patch });
  const setAssumptions = (patch: Partial<NonNullable<SimulationInput["assumptions"]>>) =>
    set("assumptions", { ...input.assumptions, ...patch });

  const ageValid = input.personal.lifeExpectancy > input.personal.retirementAge;

  return (
    <>
      <h1 className="page-title">Client &amp; Account Inputs</h1>
      <p className="page-lede">
        Enter the client's personal details, account balances, guaranteed income and any additional
        income sources below, then run the comparison to see eight predefined decumulation strategies
        side by side.
      </p>

      {error && <div className="error-banner">{error}</div>}

      {/* ---------------- Personal Information ---------------- */}
      <div className="card">
        <h2><span className="num">1</span>Personal Information</h2>
        <p className="hint">Used to determine RRIF/LIF minimum &amp; maximum factors, tax credits, and the simulation horizon.</p>
        <div className="grid">
          <div className="field">
            <label>Province / Jurisdiction</label>
            <select
              value={input.personal.province}
              onChange={e => {
                const val = e.target.value;
                onChange({
                  ...input,
                  personal: { ...input.personal, province: val },
                  accounts: { ...input.accounts, lifJurisdiction: val }
                });
              }}
            >
              {PROVINCE_OPTIONS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Current Age</label>
            <input type="number" min={18} max={100} value={input.personal.currentAge}
              onChange={e => setPersonal({ currentAge: num(e.target.value) })} />
          </div>
          <div className="field">
            <label>Retirement / Withdrawal Start Age</label>
            <input type="number" min={18} max={100} value={input.personal.retirementAge}
              onChange={e => setPersonal({ retirementAge: num(e.target.value) })} />
          </div>
          <div className="field">
            <label>Life Expectancy (age)</label>
            <input type="number" min={input.personal.retirementAge + 1} max={110} value={input.personal.lifeExpectancy}
              onChange={e => setPersonal({ lifeExpectancy: num(e.target.value) })} />
          </div>
          <div className="field">
            <label>Retirement Spending <span className="opt">(annual, gross target)</span></label>
            <input type="number" min={0} value={input.personal.retirementSpending}
              onChange={e => setPersonal({ retirementSpending: num(e.target.value) })} />
          </div>
          <div className="field">
            <label>Desired Annual Retirement Income <span className="opt">(optional — overrides spending as the target)</span></label>
            <input type="number" min={0} value={input.personal.desiredAnnualIncome ?? ""}
              placeholder="Same as spending"
              onChange={e => setPersonal({ desiredAnnualIncome: e.target.value === "" ? undefined : num(e.target.value) })} />
          </div>
        </div>
        {!ageValid && <p className="hint" style={{ color: "#B10E16" }}>Life expectancy must be greater than the retirement age.</p>}
      </div>

      {/* ---------------- Investment Accounts ---------------- */}
      <div className="card">
        <h2><span className="num">2</span>Investment Accounts</h2>
        <p className="hint">RRIF and LIF balances are required. TFSA and non-registered balances are optional.</p>
        <div className="grid">
          <div className="field">
            <label>RRIF Balance ($)</label>
            <input type="number" min={0} value={input.accounts.rrifBalance}
              onChange={e => setAccounts({ rrifBalance: num(e.target.value) })} />
          </div>
          <div className="field">
            <label>LIF Balance ($)</label>
            <input type="number" min={0} value={input.accounts.lifBalance}
              onChange={e => setAccounts({ lifBalance: num(e.target.value) })} />
          </div>
          <div className="field">
            <label>TFSA Balance ($) <span className="opt">optional</span></label>
            <input type="number" min={0} value={input.accounts.tfsaBalance ?? 0}
              onChange={e => setAccounts({ tfsaBalance: num(e.target.value) })} />
          </div>
          <div className="field">
            <label>Non-Registered Balance ($) <span className="opt">optional</span></label>
            <input type="number" min={0} value={input.accounts.nonRegBalance ?? 0}
              onChange={e => setAccounts({ nonRegBalance: num(e.target.value) })} />
          </div>
          <div className="field">
            <label>Non-Reg. Unrealized Gain % <span className="opt">of balance, for capital-gains tax</span></label>
            <input type="number" min={0} max={100} value={(input.accounts.nonRegUnrealizedGainPct ?? 0.3) * 100}
              onChange={e => setAccounts({ nonRegUnrealizedGainPct: num(e.target.value) / 100 })} />
          </div>
          <div className="field">
            <label>LIF Reference Rate % <span className="opt">optional — used for the LIF maximum formula</span></label>
            <input type="number" min={0} max={20} step={0.01} value={input.accounts.lifReferenceRate ?? ""}
              placeholder="Jurisdiction default"
              onChange={e => setAccounts({ lifReferenceRate: e.target.value === "" ? undefined : num(e.target.value) })} />
          </div>
        </div>
      </div>

      {/* ---------------- Guaranteed Income ---------------- */}
      <div className="card">
        <h2><span className="num">3</span>Guaranteed Income</h2>
        <p className="hint">Pension, CPP, and OAS are treated as non-discretionary income received every year.</p>
        <div className="grid">
          <div className="field">
            <label>Annual Pension ($)</label>
            <input type="number" min={0} value={input.guaranteedIncome.annualPension}
              onChange={e => setGuaranteed({ annualPension: num(e.target.value) })} />
          </div>
          <div className="field">
            <label>Annual CPP ($)</label>
            <input type="number" min={0} value={input.guaranteedIncome.cpp}
              onChange={e => setGuaranteed({ cpp: num(e.target.value) })} />
          </div>
          <div className="field">
            <label>Annual OAS ($)</label>
            <input type="number" min={0} value={input.guaranteedIncome.oas}
              onChange={e => setGuaranteed({ oas: num(e.target.value) })} />
          </div>
          <div className="field">
            <label>Pension Eligible for Pension Income Credit?</label>
            <div className="switch-row">
              <div className="switch">
                <input type="checkbox" checked={input.guaranteedIncome.pensionEligibleForCredit ?? true}
                  onChange={e => setGuaranteed({ pensionEligibleForCredit: e.target.checked })} />
                <span className="track" /><span className="knob" />
              </div>
              <span style={{ fontSize: 13 }}>{(input.guaranteedIncome.pensionEligibleForCredit ?? true) ? "Yes" : "No"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- Additional Income ---------------- */}
      <div className="card">
        <h2><span className="num">4</span>Additional Income <span className="opt" style={{ textTransform: "none", letterSpacing: 0 }}>(optional)</span></h2>
        <p className="hint">Enter annual amounts for any other income sources.</p>
        <div className="grid">
          <div className="field">
            <label>Rental Income ($/yr)</label>
            <input type="number" min={0} value={input.additionalIncome.rental ?? 0}
              onChange={e => setAdditional({ rental: num(e.target.value) })} />
          </div>
          <div className="field">
            <label>Eligible Dividend Income ($/yr)</label>
            <input type="number" min={0} value={input.additionalIncome.dividends ?? 0}
              onChange={e => setAdditional({ dividends: num(e.target.value) })} />
          </div>
          <div className="field">
            <label>Other Income ($/yr)</label>
            <input type="number" min={0} value={input.additionalIncome.other ?? 0}
              onChange={e => setAdditional({ other: num(e.target.value) })} />
          </div>
        </div>
      </div>

      {/* ---------------- Assumptions ---------------- */}
      <div className="card">
        <h2><span className="num">5</span>Assumptions</h2>
        <p className="hint">Sensible defaults are provided; tax brackets and RRIF/LIF rules are held constant for the length of the simulation.</p>
        <div className="grid">
          <div className="field">
            <label>Annual Investment Return %</label>
            <input type="number" step={0.1} value={(input.assumptions?.annualInvestmentReturn ?? 0.024) * 100}
              onChange={e => setAssumptions({ annualInvestmentReturn: num(e.target.value) / 100 })} />
          </div>
          <div className="field">
            <label>Inflation Rate % <span className="opt">optional — indexes income &amp; spending</span></label>
            <input type="number" step={0.1} value={(input.assumptions?.inflationRate ?? 0) * 100}
              onChange={e => setAssumptions({ inflationRate: num(e.target.value) / 100 })} />
          </div>
        </div>
      </div>

      <div className="actions-bar">
        <button className="btn" disabled={loading || !ageValid} onClick={onRun}>
          {loading ? "Running…" : "Compare Decumulation Strategies"}
        </button>
      </div>
    </>
  );
}
