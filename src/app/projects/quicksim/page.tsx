import Link from "next/link";
import { ArrowLeft, Github, Layers } from "lucide-react";
import { BenchmarkCharts } from "@/components/BenchmarkCharts";
import { InteractiveArchDiagram } from "@/components/InteractiveArchDiagram";
import { QuickSimLiveDemo } from "@/components/QuickSimLiveDemo";
import { ScreenshotCarousel } from "@/components/ScreenshotCarousel";
import { QUICKSIM_META } from "@/data/projects";
import syncedMetrics from "@/data/synced_metrics.json";

export default function QuickSimPage() {
  const interactiveLocust = syncedMetrics.quicksim.locustInteractive;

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
            href={QUICKSIM_META.repoUrl}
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
          <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
            CASE STUDY &amp; LIVE ENGINE
          </span>
          <span className="font-mono text-xs text-slate-500 break-all">
            MLflow Run {syncedMetrics.quicksim.training.mlflow_run_id}
          </span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          {QUICKSIM_META.name}
        </h1>
        <p className="max-w-4xl text-sm leading-relaxed text-slate-600">
          {QUICKSIM_META.problem}
        </p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICKSIM_META.metrics.map((m) => (
            <div
              key={m.label}
              className="rounded-xl border border-slate-300 border-l-2 border-l-emerald-600 bg-white p-3.5 shadow-sm"
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                {m.label}
              </div>
              <div className="mt-1 font-mono text-base font-bold text-emerald-800">
                {m.value}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">{m.detail}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Full Interactive Simulator */}
      <QuickSimLiveDemo />

      {/* Architecture + Screenshots */}
      <InteractiveArchDiagram
        title="QuickSim Distributed Simulation & Optimization Pipeline"
        nodes={QUICKSIM_META.archNodes}
        edges={QUICKSIM_META.archEdges}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <ScreenshotCarousel
            projectName={QUICKSIM_META.name}
            screenshots={QUICKSIM_META.screenshots}
          />
        </div>

        <div className="min-w-0 lg:col-span-5 rounded-xl border border-slate-300 bg-white p-4 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <Layers className="h-4 w-4 text-sky-700" />
            <h3 className="text-sm font-semibold text-slate-950">
              Locust Interactive Load Profile ({interactiveLocust.aggregated.rps} RPS, 0 Failures)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead className="border-b border-slate-300 bg-slate-100 text-slate-700">
                <tr>
                  <th className="py-1.5 px-2">Endpoint</th>
                  <th className="py-1.5 px-2">Reqs</th>
                  <th className="py-1.5 px-2">p50</th>
                  <th className="py-1.5 px-2">p95</th>
                  <th className="py-1.5 px-2">RPS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-900">
                {interactiveLocust.endpoints.map((ep) => (
                  <tr key={ep.name} className="even:bg-slate-50/70">
                    <td className="py-1.5 px-2 font-medium text-sky-800">
                      {ep.type} {ep.name}
                    </td>
                    <td className="py-1.5 px-2">{ep.requestCount}</td>
                    <td className="py-1.5 px-2 font-semibold text-emerald-800">{ep.p50Ms}ms</td>
                    <td className="py-1.5 px-2">{ep.p95Ms}ms</td>
                    <td className="py-1.5 px-2">{ep.rps}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* QuickSim Benchmark Charts */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Verified QuickSim Benchmark &amp; Calibration Metrics
        </h2>
        <BenchmarkCharts scope="quicksim" />
      </section>
    </div>
  );
}
