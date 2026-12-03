import Link from "next/link";
import { ArrowLeft, Github, ShieldCheck } from "lucide-react";
import { BenchmarkCharts } from "@/components/BenchmarkCharts";
import { InteractiveArchDiagram } from "@/components/InteractiveArchDiagram";
import { ScreenshotCarousel } from "@/components/ScreenshotCarousel";
import { SQLPilotLiveDemo } from "@/components/SQLPilotLiveDemo";
import { SQLPILOT_META } from "@/data/projects";
import syncedMetrics from "@/data/synced_metrics.json";

export default function SQLPilotPage() {
  const spLocust = syncedMetrics.sqlpilot.locust;

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Portfolio
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/demos"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
          >
            Split-Screen Playground
          </Link>
          <a
            href={SQLPILOT_META.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300"
          >
            <Github className="h-3.5 w-3.5 text-slate-500" />
            GitHub
          </a>
        </div>
      </div>

      {/* Case Study Header */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-800">
            CASE STUDY &amp; LIVE SANDBOX
          </span>
          <span className="font-mono text-xs text-slate-500">
            Eval Model: {syncedMetrics.sqlpilot.eval.model} ({syncedMetrics.sqlpilot.eval.provider})
          </span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          {SQLPILOT_META.name}
        </h1>
        <p className="max-w-4xl text-sm leading-relaxed text-slate-600">
          {SQLPILOT_META.problem}
        </p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SQLPILOT_META.metrics.map((m) => (
            <div
              key={m.label}
              className="rounded-xl border border-slate-300 border-l-2 border-l-sky-600 bg-white p-3.5 shadow-sm"
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                {m.label}
              </div>
              <div className="mt-1 font-mono text-base font-bold text-sky-800">
                {m.value}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">{m.detail}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Full Interactive SQL & Security Sandbox */}
      <SQLPilotLiveDemo />

      {/* Architecture */}
      <InteractiveArchDiagram
        title="SQLPilot Schema-Aware NL2SQL & Zero-Trust AST Pipeline"
        nodes={SQLPILOT_META.archNodes}
        edges={SQLPILOT_META.archEdges}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <ScreenshotCarousel
            projectName={SQLPILOT_META.name}
            screenshots={SQLPILOT_META.screenshots}
          />
        </div>

        <div className="min-w-0 lg:col-span-5 rounded-xl border border-slate-300 bg-white p-4 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            <h3 className="text-sm font-semibold text-slate-950">
              Locust API Profile ({spLocust.aggregated.requestCount} Reqs, 0 Failures)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead className="border-b border-slate-300 bg-slate-100 text-slate-700">
                <tr>
                  <th className="py-1.5 px-2">Operation</th>
                  <th className="py-1.5 px-2">Reqs</th>
                  <th className="py-1.5 px-2">p50</th>
                  <th className="py-1.5 px-2">p95</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-900">
                {spLocust.endpoints.map((ep) => (
                  <tr key={ep.name} className="even:bg-slate-50/70">
                    <td className="py-1.5 px-2 font-medium text-sky-800">{ep.name}</td>
                    <td className="py-1.5 px-2">{ep.requestCount}</td>
                    <td className="py-1.5 px-2 font-semibold text-emerald-800">{ep.p50Ms}ms</td>
                    <td className="py-1.5 px-2">{ep.p95Ms}ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="font-mono text-[11px] text-slate-600">
            Pipeline semantic cache hit p50:{" "}
            <span className="font-semibold text-emerald-800">
              {syncedMetrics.sqlpilot.eval.cacheHitP50Ms} ms
            </span>{" "}
            vs uncached local 3B LLM p50:{" "}
            <span className="font-semibold text-slate-900">
              {syncedMetrics.sqlpilot.eval.latencyP50Ms} ms
            </span>
          </p>
        </div>
      </div>

      {/* SQLPilot Benchmark Charts */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Verified SQLPilot Accuracy, Lift &amp; Failure Taxonomy
        </h2>
        <BenchmarkCharts scope="sqlpilot" />
      </section>
    </div>
  );
}
