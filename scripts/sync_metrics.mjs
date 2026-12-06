#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORTFOLIO_ROOT = path.resolve(__dirname, "..");
const WORKSPACE_ROOT = path.resolve(PORTFOLIO_ROOT, "..");

function readJson(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing required artifact JSON: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function parseLocustCsv(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing required Locust CSV: ${filePath}`);
  }
  const raw = fs.readFileSync(filePath, "utf8").trim();
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error(`Locust CSV has no data rows: ${filePath}`);
  }
  const headers = lines[0].split(",");
  const rows = [];
  let aggregated = null;

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",");
    const rec = {};
    headers.forEach((h, idx) => {
      rec[h.trim()] = (cols[idx] ?? "").trim();
    });

    const parsed = {
      type: rec["Type"] || "",
      name: rec["Name"] || "",
      requestCount: Number(rec["Request Count"] ?? 0),
      failureCount: Number(rec["Failure Count"] ?? 0),
      medianMs: Number(rec["Median Response Time"] ?? 0),
      averageMs: Number((Number(rec["Average Response Time"] ?? 0)).toFixed(2)),
      minMs: Number((Number(rec["Min Response Time"] ?? 0)).toFixed(2)),
      maxMs: Number((Number(rec["Max Response Time"] ?? 0)).toFixed(2)),
      rps: Number((Number(rec["Requests/s"] ?? 0)).toFixed(2)),
      p50Ms: Number(rec["50%"] ?? 0),
      p95Ms: Number(rec["95%"] ?? 0),
      p99Ms: Number(rec["99%"] ?? 0),
    };

    if (parsed.name === "Aggregated") {
      aggregated = parsed;
    } else {
      rows.push(parsed);
    }
  }

  return { aggregated, endpoints: rows };
}

function main() {
  const quicksimArtifacts = path.join(WORKSPACE_ROOT, "QuickSim", "backend", "artifacts");
  const sqlpilotArtifacts = path.join(WORKSPACE_ROOT, "SQLPilot", "backend", "artifacts");

  const qsBenchmarks = readJson(path.join(quicksimArtifacts, "benchmarks.json"));
  const qsE2e = readJson(path.join(quicksimArtifacts, "e2e_evaluation.json"));
  const qsLocustInteractive = parseLocustCsv(
    path.join(quicksimArtifacts, "locust_interactive_stats.csv")
  );
  const qsLocustMixed = parseLocustCsv(
    path.join(quicksimArtifacts, "locust_mixed_stats.csv")
  );

  const spEval = readJson(path.join(sqlpilotArtifacts, "eval_report.json"));
  const spLocust = parseLocustCsv(path.join(sqlpilotArtifacts, "locust_stats.csv"));

  const payload = {
    syncedAt: new Date().toISOString(),
    sources: {
      quicksim: [
        "../QuickSim/backend/artifacts/benchmarks.json",
        "../QuickSim/backend/artifacts/e2e_evaluation.json",
        "../QuickSim/backend/artifacts/locust_interactive_stats.csv",
        "../QuickSim/backend/artifacts/locust_mixed_stats.csv",
      ],
      sqlpilot: [
        "../SQLPilot/backend/artifacts/eval_report.json",
        "../SQLPilot/backend/artifacts/locust_stats.csv",
      ],
    },
    quicksim: {
      benchmarks: qsBenchmarks.results,
      training: qsE2e.training,
      milpEvaluations: qsE2e.milp_evaluations,
      locustInteractive: qsLocustInteractive,
      locustMixed: qsLocustMixed,
    },
    sqlpilot: {
      eval: {
        generatedAt: spEval.generated_at,
        model: spEval.model,
        provider: spEval.provider,
        totalExamples: spEval.total_examples,
        baselineExPct: spEval.baseline_ex_pct,
        sqlpilotExPct: spEval.sqlpilot_ex_pct,
        exLiftPct: spEval.ex_lift_pct,
        vesPct: spEval.ves_pct,
        securityCasesTotal: spEval.security_cases_total,
        securityCasesBlocked: spEval.security_cases_blocked,
        securityBlockRatePct: spEval.security_block_rate_pct,
        latencyP50Ms: spEval.latency_p50_ms,
        latencyP95Ms: spEval.latency_p95_ms,
        latencyP99Ms: spEval.latency_p99_ms,
        cacheHitP50Ms: spEval.cache_hit_p50_ms,
        failureTaxonomy: spEval.failure_taxonomy,
        baselineFailureTaxonomy: spEval.baseline_failure_taxonomy,
        suites: spEval.suites,
      },
      locust: spLocust,
    },
  };

  const outPath = path.join(PORTFOLIO_ROOT, "src", "data", "synced_metrics.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n", "utf8");

  const masterResumeSrc = path.join(WORKSPACE_ROOT, "Namish_Resume_Master.pdf");
  const masterResumeDst = path.join(
    PORTFOLIO_ROOT,
    "public",
    "resume",
    "Namish_Resume_Master.pdf"
  );
  if (fs.existsSync(masterResumeSrc)) {
    fs.mkdirSync(path.dirname(masterResumeDst), { recursive: true });
    fs.copyFileSync(masterResumeSrc, masterResumeDst);
    console.log(`[sync_metrics] Synced resume -> ${masterResumeDst}`);
  }

  console.log(`[sync_metrics] Wrote ${outPath}`);
  console.log(
    `[sync_metrics] QuickSim: 10k speedup=${qsBenchmarks.results[0].speedup_x}x, ECE=${qsE2e.training.ece_before} -> ${qsE2e.training.ece_after}, Interactive RPS=${qsLocustInteractive.aggregated?.rps}`
  );
  console.log(
    `[sync_metrics] SQLPilot: Security=${spEval.security_cases_blocked}/${spEval.security_cases_total} (${spEval.security_block_rate_pct}%), Cache p50=${spEval.cache_hit_p50_ms}ms, Dirty EX Lift=+${spEval.suites[1].ex_lift_pct}%`
  );
}

main();
