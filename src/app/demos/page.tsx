"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Columns2, Cpu, Database } from "lucide-react";
import { QuickSimLiveDemo } from "@/components/QuickSimLiveDemo";
import { SQLPilotLiveDemo } from "@/components/SQLPilotLiveDemo";

export default function DemosLauncherPage() {
  const [layoutMode, setLayoutMode] = useState<"split" | "quicksim" | "sqlpilot">("split");

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1 font-mono text-xs text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Portfolio
            </Link>
            <span className="text-slate-300">/</span>
            <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
              Unified Live Playground Launcher
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Runs 100% standalone in-browser via Web Workers + sql.js WASM (and auto-connects when local FastAPI backends are available).
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setLayoutMode("split")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
              layoutMode === "split"
                ? "border border-slate-900 bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            Split-Screen
          </button>
          <button
            type="button"
            onClick={() => setLayoutMode("quicksim")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
              layoutMode === "quicksim"
                ? "border border-slate-900 bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Cpu className="h-3.5 w-3.5 text-emerald-600" />
            QuickSim Only
          </button>
          <button
            type="button"
            onClick={() => setLayoutMode("sqlpilot")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
              layoutMode === "sqlpilot"
                ? "border border-slate-900 bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Database className="h-3.5 w-3.5 text-sky-600" />
            SQLPilot Only
          </button>
        </div>
      </div>

      <div
        className={`grid gap-6 ${
          layoutMode === "split" ? "xl:grid-cols-2" : "grid-cols-1"
        }`}
      >
        {(layoutMode === "split" || layoutMode === "quicksim") && (
          <div className="min-w-0 space-y-2">
            <QuickSimLiveDemo />
          </div>
        )}
        {(layoutMode === "split" || layoutMode === "sqlpilot") && (
          <div className="min-w-0 space-y-2">
            <SQLPilotLiveDemo />
          </div>
        )}
      </div>
    </div>
  );
}
