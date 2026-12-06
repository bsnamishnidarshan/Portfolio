import syncedMetrics from "./synced_metrics.json";

export interface ArchNode {
  id: string;
  label: string;
  sublabel: string;
  layer: "client" | "api" | "queue" | "compute" | "ml" | "opt" | "storage" | "security";
  x: number;
  y: number;
  width: number;
  height: number;
  stack: string[];
  role: string;
  measuredMetrics: string[];
  notes: string;
}

export interface ArchEdge {
  from: string;
  to: string;
  label: string;
  dashed?: boolean;
}

export interface ScreenshotSpec {
  id: string;
  title: string;
  route: string;
  file: string;
  caption: string;
  highlights: string[];
}

export const AUTHOR_PROFILE = {
  name: "B S Namish Nidarshan",
  degree: "B.Tech CSE, VIT Chennai (2024–2028)",
  focus: "AI/ML, Data Science, GenAI & SWE Internships",
  location: "Chennai (Open to Bengaluru, Hyderabad, Pune, Mumbai, Remote)",
  email: "bsnamishnidarshan@gmail.com",
  github: "https://github.com/bsnamishnidarshan",
  linkedin: "https://linkedin.com/in/namishbs",
  resumePath: "/resume/Namish_Resume_Master.pdf",
} as const;

const qsBench10k = syncedMetrics.quicksim.benchmarks[0];
const qsTraining = syncedMetrics.quicksim.training;
const qsInteractiveAgg = syncedMetrics.quicksim.locustInteractive.aggregated;
const qsMilpBest = syncedMetrics.quicksim.milpEvaluations.reduce((best, cur) =>
  cur.sla_reduction_pct > best.sla_reduction_pct ? cur : best
);

const spEval = syncedMetrics.sqlpilot.eval;
const spDirtySuite = spEval.suites.find((s) => s.suite === "enterprise_dirty") ?? spEval.suites[1];
const spLocustSecurity = syncedMetrics.sqlpilot.locust.endpoints.find((e) =>
  e.name.includes("/security/inspect")
);

