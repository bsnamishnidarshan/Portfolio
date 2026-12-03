import { Cpu, CheckCircle2, Gauge } from "lucide-react";
import { AUTONOMOUS_FORMULA_AC_META } from "@/data/projects";

export function SecondaryProjectCard() {
  return (
    <section className="rounded-xl border border-slate-300 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-sky-700">
              <Gauge className="h-4 w-4" />
            </span>
            <h3 className="font-mono text-base font-semibold text-slate-950">
              {AUTONOMOUS_FORMULA_AC_META.name}
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-800">
              <Cpu className="h-3 w-3 text-emerald-700" />
              {AUTONOMOUS_FORMULA_AC_META.status}
            </span>
          </div>

          <p className="text-sm text-slate-700">{AUTONOMOUS_FORMULA_AC_META.subtitle}</p>

          <div className="grid gap-1.5 pt-1 sm:grid-cols-2">
            {AUTONOMOUS_FORMULA_AC_META.highlights.map((item) => (
              <div
                key={item}
                className="flex items-start gap-1.5 text-xs text-slate-700"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 lg:max-w-xs lg:justify-end">
          {AUTONOMOUS_FORMULA_AC_META.stack.map((tech) => (
            <span
              key={tech}
              className="rounded border border-slate-300 bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-800"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
