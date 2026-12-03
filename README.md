# B S Namish Nidarshan — Engineering Portfolio

Project-first engineering portfolio showcasing **QuickSim** and **SQLPilot** (plus **autonomous_formula_ac** R&D status) with real captured UI screenshots, clickable architecture diagrams, verified sibling-artifact benchmarks, and 100% standalone in-browser live demos.

## Features

- **Zero Fake Numbers (`npm run sync`)**: Reads real benchmark JSON & Locust CSV artifacts from `../QuickSim/backend/artifacts/` and `../SQLPilot/backend/artifacts/` into `src/data/synced_metrics.json`.
- **In-Browser QuickSim Web Worker (`src/workers/mcWorker.ts`)**: Runs `1,000–25,000` stochastic Monte Carlo paths across the 16-zone Bengaluru, Chennai, and Mumbai topologies plus CRN-guided fleet rebalancing directly in the browser.
- **In-Browser SQLPilot WASM Sandbox (`src/lib/sqlSandbox.ts`)**: Loads a seeded slice of `enterprise_quickcommerce` into `sql.js` (SQLite WASM), paired with a TypeScript zero-trust SQL security inspector (`41/41` adversarial payloads blocked), `EXPLAIN QUERY PLAN`, and Recharts auto-charting.
- **Honest Mode Detection (`src/lib/liveApi.ts`)**: Automatically probes `NEXT_PUBLIC_QUICKSIM_API_URL` and `NEXT_PUBLIC_SQLPILOT_API_URL`, clearly badging **`Live FastAPI Mode`** vs **`Browser Sandbox Mode`**.
- **Automated Playwright Screenshot Capture (`npm run capture`)**: Captures `1440×900` dark-mode PNGs from running `QuickSim` (`localhost:3000`) and `SQLPilot` (`localhost:3001`) instances into `public/screenshots/`.

## Commands

```bash
npm install
npm run sync        # Sync metrics from ../QuickSim and ../SQLPilot artifacts
npm run capture     # Capture 1440x900 UI screenshots from running sibling apps
npm run test        # Vitest unit tests (MC engine + 41-case SQL security guard)
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint 9 flat config
npm run build       # Production Next.js 15 build
npm run dev         # Start local portfolio on http://localhost:3005
```
