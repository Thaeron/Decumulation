# RRIF & LIF Decumulation Planner (Prototype)

An internal proof-of-concept advisor tool for comparing Canadian RRIF/LIF
retirement decumulation strategies. Built with **React + TypeScript** (client)
and **Node.js + Express** (calculation engine API), styled with a
Scotiabank-inspired look and feel (no proprietary assets used).

> This is a planning **illustration** tool, not a production financial
> planning system. Tax brackets, RRIF minimum factors, and LIF maximum
> withdrawal limits are simplified approximations — see
> `server/src/config/*.ts` and the footnote on the Results page for details.

## Project structure

```
rif-lif-planner/
├── server/           Express API + simulation/tax engine (TypeScript)
│   └── src/
│       ├── config/       RRIF factors, LIF rules, tax brackets, assumptions
│       ├── engine/       tax engine, strategy definitions, year-by-year simulator
│       ├── routes/       POST /api/simulate
│       └── index.ts      Express entrypoint
└── client/           React + TypeScript + Vite frontend
    └── src/
        ├── pages/        InputPage, ResultsPage
        ├── components/   SummaryCards, ComparisonTable, StrategyCharts, YearDetailTable
        ├── types.ts       shared API types (mirrors server/src/types.ts)
        └── api.ts         fetch wrapper for the simulate endpoint
```

## Running locally

Requires Node.js 18+.

**1. Start the API server**
```bash
cd server
npm install
npm run dev        # http://localhost:4000
```

**2. Start the frontend (in a second terminal)**
```bash
cd client
npm install
npm run dev         # http://localhost:5173
```

The Vite dev server proxies `/api/*` requests to `http://localhost:4000`
(see `client/vite.config.ts`), so just open http://localhost:5173.

## Building for production

```bash
cd server && npm run build && npm start     # compiles to server/dist, runs on PORT (default 4000)
cd client && npm run build                  # outputs static site to client/dist
```
`client/dist` can be served by any static host; point it at your deployed
API by adjusting the proxy/base URL as needed.

## The eight strategies

1. **Minimum RRIF/LIF Withdrawals** — legal minimum only.
2. **Equal RRIF/LIF Withdrawals to Life Expectancy** — level annuity-style payment amortized over the remaining years.
3. **Spend Non-Registered First** — fills the income gap from non-registered funds first.
4. **Spend TFSA First** — fills the gap from the TFSA first.
5. **Preserve TFSA Until Last** — TFSA is the last resort.
6. **Fill Current Tax Bracket with RRIF** — tops up RRIF withdrawals to the top of the current federal bracket before other sources.
7. **Pension-First** — relies on guaranteed income first; only draws extra if it's not enough.
8. **Equal Total Retirement Income** — targets a level total net income every year.

Each strategy is simulated year-by-year to life expectancy. The API returns
all eight results plus a recommended strategy ID, chosen with a documented
scoring heuristic (see `server/src/engine/simulate.ts`) that rewards
after-tax income and estate value and penalizes lifetime tax, income
volatility, and shortfalls against the client's stated income target.

## Extending the rules

All financial constants are isolated in `server/src/config/`:
- `rrifFactors.ts` — CRA prescribed minimum withdrawal factors
- `lifRules.ts` — LIF minimum/maximum formulas by jurisdiction
- `taxBrackets.ts` — federal + provincial/territorial brackets, credits, OAS clawback, withholding tiers
- `assumptions.ts` — default investment return, inflation, and other editable assumptions

Update these files as CRA/provincial rules change; the engine and UI do not
need to change.