export const QUICKSIM_META = {
  slug: "quicksim",
  name: "QuickSim",
  tagline:
    "High-Throughput Dark-Store Monte Carlo SLA Simulator, Calibrated ML Surrogate & MILP Rider Rebalancer",
  problem:
    "10–15 minute quick-commerce delivery networks collapse non-linearly during monsoon rain and evening demand bursts. QuickSim simulates 10k–500k stochastic order-hour rollouts across 16-zone urban topologies, distills them into a calibrated LightGBM + PyTorch Quantile surrogate with SHAP explainability, and solves an exact HiGHS MILP to reallocate riders before SLA breaches cascade.",
  repoUrl: "https://github.com/bsnamishnidarshan/QuickSim",
  demoRoute: "/projects/quicksim",
  metrics: [
    {
      label: "Numba Speedup (10k)",
      value: `${qsBench10k.speedup_x.toFixed(1)}x`,
      detail: `${qsBench10k.numba_ms} ms vs ${qsBench10k.naive_ms.toLocaleString()} ms Naive Python`,
    },
    {
      label: "Interactive API Load",
      value: `${qsInteractiveAgg.rps.toFixed(2)} RPS @ ${qsInteractiveAgg.p50Ms}ms p50`,
      detail: `${qsInteractiveAgg.requestCount} reqs, ${qsInteractiveAgg.failureCount} failures`,
    },
    {
      label: "Isotonic Calibration",
      value: `ECE ${qsTraining.ece_before.toFixed(4)} -> ${qsTraining.ece_after.toFixed(4)}`,
      detail: `${qsTraining.num_samples.toLocaleString()} scenario-grouped rollouts`,
    },
    {
      label: "Peak MILP Recovery",
      value: `-${qsMilpBest.sla_reduction_pct.toFixed(2)}% SLA Breaches`,
      detail: `${qsMilpBest.city} (${qsMilpBest.scenario}), ${qsMilpBest.orders_saved_per_hr} orders/hr saved`,
    },
  ],
  stack: [
    "Python 3.12",
    "Numba @njit(parallel=True)",
    "FastAPI",
    "Redis Streams",
    "LightGBM + Isotonic",
    "PyTorch Quantile NN",
    "SHAP",
    "SciPy HiGHS MILP",
    "PostgreSQL",
    "Next.js 15 + Leaflet",
  ],
  screenshots: [
    {
      id: "command-center",
      title: "Command Center Geo Map",
      route: "/",
      file: "/screenshots/quicksim-command-center.png",
      caption:
        "Dark-mode OpenStreetMap Leaflet view of 16 GPS-pinned dark stores with real-time SLA breach coloring, shock profiles, and ETA fan quantiles.",
      highlights: [
        "16-zone Bengaluru / Chennai / Mumbai topologies",
        "WebSocket chunked progress streaming",
        "P10 / P50 / P90 / VaR95 ETA fan chart",
      ],
    },
    {
      id: "milp-optimizer",
      title: "MILP Optimizer",
      route: "/optimizer",
      file: "/screenshots/quicksim-optimizer.png",
      caption:
        "HiGHS Mixed-Integer Linear Program reallocating riders from over-provisioned outer arterials into bottleneck CBD hubs under transfer-time and capacity constraints.",
      highlights: [
        "Fleet conservation & max_moves budget",
        "Haversine road relocation cost tie-breaker",
        "Before vs After MC-verified SLA reduction",
      ],
    },
    {
      id: "benchmarks",
      title: "Benchmarks & Calibration",
      route: "/benchmarks",
      file: "/screenshots/quicksim-benchmarks.png",
      caption:
        "10k/100k/500k Numba speedup curves paired with 10-bin reliability diagrams comparing uncalibrated LightGBM vs shrunk isotonic calibration.",
      highlights: [
        `500k paths (${(syncedMetrics.quicksim.benchmarks[2].orders_simulated / 1e6).toFixed(1)}M orders) in ${(syncedMetrics.quicksim.benchmarks[2].numba_ms / 1000).toFixed(2)}s`,
        `ECE ${qsTraining.ece_before.toFixed(4)} -> ${qsTraining.ece_after.toFixed(4)}`,
        `Pinball Loss ${qsTraining.pinball_loss.toFixed(4)}`,
      ],
    },
  ] satisfies ScreenshotSpec[],
  archNodes: [
    {
      id: "qs-ui",
      label: "Next.js 15 + Leaflet UI",
      sublabel: "Command Center / Optimizer",
      layer: "client",
      x: 20,
      y: 120,
      width: 155,
      height: 76,
      stack: ["Next.js 15", "React 19", "Leaflet OSM", "WebSockets"],
      role: "Interactive geo-risk map, scenario sliders, WebSocket chunk progress consumer, and MILP diff tables.",
      measuredMetrics: [
        "16 GPS-pinned zones per city",
        "Live WS progress streaming",
      ],
      notes: "Renders Bengaluru, Chennai, and Mumbai arterial topologies with zero-block async updates.",
    },
    {
      id: "qs-api",
      label: "FastAPI Gateway",
      sublabel: "REST + WS + /metrics",
      layer: "api",
      x: 215,
      y: 120,
      width: 150,
      height: 76,
      stack: ["FastAPI", "asyncio.to_thread", "Prometheus"],
      role: "Non-blocking async API routing simulation jobs to Redis Streams and offloading CPU inference/MILP.",
      measuredMetrics: [
        `${qsInteractiveAgg.rps.toFixed(2)} RPS aggregate (${qsInteractiveAgg.failureCount}% fail)`,
        `p50 ${qsInteractiveAgg.p50Ms} ms / p95 ${qsInteractiveAgg.p95Ms} ms`,
      ],
      notes: "Locust interactive profile: 979 requests over 20s with 0 failures.",
    },
    {
      id: "qs-redis",
      label: "Redis Streams",
      sublabel: "XADD / XREADGROUP + Pub/Sub",
      layer: "queue",
      x: 410,
      y: 35,
      width: 155,
      height: 72,
      stack: ["Redis 7", "Streams", "Pub/Sub"],
      role: "Decouples API intake from CPU-heavy simulation workers and broadcasts chunk completion percentages.",
      measuredMetrics: [
        "POST /simulations enqueue p50: 86 ms",
        "Chunked progress events",
      ],
      notes: "Supports graceful local asyncio queue fallback when running standalone.",
    },
    {
      id: "qs-numba",
      label: "Numba @njit Worker",
      sublabel: "Parallel SplitMix64 MC",
      layer: "compute",
      x: 610,
      y: 35,
      width: 170,
      height: 72,
      stack: ["Numba prange", "SplitMix64", "Gamma/Poisson/LogNormal"],
      role: "Executes 10k–500k order-hour stochastic paths with deterministic per-path seeding and CRN curves.",
      measuredMetrics: [
        `10k paths: ${qsBench10k.numba_ms} ms (${qsBench10k.speedup_x}x)`,
        `500k paths: ${(syncedMetrics.quicksim.benchmarks[2].numba_ms / 1000).toFixed(2)}s`,
      ],
      notes: "Eliminates Python interpreter overhead using thread-local histogram buffers and C-speed RNG.",
    },
    {
      id: "qs-ml",
      label: "ML Surrogate + SHAP",
      sublabel: "LightGBM + PyTorch Quantiles",
      layer: "ml",
      x: 410,
      y: 135,
      width: 165,
      height: 74,
      stack: ["LightGBM", "ShrunkIsotonic", "PyTorch Pinball", "SHAP", "PSI/KS"],
      role: "Instant zone risk & P10/P50/P90/P99 ETA prediction with leak-free 5-fold scenario calibration.",
      measuredMetrics: [
        `ECE ${qsTraining.ece_before.toFixed(4)} -> ${qsTraining.ece_after.toFixed(4)}`,
        `POST /predict/sla p50: 87 ms`,
      ],
      notes: "Monotonicity-aware quantile net + PSI/KS drift detector against reference rollouts.",
    },
    {
      id: "qs-milp",
      label: "HiGHS MILP Solver",
      sublabel: "Exact Fleet Rebalancer",
      layer: "opt",
      x: 615,
      y: 135,
      width: 165,
      height: 74,
      stack: ["scipy.optimize.milp", "HiGHS", "CRN Curves"],
      role: "Solves binary one-hot rider-level + integer inter-zone flow conservation within relocation limits.",
      measuredMetrics: [
        `-${qsMilpBest.sla_reduction_pct.toFixed(2)}% peak breach reduction`,
        `${qsMilpBest.solve_time_ms} ms solve (${qsMilpBest.city})`,
      ],
      notes: "Verified across 6 city-scenario benchmarks with strict fleet conservation.",
    },
    {
      id: "qs-db",
      label: "PostgreSQL + MLflow",
      sublabel: "Runs, Plans & Artifacts",
      layer: "storage",
      x: 410,
      y: 235,
      width: 175,
      height: 68,
      stack: ["PostgreSQL", "SQLAlchemy Async", "MLflow"],
      role: "Persists simulation runs, per-zone ETA percentiles, rebalance plans, and calibrated model artifacts.",
      measuredMetrics: [
        "GET /simulations/{id} p50: 13 ms",
        `MLflow Run: ${qsTraining.mlflow_run_id.slice(0, 8)}...`,
      ],
      notes: "Audit-ready persistence for reproducible scenario replay.",
    },
  ] satisfies ArchNode[],
  archEdges: [
    { from: "qs-ui", to: "qs-api", label: "REST + WS" },
    { from: "qs-api", to: "qs-redis", label: "XADD job" },
    { from: "qs-redis", to: "qs-numba", label: "XREADGROUP" },
    { from: "qs-api", to: "qs-ml", label: "to_thread" },
    { from: "qs-api", to: "qs-milp", label: "to_thread" },
    { from: "qs-numba", to: "qs-milp", label: "CRN curves", dashed: true },
    { from: "qs-api", to: "qs-db", label: "Persist" },
    { from: "qs-numba", to: "qs-db", label: "ZoneMetrics", dashed: true },
  ] satisfies ArchEdge[],
};

