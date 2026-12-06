import Link from "next/link";
import { ArrowRight, BarChart3, Github, Mail, Play } from "lucide-react";
import { BenchmarkCharts } from "@/components/BenchmarkCharts";
import { HeroHeader } from "@/components/HeroHeader";
import { InteractiveArchDiagram } from "@/components/InteractiveArchDiagram";
import { QuickSimLiveDemo } from "@/components/QuickSimLiveDemo";
import { ScreenshotCarousel } from "@/components/ScreenshotCarousel";
import { SecondaryProjectCard } from "@/components/SecondaryProjectCard";
import { SQLPilotLiveDemo } from "@/components/SQLPilotLiveDemo";
import { AUTHOR_PROFILE, QUICKSIM_META, SQLPILOT_META } from "@/data/projects";
import syncedMetrics from "@/data/synced_metrics.json";

const STACK_GROUPS = [
  {
    label: "Systems & Compute",
    items: [
      "Python 3.12",
      "Numba @njit",
      "SciPy HiGHS MILP",
      "acados / CasADi / IPOPT",
      "PyArrow",
      "Web Workers",
      "sql.js WASM",
    ],
  },
  {
    label: "Backend & Data",
    items: [
      "FastAPI (REST/WS/SSE)",
      "Redis Streams & Cache",
      "PostgreSQL",
      "SQLite FTS5",
      "sqlglot AST",
      "SQLAlchemy & Alembic",
      "Docker & Prometheus",
      "Locust",
    ],
  },
  {
    label: "ML & Calibration",
    items: [
      "PyTorch Quantile NN",
      "LightGBM & Isotonic",
      "Sentence-Transformers",
      "BM25 & Hybrid RAG",
      "SHAP & PSI/KS Drift",
      "MLflow",
    ],
  },
  {
    label: "Frontend & Testing",
    items: [
      "Next.js 15",
      "React 19",
      "TypeScript",
      "Tailwind CSS",
      "Recharts & Leaflet",
      "GitHub Actions CI/CD",
      "Vitest & pytest",
      "ruff, mypy & ESLint",
    ],
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <HeroHeader />

      <div id="projects" className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6">
        {/* FLAGSHIP #1: QUICKSIM */}
        <section className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            <div className="min-w-0 lg:col-span-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-900">
                  FLAGSHIP SYSTEM #01
                </span>
                <span className="font-mono text-xs font-medium text-slate-600">
                  Monte Carlo · ML Surrogate · MILP
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  {QUICKSIM_META.name}
                </h2>
                <p className="mt-1 text-sm font-semibold text-sky-800">
                  {QUICKSIM_META.tagline}
                </p>
              </div>

              <p className="text-sm leading-relaxed text-slate-700">
                {QUICKSIM_META.problem}
              </p>

              {/* 4 Crisp Metric Badges */}
              <div className="grid grid-cols-2 gap-2.5">
                {QUICKSIM_META.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-lg border border-slate-300 border-l-2 border-l-emerald-600 bg-white p-3 shadow-sm"
                  >
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                      {m.label}
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-emerald-800">
                      {m.value}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">{m.detail}</div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICKSIM_META.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-800"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  href={QUICKSIM_META.demoRoute}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
                >
                  <Play className="h-3.5 w-3.5 text-emerald-400" />
                  Launch Live Demo
                </Link>
                <a
                  href={QUICKSIM_META.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs hover:border-slate-400 hover:bg-slate-100 transition-colors"
                >
                  <Github className="h-3.5 w-3.5 text-slate-600" />
                  GitHub Repo
                </a>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <ScreenshotCarousel
                projectName={QUICKSIM_META.name}
                screenshots={QUICKSIM_META.screenshots}
              />
            </div>
          </div>

          <InteractiveArchDiagram
            title="QuickSim System Architecture (Click Nodes for Latency & Stack)"
            nodes={QUICKSIM_META.archNodes}
            edges={QUICKSIM_META.archEdges}
          />

          <QuickSimLiveDemo compact />
        </section>

        <div className="border-t border-slate-300" />

        {/* FLAGSHIP #2: SQLPILOT */}
        <section className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            <div className="min-w-0 lg:col-span-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-sky-300 bg-sky-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-900">
                  FLAGSHIP SYSTEM #02
                </span>
                <span className="font-mono text-xs font-medium text-slate-600">
                  NL2SQL · Zero-Trust AST · Semantic Cache
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  {SQLPILOT_META.name}
                </h2>
                <p className="mt-1 text-sm font-semibold text-emerald-800">
                  {SQLPILOT_META.tagline}
                </p>
              </div>

              <p className="text-sm leading-relaxed text-slate-700">
                {SQLPILOT_META.problem}
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                {SQLPILOT_META.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-lg border border-slate-300 border-l-2 border-l-sky-600 bg-white p-3 shadow-sm"
                  >
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                      {m.label}
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-sky-800">
                      {m.value}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">{m.detail}</div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SQLPILOT_META.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-800"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  href={SQLPILOT_META.demoRoute}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
                >
                  <Play className="h-3.5 w-3.5 text-sky-400" />
                  Launch Live Sandbox
                </Link>
                <a
                  href={SQLPILOT_META.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs hover:border-slate-400 hover:bg-slate-100 transition-colors"
                >
                  <Github className="h-3.5 w-3.5 text-slate-600" />
                  GitHub Repo
                </a>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <ScreenshotCarousel
                projectName={SQLPILOT_META.name}
                screenshots={SQLPILOT_META.screenshots}
              />
            </div>
          </div>

          <InteractiveArchDiagram
            title="SQLPilot Pipeline Architecture (Click Nodes for Stage Metrics)"
            nodes={SQLPILOT_META.archNodes}
            edges={SQLPILOT_META.archEdges}
          />

          <SQLPilotLiveDemo compact />
        </section>

        <div className="border-t border-slate-300" />

        {/* VERIFIED BENCHMARKS */}
        <section id="benchmarks" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-emerald-700" />
              <h2 className="text-xl font-bold text-slate-950">
                Verified Artifact Benchmarks
              </h2>
            </div>
            <span className="font-mono text-[11px] text-slate-600">
              Synced directly from sibling repo JSON/CSV artifacts (
              {syncedMetrics.syncedAt.slice(0, 10)})
            </span>
          </div>

          <BenchmarkCharts scope="all" />
        </section>

        {/* R&D IN-PROGRESS CARD */}
        <SecondaryProjectCard />

        {/* MINIMAL STACK & CONTACT FOOTER */}
        <footer
          id="contact"
          className="rounded-xl border border-slate-300 bg-white p-5 shadow-sm space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STACK_GROUPS.map((grp) => (
              <div key={grp.label} className="space-y-2">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  {grp.label}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {grp.items.map((item) => (
                    <span
                      key={item}
                      className="rounded border border-slate-300 bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-800"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-xs text-slate-600">
            <div>
              <span className="font-semibold text-slate-900">{AUTHOR_PROFILE.name}</span> ·{" "}
              {AUTHOR_PROFILE.degree} · {AUTHOR_PROFILE.location}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${AUTHOR_PROFILE.email}`}
                className="inline-flex items-center gap-1 font-mono font-medium text-emerald-800 hover:text-emerald-900"
              >
                <Mail className="h-3.5 w-3.5" />
                {AUTHOR_PROFILE.email}
              </a>
              <Link
                href="/demos"
                className="inline-flex items-center gap-1 font-semibold text-sky-800 hover:text-sky-900"
              >
                Split-Screen Demos
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
