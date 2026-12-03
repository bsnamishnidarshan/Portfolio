"use client";

import { useState } from "react";
import { Check, Copy, FileText, Github, Linkedin, Mail, MapPin } from "lucide-react";
import { AUTHOR_PROFILE } from "@/data/projects";

export function HeroHeader() {
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(AUTHOR_PROFILE.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
  };

  return (
    <section className="border-b border-slate-300 bg-white bg-telemetry-grid">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                {AUTHOR_PROFILE.name}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-900">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                {AUTHOR_PROFILE.degree}
              </span>
            </div>

            <p className="text-sm text-slate-700">
              <span className="font-semibold text-slate-900">{AUTHOR_PROFILE.focus}</span>
              <span className="mx-2 text-slate-400">·</span>
              <span className="inline-flex items-center gap-1 text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-slate-500" />
                {AUTHOR_PROFILE.location}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <a
              href={AUTHOR_PROFILE.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium text-slate-800 shadow-xs hover:border-slate-400 hover:bg-slate-100 hover:text-slate-950 transition-colors"
            >
              <Github className="h-3.5 w-3.5 text-slate-600" />
              GitHub
            </a>
            <a
              href={AUTHOR_PROFILE.linkedin}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium text-slate-800 shadow-xs hover:border-sky-400 hover:bg-sky-50/60 hover:text-sky-900 transition-colors"
            >
              <Linkedin className="h-3.5 w-3.5 text-sky-700" />
              LinkedIn
            </a>
            <button
              type="button"
              onClick={copyEmail}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-slate-800 shadow-xs hover:border-emerald-400 hover:bg-emerald-50/60 hover:text-emerald-900 transition-colors cursor-pointer"
              title="Copy email address"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  Copied
                </>
              ) : (
                <>
                  <Mail className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span className="truncate max-w-[210px] sm:max-w-none">{AUTHOR_PROFILE.email}</span>
                  <Copy className="h-3 w-3 shrink-0 text-slate-500" />
                </>
              )}
            </button>
            <a
              href={AUTHOR_PROFILE.resumePath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900 bg-slate-900 px-3 py-2 font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
            >
              <FileText className="h-3.5 w-3.5" />
              Resume PDF
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
