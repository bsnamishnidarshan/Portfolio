"use client";

import { useEffect, useState } from "react";
import { Camera, Maximize2, Monitor, X } from "lucide-react";
import type { ScreenshotSpec } from "@/data/projects";

interface ScreenshotCarouselProps {
  projectName: string;
  screenshots: ScreenshotSpec[];
}

export function ScreenshotCarousel({ projectName, screenshots }: ScreenshotCarouselProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [brokenFiles, setBrokenFiles] = useState<Record<string, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const current = screenshots[activeIdx] ?? screenshots[0];
  const isMissing = current ? Boolean(brokenFiles[current.file]) : true;

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen]);

  return (
    <div className="rounded-xl border border-slate-300 bg-white p-3 shadow-sm sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {screenshots.map((shot, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={shot.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border border-slate-900 bg-slate-900 text-white"
                    : "border border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200/70 hover:text-slate-950"
                }`}
              >
                {shot.title}
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[11px] text-slate-600">{current.route}</span>
      </div>

      <div className="relative overflow-hidden rounded-lg border border-slate-300 bg-slate-100">
        {!isMissing ? (
          <div className="group relative aspect-[16/10] w-full">
            <img
              src={current.file}
              alt={`${projectName} — ${current.title}`}
              onError={() =>
                setBrokenFiles((prev) => ({ ...prev, [current.file]: true }))
              }
              onClick={() => setLightboxOpen(true)}
              className="h-full w-full object-cover object-top cursor-zoom-in transition-transform duration-300 group-hover:scale-[1.01]"
            />
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white/95 px-2.5 py-1 text-xs font-medium text-slate-800 shadow-sm backdrop-blur-sm hover:border-slate-300 hover:text-slate-950 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5 text-sky-700" />
              Zoom 1440×900
            </button>
          </div>
        ) : (
          <div className="flex aspect-[16/10] w-full flex-col justify-between p-5 bg-slate-50 bg-telemetry-grid">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-[11px] text-sky-800">
                <Monitor className="h-3.5 w-3.5" />
                {projectName} · {current.route}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-600">
                <Camera className="h-3.5 w-3.5" />
                Capture Pending
              </span>
            </div>

            <div className="space-y-2">
              <h4 className="text-base font-semibold text-slate-900">{current.title}</h4>
              <p className="text-xs leading-relaxed text-slate-600">{current.caption}</p>
              <ul className="grid gap-1.5 pt-1 sm:grid-cols-2">
                {current.highlights.map((item) => (
                  <li
                    key={item}
                    className="rounded border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-700"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="font-mono text-[11px] text-slate-500">
              Run <code className="text-emerald-700">npm run capture</code> with sibling
              app running to populate <code className="text-sky-700">{current.file}</code>
            </div>
          </div>
        )}
      </div>

      <p className="mt-2.5 text-xs text-slate-600">{current.caption}</p>

      {lightboxOpen && !isMissing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900">{projectName}</span>
                <span className="text-slate-400">/</span>
                <span className="text-sm text-emerald-700">{current.title}</span>
                <span className="font-mono text-xs text-slate-500">({current.route})</span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                aria-label="Close lightbox"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[82vh] overflow-auto bg-slate-100 p-2">
              <img
                src={current.file}
                alt={`${projectName} — ${current.title}`}
                className="mx-auto w-full rounded"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