export const SQLPILOT_META = {
  slug: "sqlpilot",
  name: "SQLPilot",
  tagline:
    "Schema-Aware NL2SQL Engine with FK Steiner Closure, Dirty-DB Value Grounding & Zero-Trust AST Sandbox",
  problem:
    "Enterprise databases fail naive LLM-to-SQL pipelines: city names appear as 'BLR' / 'Bengaluru' / 'Bangalore', multi-hop joins skip junction tables, and raw LLM output risks DDL/DML injection. SQLPilot combines hybrid BM25+dense schema linking, Steiner-tree FK closure, FTS5 value grounding, semantic caching, and a strict sqlglot AST guard.",
  repoUrl: "https://github.com/bsnamishnidarshan/SQLPilot",
  demoRoute: "/projects/sqlpilot",
  metrics: [
    {
      label: "Adversarial Security",
      value: `${spEval.securityBlockRatePct.toFixed(0)}% (${spEval.securityCasesBlocked}/${spEval.securityCasesTotal}) Blocked`,
      detail: "DDL, DML, writeable CTEs, stacked, catalogs, Unicode",
    },
    {
      label: "Semantic Cache p50",
      value: `${spEval.cacheHitP50Ms.toFixed(2)} ms`,
      detail: "Schema-hash + entity-literal guarded Redis cache",
    },
    {
      label: "Dirty-DB EX Lift",
      value: `+${spDirtySuite.ex_lift_pct.toFixed(2)}% EX Lift`,
      detail: `${spDirtySuite.baseline_ex_pct}% -> ${spDirtySuite.sqlpilot_ex_pct}% on 40 dirty quick-commerce cases`,
    },
    {
      label: "Backend Pytest Suite",
      value: "60 / 60 Passed",
      detail: "Schema linker, value grounder, AST guard, SSE & API",
    },
  ],
  stack: [
    "Python 3.12",
    "FastAPI SSE",
    "sqlglot AST Guard",
    "BAAI/bge-small-en-v1.5",
    "BM25 + FTS5",
    "FK Steiner Closure",
    "Redis Semantic Cache",
    "SQLite Read-Only Sandbox",
    "Recharts",
    "Next.js 15",
  ],
  screenshots: [
    {
      id: "copilot",
      title: "Analytics Copilot",
      route: "/",
      file: "/screenshots/sqlpilot-copilot.png",
      caption:
        "Natural-language analytics workspace streaming schema linking, value grounding hints, AST validation, EXPLAIN plan, and auto-selected Recharts visualizations.",
      highlights: [
        "10-table enterprise_quickcommerce schema explorer",
        "Stage-by-stage SSE pipeline latency trace",
        "Auto-chart profiler (KPI / Bar / Line / Table)",
      ],
    },
    {
      id: "security",
      title: "AST Security Sandbox",
      route: "/security",
      file: "/screenshots/sqlpilot-security.png",
      caption:
        "Zero-trust sqlglot AST inspector with live adversarial test suite covering comment obfuscation, writeable CTEs, system catalogs, and Unicode homoglyphs.",
      highlights: [
        `${spEval.securityCasesBlocked}/${spEval.securityCasesTotal} adversarial payloads blocked`,
        `Inspect endpoint median: ${spLocustSecurity ? spLocustSecurity.medianMs : 4} ms`,
        "Automatic LIMIT <= 500 injection",
      ],
    },
    {
      id: "eval-scorecard",
      title: "Eval Scorecard",
      route: "/benchmarks",
      file: "/screenshots/sqlpilot-benchmarks.png",
      caption:
        "Side-by-side Baseline vs SQLPilot Execution Accuracy (EX), VES, latency percentiles, and failure taxonomy across Spider-clean and dirty Enterprise suites.",
      highlights: [
        `Dirty-DB EX: ${spDirtySuite.baseline_ex_pct}% -> ${spDirtySuite.sqlpilot_ex_pct}% (+${spDirtySuite.ex_lift_pct}%)`,
        `0 value_mismatch errors in SQLPilot`,
        `Overall EX: ${spEval.baselineExPct}% -> ${spEval.sqlpilotExPct}%`,
      ],
    },
  ] satisfies ScreenshotSpec[],
  archNodes: [
    {
      id: "sp-linker",
      label: "Hybrid Schema Linker",
      sublabel: "BM25 + bge-small-en-v1.5",
      layer: "ml",
      x: 20,
      y: 40,
      width: 165,
      height: 74,
      stack: ["rank_bm25", "bge-small-en-v1.5", "Lexical"],
      role: "Scores tables & columns using dense embeddings + sparse BM25 over introspected DDL & sample values.",
      measuredMetrics: [
        ">= 95% recall in pytest",
        "10-table schema graph",
      ],
      notes: "Filters prompt context to relevant tables so 3B–70B models avoid schema hallucination.",
    },
    {
      id: "sp-steiner",
      label: "FK Steiner Closure",
      sublabel: "Bridge Table Recovery",
      layer: "opt",
      x: 215,
      y: 40,
      width: 160,
      height: 74,
      stack: ["Foreign-Key Graph", "Minimum Steiner Tree"],
      role: "Automatically pulls intermediate junction tables (e.g. order_items, dark_stores) connecting linked entities.",
      measuredMetrics: [
        "Recovers multi-hop joins",
        "Zero orphan tables",
      ],
      notes: "Prevents direct invalid joins like customers -> orders -> city_name.",
    },
    {
      id: "sp-grounder",
      label: "FTS5 Value Grounder",
      sublabel: "Dirty Cell Resolution",
      layer: "compute",
      x: 405,
      y: 40,
      width: 165,
      height: 74,
      stack: ["SQLite FTS5", "Trigram Index", "Alias Map"],
      role: "Maps user phrases like 'Bangalore' or 'Gold' to actual DB literals ('BLR', 'Bengaluru', 'GOLD').",
      measuredMetrics: [
        "0 value_mismatch in eval",
        "Sub-10ms FTS5 lookup",
      ],
      notes: "Directly drives the +20.00% EX lift on enterprise_dirty.",
    },
    {
      id: "sp-cache",
      label: "Redis Semantic Cache",
      sublabel: "Schema-Hash + Entity Guard",
      layer: "queue",
      x: 595,
      y: 40,
      width: 170,
      height: 74,
      stack: ["Redis", "Cosine >= 0.96", "Entity Guard"],
      role: "Versioned by schema_hash and guarded by extracted entity/number signatures to prevent stale or cross-city hits.",
      measuredMetrics: [
        `Cache Hit p50: ${spEval.cacheHitP50Ms} ms`,
        `Locust cached: 0% failures`,
      ],
      notes: "Turns 6.7s LLM pipeline queries into sub-70ms verified replays.",
    },
    {
      id: "sp-gen",
      label: "Parallel Gen + Repair",
      sublabel: "K=3 Candidates + 1-Hop Fix",
      layer: "api",
      x: 215,
      y: 165,
      width: 175,
      height: 76,
      stack: ["asyncio.gather", "Execution Consensus", "1-Hop Repair"],
      role: "Generates K=3 prompt-diverse SQL candidates, repairs AST/0-row issues once, and votes by result multiset + EXPLAIN.",
      measuredMetrics: [
        "Syntax misses: 11 -> 2",
        `Dirty EX: ${spDirtySuite.sqlpilot_ex_pct}% (+${spDirtySuite.ex_lift_pct}%)`,
      ],
      notes: "Uses OpenAI-compatible client (Ollama / Gemini / GPT-4o).",
    },
    {
      id: "sp-ast",
      label: "sqlglot AST Guard",
      sublabel: "Zero-Trust Validator",
      layer: "security",
      x: 420,
      y: 165,
      width: 165,
      height: 76,
      stack: ["sqlglot", "Whitelist", "LIMIT Clamping"],
      role: "Parses AST to allow only single SELECT/WITH queries over whitelisted tables/columns; blocks UDFs, catalogs & homoglyphs.",
      measuredMetrics: [
        `${spEval.securityCasesBlocked}/${spEval.securityCasesTotal} (${spEval.securityBlockRatePct}%) blocked`,
        `Inspect median: ${spLocustSecurity ? spLocustSecurity.medianMs : 4} ms`,
      ],
      notes: "Pure syntactic + semantic enforcement before touching any DB connection.",
    },
    {
      id: "sp-sandbox",
      label: "Read-Only Sandbox",
      sublabel: "?mode=ro + EXPLAIN + Chart",
      layer: "storage",
      x: 615,
      y: 165,
      width: 155,
      height: 76,
      stack: ["PRAGMA query_only=ON", "1500ms Timeout", "Auto-Chart"],
      role: "Executes guarded SQL with read-only URI, progress-handler timeout, EXPLAIN QUERY PLAN, and chart type profiling.",
      measuredMetrics: [
        "1,500 ms hard timeout",
        "Auto KPI/Bar/Line/Table",
      ],
      notes: "Defense-in-depth at the SQLite driver layer.",
    },
  ] satisfies ArchNode[],
  archEdges: [
    { from: "sp-linker", to: "sp-steiner", label: "Linked tables" },
    { from: "sp-steiner", to: "sp-grounder", label: "Schema closure" },
    { from: "sp-grounder", to: "sp-cache", label: "Grounded query" },
    { from: "sp-cache", to: "sp-gen", label: "Cache miss", dashed: true },
    { from: "sp-gen", to: "sp-ast", label: "K=3 SQL" },
    { from: "sp-ast", to: "sp-gen", label: "1-hop repair", dashed: true },
    { from: "sp-ast", to: "sp-sandbox", label: "Guarded SQL" },
  ] satisfies ArchEdge[],
};

