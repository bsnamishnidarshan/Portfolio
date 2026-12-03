"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import syncedMetrics from "@/data/synced_metrics.json";

interface BenchmarkChartsProps {
  scope?: "all" | "quicksim" | "sqlpilot";
}

export function BenchmarkCharts({ scope = "all" }: BenchmarkChartsProps) {
  const qsBench = syncedMetrics.quicksim.benchmarks.map((b) => ({
    paths: `${(b.num_paths / 1000).toFixed(0)}k`,
    speedup: b.speedup_x,
    numbaMs: b.numba_ms,
    naiveMs: b.naive_ms,
  }));

  const calibrationData = syncedMetrics.quicksim.training.reliability_after.map((after, idx) => {
    const before = syncedMetrics.quicksim.training.reliability_before[idx];
    return {
      bin: `${Math.round(after.bin_low * 100)}-${Math.round(after.bin_high * 100)}%`,
      ideal: Number(((after.bin_low + after.bin_high) / 2).toFixed(2)),
      uncalibrated: before ? before.mean_empirical : null,
      calibrated: after.mean_empirical,
    };
  });

  const milpData = syncedMetrics.quicksim.milpEvaluations.map((m) => ({
    label: `${m.city.slice(0, 3).toUpperCase()} (${m.scenario === "cbd_hotspot_peak" ? "CBD" : "Unif"})`,
    beforePct: Number((m.before_breach_prob * 100).toFixed(2)),
    afterPct: Number((m.after_breach_prob * 100).toFixed(2)),
    reductionPct: m.sla_reduction_pct,
  }));

  const spSuites = syncedMetrics.sqlpilot.eval.suites.map((s) => ({
    suite: s.suite === "enterprise_dirty" ? "Enterprise Dirty (40)" : "Spider Clean (24)",
    baselineEx: s.baseline_ex_pct,
    sqlpilotEx: s.sqlpilot_ex_pct,
    lift: s.ex_lift_pct,
  }));

  const taxonomyKeys = Array.from(
    new Set([
      ...Object.keys(syncedMetrics.sqlpilot.eval.baselineFailureTaxonomy),
      ...Object.keys(syncedMetrics.sqlpilot.eval.failureTaxonomy),
    ])
  );
  const taxonomyData = taxonomyKeys.map((key) => ({
    type: key.replace("_", " "),
    baseline:
      (syncedMetrics.sqlpilot.eval.baselineFailureTaxonomy as Record<string, number>)[key] ?? 0,
    sqlpilot:
      (syncedMetrics.sqlpilot.eval.failureTaxonomy as Record<string, number>)[key] ?? 0,
  }));

  const showQuickSim = scope === "all" || scope === "quicksim";
  const showSQLPilot = scope === "all" || scope === "sqlpilot";

  return (
    <div className="space-y-6">
      {showQuickSim && (
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Chart 1: Numba Speedup */}
          <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
            <div className="mb-1 flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-950">
                QuickSim: Numba @njit Speedup vs Naive Python
              </h4>
              <span className="font-mono text-[10px] font-medium text-emerald-800">benchmarks.json</span>
            </div>
            <p className="mb-3 font-mono text-[10px] text-slate-600">
              10k direct ({qsBench[0].numbaMs} ms vs {qsBench[0].naiveMs.toLocaleString()} ms)
            </p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={qsBench} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                  <XAxis dataKey="paths" tick={{ fill: "#475569", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#475569", fontSize: 10 }} domain={[0, 220]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#94A3B8",
                      color: "#0F172A",
                      fontSize: "11px",
                    }}
                  />
                  <Bar
                    dataKey="speedup"
                    name="Speedup (x)"
                    fill="#059669"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Reliability Calibration Curve */}
          <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
            <div className="mb-1 flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-950">
                Surrogate Isotonic Calibration (ECE 0.0086 -&gt; 0.0033)
              </h4>
              <span className="font-mono text-[10px] font-medium text-sky-800">e2e_evaluation.json</span>
            </div>
            <p className="mb-3 font-mono text-[10px] text-slate-600">
              3,840 scenario-grouped rollouts · Pinball Loss{" "}
              {syncedMetrics.quicksim.training.pinball_loss}
            </p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={calibrationData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                  <XAxis dataKey="bin" tick={{ fill: "#475569", fontSize: 9 }} interval={1} />
                  <YAxis tick={{ fill: "#475569", fontSize: 10 }} domain={[0, 1]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#94A3B8",
                      color: "#0F172A",
                      fontSize: "11px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "10px" }} />
                  <Line
                    type="monotone"
                    dataKey="ideal"
                    name="Ideal"
                    stroke="#64748B"
                    strokeDasharray="4 4"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="uncalibrated"
                    name="Raw LGBM"
                    stroke="#475569"
                    strokeWidth={1.75}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="calibrated"
                    name="Isotonic"
                    stroke="#0284C7"
                    strokeWidth={2.2}
                    dot={{ r: 2.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: 3-City MILP SLA Breach Reduction */}
          <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
            <div className="mb-1 flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-950">
                HiGHS MILP SLA Breach Reduction (3 Cities)
              </h4>
              <span className="font-mono text-[10px] font-medium text-emerald-800">max_moves=24</span>
            </div>
            <p className="mb-3 font-mono text-[10px] text-slate-600">
              Before vs After MC-verified breach % (up to -16.76%)
            </p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={milpData} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                  <XAxis dataKey="label" tick={{ fill: "#475569", fontSize: 9 }} />
                  <YAxis tick={{ fill: "#475569", fontSize: 10 }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#94A3B8",
                      color: "#0F172A",
                      fontSize: "11px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "10px" }} />
                  <Bar dataKey="beforePct" name="Before %" fill="#64748B" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="afterPct" name="After MILP %" fill="#059669" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {showSQLPilot && (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Chart 4: Execution Accuracy Lift */}
          <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
            <div className="mb-1 flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-950">
                SQLPilot: Execution Accuracy (EX %) vs Raw Baseline
              </h4>
              <span className="font-mono text-[10px] font-medium text-sky-800">eval_report.json</span>
            </div>
            <p className="mb-3 font-mono text-[10px] text-slate-600">
              Model: {syncedMetrics.sqlpilot.eval.model} · Dirty-DB Lift: +
              {syncedMetrics.sqlpilot.eval.suites[1].ex_lift_pct.toFixed(2)}%
            </p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={spSuites} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                  <XAxis dataKey="suite" tick={{ fill: "#475569", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#475569", fontSize: 10 }} domain={[0, 100]} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#94A3B8",
                      color: "#0F172A",
                      fontSize: "11px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "10px" }} />
                  <Bar dataKey="baselineEx" name="Baseline EX %" fill="#64748B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="sqlpilotEx" name="SQLPilot EX %" fill="#0284C7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 5: Failure Taxonomy */}
          <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
            <div className="mb-1 flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-950">
                SQLPilot Failure Taxonomy Reduction (64 Cases)
              </h4>
              <span className="font-mono text-[10px] font-medium text-emerald-800">
                41/41 Adversarial Blocked
              </span>
            </div>
            <p className="mb-3 font-mono text-[10px] text-slate-600">
              Syntax errors cut 11 -&gt; 2; Value mismatches eliminated 2 -&gt; 0 via FTS5 grounding
            </p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={taxonomyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                  <XAxis dataKey="type" tick={{ fill: "#475569", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#475569", fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#94A3B8",
                      color: "#0F172A",
                      fontSize: "11px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "10px" }} />
                  <Bar dataKey="baseline" name="Baseline Misses" fill="#64748B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="sqlpilot" name="SQLPilot Misses" fill="#059669" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
