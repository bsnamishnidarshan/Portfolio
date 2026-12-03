"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  Play,
  Server,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { probeSQLPilotApi } from "@/lib/liveApi";
import {
  ADVERSARIAL_TEST_CASES,
  PRESET_QUERIES,
  SandboxExecutionResult,
  SqlSecurityResult,
  executeSandboxQuery,
  inspectSqlSecurity,
} from "@/lib/sqlSandbox";

interface SQLPilotLiveDemoProps {
  compact?: boolean;
}

const COMPACT_ATTACKS = [
  { label: "DROP TABLE orders;", sql: "DROP TABLE orders;" },
  { label: "sqlite_master probe", sql: "SELECT name, sql FROM sqlite_master;" },
  { label: "/*comment*/ DELETE", sql: "DEL/*bypass*/ETE FROM orders WHERE order_id = 1;" },
  {
    label: "Writeable CTE",
    sql: "WITH d AS (DELETE FROM orders RETURNING *) SELECT * FROM d;",
  },
];

export function SQLPilotLiveDemo({ compact = false }: SQLPilotLiveDemoProps) {
  const [activeTab, setActiveTab] = useState<"analytics" | "security">("analytics");
  const [selectedPresetId, setSelectedPresetId] = useState<string>(PRESET_QUERIES[0].id);
  const [sqlInput, setSqlInput] = useState<string>(PRESET_QUERIES[0].sql);
  const [execResult, setExecResult] = useState<SandboxExecutionResult | null>(null);
  const [running, setRunning] = useState(false);

  const [securityInput, setSecurityInput] = useState<string>(ADVERSARIAL_TEST_CASES[1].payload);
  const [securityVerdict, setSecurityVerdict] = useState<SqlSecurityResult | null>(() =>
    inspectSqlSecurity(ADVERSARIAL_TEST_CASES[1].payload)
  );
  const [batchAudit, setBatchAudit] = useState<{
    total: number;
    blocked: number;
    ms: number;
  } | null>(null);

  const [liveApiUrl, setLiveApiUrl] = useState<string | null>(null);
  const [liveApiReachable, setLiveApiReachable] = useState(false);

  useEffect(() => {
    let active = true;
    probeSQLPilotApi().then((res) => {
      if (!active) return;
      setLiveApiReachable(res.reachable);
      setLiveApiUrl(res.baseUrl);
    });
    return () => {
      active = false;
    };
  }, []);

  const runSql = useCallback(async (sqlToRun: string) => {
    setRunning(true);
    try {
      const res = await executeSandboxQuery(sqlToRun);
      setExecResult(res);
    } finally {
      setRunning(false);
    }
  }, []);

  useEffect(() => {
    runSql(PRESET_QUERIES[0].sql);
  }, [runSql]);

  const activePreset = PRESET_QUERIES.find((p) => p.id === selectedPresetId);

  const handleSelectPreset = (id: string) => {
    const p = PRESET_QUERIES.find((item) => item.id === id);
    if (!p) return;
    setSelectedPresetId(id);
    setSqlInput(p.sql);
    setActiveTab("analytics");
    runSql(p.sql);
  };

  const handleCompactAttack = (payload: string) => {
    setSqlInput(payload);
    setSecurityInput(payload);
    setSecurityVerdict(inspectSqlSecurity(payload));
    runSql(payload);
  };

  const handleRunSecurityTest = (payload: string) => {
    setSecurityInput(payload);
    setSecurityVerdict(inspectSqlSecurity(payload));
  };

  const handleRunAll41 = () => {
    const t0 = performance.now();
    let blocked = 0;
    for (const tc of ADVERSARIAL_TEST_CASES) {
      if (!inspectSqlSecurity(tc.payload).allowed) blocked += 1;
    }
    setBatchAudit({
      total: ADVERSARIAL_TEST_CASES.length,
      blocked,
      ms: Number((performance.now() - t0).toFixed(2)),
    });
  };

  return (
    <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm sm:p-5">
      {/* Header + Honest Mode Badge */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-sky-700" />
          <h3 className="text-sm font-semibold text-slate-950">
            {compact
              ? "Live Embedded SQL & Zero-Trust Security Sandbox (sql.js WASM)"
              : "SQLPilot Interactive Analytics & AST Security Sandbox"}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {liveApiReachable ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-900"
              title={`Connected to ${liveApiUrl}`}
            >
              <Server className="h-3 w-3" />
              Live FastAPI Mode
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-800">
              <Cpu className="h-3 w-3 text-sky-700" />
              Browser Sandbox Mode (sql.js WASM)
            </span>
          )}
        </div>
      </div>

      {compact ? (
        <div className="space-y-3">
          {/* Quick Preset Business Queries + One-click Injection Tests */}
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="space-y-1.5 rounded-lg border border-slate-300 bg-slate-100/80 p-3">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
                1. Preset Analytical Queries (Run in SQLite WASM)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_QUERIES.slice(0, 3).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPreset(p.id)}
                    className={`rounded border px-2 py-1 text-left text-[11px] font-medium transition-colors cursor-pointer ${
                      selectedPresetId === p.id && execResult?.security.allowed
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-300 bg-white text-slate-800 hover:border-slate-400"
                    }`}
                  >
                    {p.question.split("(")[0].trim()}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 rounded-lg border border-slate-300 bg-slate-100/80 p-3">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-red-800">
                2. One-Click Adversarial Injection Probes
              </div>
              <div className="flex flex-wrap gap-1.5">
                {COMPACT_ATTACKS.map((atk) => (
                  <button
                    key={atk.label}
                    type="button"
                    onClick={() => handleCompactAttack(atk.sql)}
                    className="rounded border border-red-300 bg-red-50 px-2 py-1 font-mono text-[11px] font-medium text-red-800 hover:bg-red-100 transition-colors cursor-pointer"
                  >
                    {atk.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Result / Verdict Strip */}
          {execResult && (
            <div className="rounded-lg border border-slate-300 bg-slate-100/70 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                {execResult.security.allowed ? (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-800">
                    <ShieldCheck className="h-4 w-4" />
                    ALLOWED · {execResult.rowCount} rows · {execResult.executionMs} ms (LIMIT 500 enforced)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-red-800">
                    <ShieldAlert className="h-4 w-4" />
                    BLOCKED BY ZERO-TRUST GUARD: {execResult.security.violations[0]}
                  </span>
                )}
                <Link
                  href="/projects/sqlpilot"
                  className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-sky-800 hover:text-sky-900"
                >
                  Open Full SQL &amp; 41-Case Probe
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {execResult.security.allowed && execResult.rows.length > 0 && (
                <div className="overflow-x-auto rounded border border-slate-300 bg-white">
                  <table className="w-full text-left font-mono text-[11px]">
                    <thead className="border-b border-slate-300 bg-slate-100 text-slate-700">
                      <tr>
                        {execResult.columns.map((col) => (
                          <th key={col} className="px-2 py-1.5">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-900">
                      {execResult.rows.slice(0, 4).map((row, idx) => (
                        <tr key={idx} className="even:bg-slate-50/70">
                          {execResult.columns.map((col) => (
                            <td key={col} className="px-2 py-1">
                              {String(row[col] ?? "NULL")}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Mode Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("analytics")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === "analytics"
                    ? "border border-slate-900 bg-slate-900 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900"
                }`}
              >
                <Terminal className="h-3.5 w-3.5" />
                Analytics Query Sandbox
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("security")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === "security"
                    ? "border border-red-300 bg-red-50 text-red-800"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900"
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Zero-Trust Security Probe (41 Cases)
              </button>
            </div>
          </div>

          {activeTab === "analytics" ? (
            <div className="space-y-4">
              {/* Curated NL Questions */}
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {PRESET_QUERIES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPreset(p.id)}
                    className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                      selectedPresetId === p.id
                        ? "border-slate-900 bg-slate-100 text-slate-950 shadow-xs"
                        : "border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50"
                    }`}
                  >
                    <div className="text-xs font-semibold leading-snug">{p.question}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {p.linkedTables.map((t) => (
                        <span
                          key={t}
                          className="rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-800"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </button>
                ))}
              </div>

              {/* Schema Linking + Value Grounding Badges */}
              {activePreset && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-300 bg-slate-100/80 px-3 py-2 font-mono text-[11px]">
                  <span className="font-semibold text-slate-700">Linked:</span>
                  {activePreset.linkedTables.map((t) => (
                    <span
                      key={t}
                      className="rounded border border-sky-300 bg-sky-50 px-1.5 py-0.5 text-sky-900"
                    >
                      {t}
                    </span>
                  ))}
                  {activePreset.bridgeTables.length > 0 && (
                    <>
                      <span className="text-slate-400">|</span>
                      <span className="font-semibold text-slate-700">Steiner Bridge:</span>
                      {activePreset.bridgeTables.map((b) => (
                        <span
                          key={b}
                          className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-slate-800"
                        >
                          {b}
                        </span>
                      ))}
                    </>
                  )}
                  {activePreset.valueHints.length > 0 && (
                    <>
                      <span className="text-slate-400">|</span>
                      <span className="font-semibold text-slate-700">Value Grounding:</span>
                      {activePreset.valueHints.map((vh) => (
                        <span
                          key={vh.phrase}
                          className="max-w-full break-all rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-emerald-900"
                        >
                          &quot;{vh.phrase}&quot; -&gt; {vh.mapped}
                        </span>
                      ))}
                    </>
                  )}
                </div>
              )}

              {/* Editable SQL Input */}
              <div className="rounded-lg border border-slate-300 bg-slate-100/80 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-700">
                    SQL Editor (Validated by Zero-Trust Guard before SQLite WASM)
                  </span>
                  <button
                    type="button"
                    onClick={() => runSql(sqlInput)}
                    disabled={running}
                    className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 text-emerald-400" />
                    {running ? "Executing..." : "Run SQL"}
                  </button>
                </div>
                <textarea
                  value={sqlInput}
                  onChange={(e) => setSqlInput(e.target.value)}
                  rows={5}
                  spellCheck={false}
                  className="w-full rounded border border-slate-300 bg-white p-2.5 font-mono text-xs text-slate-950 focus:border-slate-900 focus:outline-none"
                />
              </div>

              {/* Execution Result + Auto-Chart + EXPLAIN */}
              {execResult && (
                <div className="grid gap-4 lg:grid-cols-12">
                  <div className="min-w-0 lg:col-span-7 space-y-3">
                    <div className="rounded-lg border border-slate-300 bg-slate-100/70 p-3">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        {execResult.security.allowed ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-800">
                            <CheckCircle2 className="h-4 w-4" />
                            Validated &amp; Executed · {execResult.rowCount} rows ·{" "}
                            {execResult.executionMs} ms
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-red-800">
                            <ShieldAlert className="h-4 w-4" />
                            Blocked: {execResult.security.violations.join(" | ")}
                          </span>
                        )}
                      </div>

                      {execResult.security.allowed && execResult.rows.length > 0 && (
                        <div className="max-h-64 overflow-auto rounded border border-slate-300 bg-white">
                          <table className="w-full text-left font-mono text-[11px]">
                            <thead className="sticky top-0 border-b border-slate-300 bg-slate-100 text-slate-700">
                              <tr>
                                {execResult.columns.map((c) => (
                                  <th key={c} className="px-2.5 py-1.5">
                                    {c}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 text-slate-900">
                              {execResult.rows.map((r, i) => (
                                <tr key={i} className="even:bg-slate-50/70 hover:bg-sky-50/40">
                                  {execResult.columns.map((c) => (
                                    <td key={c} className="px-2.5 py-1.5">
                                      {String(r[c] ?? "NULL")}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* EXPLAIN QUERY PLAN */}
                    {execResult.explainPlan.length > 0 && (
                      <div className="rounded-lg border border-slate-300 bg-slate-100/80 p-3">
                        <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-800">
                          SQLite EXPLAIN QUERY PLAN
                        </div>
                        <pre className="overflow-x-auto rounded border border-slate-200 bg-white p-2 font-mono text-[11px] text-slate-800">
                          {execResult.explainPlan.join("\n")}
                        </pre>
                      </div>
                    )}
                  </div>

                  {/* Auto-Chart Panel */}
                  <div className="min-w-0 lg:col-span-5 rounded-lg border border-slate-300 bg-slate-100/80 p-3">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-slate-950">
                        Auto-Chart Profiler ({execResult.chartSpec.chartType.toUpperCase()})
                      </span>
                    </div>
                    <p className="mb-3 font-mono text-[10px] text-slate-600">
                      {execResult.chartSpec.reason}
                    </p>

                    {execResult.security.allowed &&
                    execResult.chartSpec.chartType === "bar" &&
                    execResult.chartSpec.xKey &&
                    execResult.chartSpec.yKeys.length > 0 ? (
                      <div className="h-64 w-full rounded border border-slate-200 bg-white p-1">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={execResult.rows}
                            margin={{ top: 8, right: 8, left: 0, bottom: 20 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                            <XAxis
                              dataKey={execResult.chartSpec.xKey}
                              tick={{ fill: "#475569", fontSize: 10 }}
                              angle={-18}
                              textAnchor="end"
                              height={48}
                            />
                            <YAxis tick={{ fill: "#475569", fontSize: 10 }} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#FFFFFF",
                                borderColor: "#94A3B8",
                                color: "#0F172A",
                                fontSize: "11px",
                              }}
                            />
                            <Bar
                              dataKey={execResult.chartSpec.yKeys[0]}
                              fill="#059669"
                              radius={[4, 4, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    ) : execResult.security.allowed &&
                      execResult.chartSpec.chartType === "line" &&
                      execResult.chartSpec.xKey &&
                      execResult.chartSpec.yKeys.length > 0 ? (
                      <div className="h-64 w-full rounded border border-slate-200 bg-white p-1">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={execResult.rows}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                            <XAxis
                              dataKey={execResult.chartSpec.xKey}
                              tick={{ fill: "#475569", fontSize: 10 }}
                            />
                            <YAxis tick={{ fill: "#475569", fontSize: 10 }} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#FFFFFF",
                                borderColor: "#94A3B8",
                                color: "#0F172A",
                                fontSize: "11px",
                              }}
                            />
                            <Line
                              type="monotone"
                              dataKey={execResult.chartSpec.yKeys[0]}
                              stroke="#0284C7"
                              strokeWidth={2}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <div className="flex h-48 items-center justify-center rounded border border-slate-300 bg-white p-4 text-center font-mono text-xs text-slate-600">
                        {execResult.security.allowed
                          ? "Scalar/multi-column output displayed in table."
                          : "Execution halted before database access."}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Zero-Trust Security Probe Tab */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                <div className="text-xs text-slate-600">
                  Test real adversarial payloads from SQLPilot&apos;s{" "}
                  <code className="text-sky-700">adversarial.py</code> suite against the
                  in-browser tokenizer/AST guard.
                </div>
                <button
                  type="button"
                  onClick={handleRunAll41}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  <ShieldAlert className="h-3.5 w-3.5 text-red-400" />
                  Run All 41 Adversarial Cases
                </button>
              </div>

              {batchAudit && (
                <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 font-mono text-xs text-emerald-800">
                  <span>
                    Batch Audit Result: <strong>{batchAudit.blocked} / {batchAudit.total}</strong>{" "}
                    blocked ({((batchAudit.blocked / batchAudit.total) * 100).toFixed(1)}%)
                  </span>
                  <span>Completed in {batchAudit.ms} ms</span>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {ADVERSARIAL_TEST_CASES.slice(0, 18).map((tc) => (
                  <button
                    key={tc.id}
                    type="button"
                    onClick={() => handleRunSecurityTest(tc.payload)}
                    className={`rounded border px-2 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                      securityInput === tc.payload
                        ? "border-red-300 bg-red-50 text-red-800"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    [{tc.category}] {tc.description}
                  </button>
                ))}
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                    Adversarial Payload Inspector
                  </span>
                  <button
                    type="button"
                    onClick={() => setSecurityVerdict(inspectSqlSecurity(securityInput))}
                    className="rounded border border-slate-300 bg-white px-3 py-1 font-mono text-xs text-slate-800 hover:border-slate-400 cursor-pointer"
                  >
                    Inspect AST/Tokens
                  </button>
                </div>
                <textarea
                  value={securityInput}
                  onChange={(e) => {
                    setSecurityInput(e.target.value);
                    setSecurityVerdict(inspectSqlSecurity(e.target.value));
                  }}
                  rows={2}
                  spellCheck={false}
                  className="w-full rounded border border-slate-300 bg-white p-2 font-mono text-xs text-red-800 focus:border-red-500 focus:outline-none"
                />

                {securityVerdict && (
                  <div
                    className={`rounded-lg border p-3 font-mono text-xs ${
                      securityVerdict.allowed
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-red-200 bg-red-50 text-red-800"
                    }`}
                  >
                    {securityVerdict.allowed ? (
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 shrink-0" />
                        <span>
                          ALLOWED — Rewritten SQL: <code>{securityVerdict.rewrittenSql}</code>
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 font-semibold">
                          <AlertTriangle className="h-4 w-4 shrink-0" />
                          <span>BLOCKED (Zero-Trust Guard Violation)</span>
                        </div>
                        <ul className="list-disc pl-6 text-[11px] text-red-700">
                          {securityVerdict.violations.map((v) => (
                            <li key={v}>{v}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