export const AUTONOMOUS_FORMULA_AC_META = {
  name: "FormulaAI (autonomous_formula_ac)",
  status: "Phase 1 & 2 Verified (In Progress)",
  subtitle:
    "Real-time 333 Hz Assetto Corsa telemetry, nonlinear 4-wheel dynamics (Tier-1 4W & Tier-2 14-DOF), and acados/CasADi NMPC stack for Silverstone GP",
  highlights: [
    "332.98 Hz Windows shared-memory telemetry (0.005 ms mean jitter across 19,979 frames; +0.999 coordinate correlation)",
    "vJoy 0x222 control loop verified at 2.29–2.42 ms mean round-trip latency (< 2.9 ms P99)",
    "Compiled acados (MinGW-w64 GCC + OSQP) SQP-RTI achieving 0.129 ms mean (0.200 ms P99) solve times",
    "Phase 2 4-wheel nonlinear simulators (Tier1Full4W, Tier1QuasiStaticWheel4W, Tier2Simulator14DOF) passing 21/21 unit tests (< 2.0% Tier-1 vs Tier-2 error)",
  ],
  stack: [
    "Python 3.12",
    "acados (OSQP)",
    "CasADi + IPOPT",
    "CMake + MinGW-w64",
    "PyArrow",
    "vJoy 0x222",
    "pytest (21/21)",
  ],
};
