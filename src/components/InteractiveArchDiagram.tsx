"use client";

import { useState } from "react";
import { Activity, Cpu, Layers } from "lucide-react";
import type { ArchEdge, ArchNode } from "@/data/projects";

const LAYER_STYLES: Record<
  ArchNode["layer"],
  { border: string; badge: string; dot: string; fill: string }
> = {
  client: {
    border: "#0284C7",
    badge: "bg-sky-50 text-sky-800 border-sky-200",
    dot: "#0284C7",
    fill: "#F0F9FF",
  },
  api: {
    border: "#059669",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dot: "#059669",
    fill: "#ECFDF5",
  },
  queue: {
    border: "#475569",
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    dot: "#64748B",
    fill: "#F8FAFC",
  },
  compute: {
    border: "#059669",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dot: "#059669",
    fill: "#ECFDF5",
  },
  ml: {
    border: "#0284C7",
    badge: "bg-sky-50 text-sky-800 border-sky-200",
    dot: "#0284C7",
    fill: "#F0F9FF",
  },
  opt: {
    border: "#059669",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dot: "#059669",
    fill: "#ECFDF5",
  },
  storage: {
    border: "#475569",
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    dot: "#64748B",
    fill: "#F8FAFC",
  },
  security: {
    border: "#0284C7",
    badge: "bg-slate-100 text-slate-800 border-slate-300",
    dot: "#0F172A",
    fill: "#F8FAFC",
  },
};

interface InteractiveArchDiagramProps {
  title: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
}

export function InteractiveArchDiagram({ title, nodes, edges }: InteractiveArchDiagramProps) {
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? "");
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeId = hoveredId ?? selectedId;
  const activeNode = nodes.find((n) => n.id === activeId) ?? nodes[0];
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-sky-700" />
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        </div>
        <span className="font-mono text-[11px] text-slate-600">
          Click or hover any node to inspect data flow &amp; verified latency
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8 overflow-x-auto rounded-lg border border-slate-300 bg-slate-100/90 p-2">
          <svg
            viewBox="0 0 800 320"
            className="w-full min-w-[580px] h-auto select-none"
            role="img"
            aria-label={title}
          >
            <defs>
              <marker
                id="arch-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
              </marker>
              <marker
                id="arch-arrow-active"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
              </marker>
            </defs>

            {edges.map((edge, idx) => {
              const from = nodeMap.get(edge.from);
              const to = nodeMap.get(edge.to);
              if (!from || !to) return null;

              const fx = from.x + from.width / 2;
              const fy = from.y + from.height / 2;
              const tx = to.x + to.width / 2;
              const ty = to.y + to.height / 2;

              const dx = tx - fx;
              const dy = ty - fy;
              const sx =
                Math.abs(dx) > Math.abs(dy)
                  ? dx > 0
                    ? from.x + from.width
                    : from.x
                  : fx;
              const sy =
                Math.abs(dx) > Math.abs(dy)
                  ? fy
                  : dy > 0
                    ? from.y + from.height
                    : from.y;
              const ex =
                Math.abs(dx) > Math.abs(dy)
                  ? dx > 0
                    ? to.x
                    : to.x + to.width
                  : tx;
              const ey =
                Math.abs(dx) > Math.abs(dy)
                  ? ty
                  : dy > 0
                    ? to.y
                    : to.y + to.height;

              const isConnected = edge.from === activeId || edge.to === activeId;
              const midX = (sx + ex) / 2;
              const midY = (sy + ey) / 2 - 6;

              return (
                <g key={`${edge.from}-${edge.to}-${idx}`}>
                  <line
                    x1={sx}
                    y1={sy}
                    x2={ex}
                    y2={ey}
                    stroke={isConnected ? "#059669" : "#94A3B8"}
                    strokeWidth={isConnected ? 2.2 : 1.4}
                    strokeDasharray={edge.dashed ? "5 4" : undefined}
                    markerEnd={
                      isConnected ? "url(#arch-arrow-active)" : "url(#arch-arrow)"
                    }
                  />
                  <rect
                    x={midX - edge.label.length * 3.1 - 4}
                    y={midY - 8}
                    width={edge.label.length * 6.2 + 8}
                    height={14}
                    rx={3}
                    fill="#F1F5F9"
                    fillOpacity={0.98}
                  />
                  <text
                    x={midX}
                    y={midY + 2}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontFamily="monospace"
                    fill={isConnected ? "#047857" : "#334155"}
                  >
                    {edge.label}
                  </text>
                </g>
              );
            })}

            {nodes.map((node) => {
              const style = LAYER_STYLES[node.layer];
              const isActive = node.id === activeId;
              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.width}
                    height={node.height}
                    rx={10}
                    fill={isActive ? style.fill : "#FFFFFF"}
                    stroke={isActive ? style.border : "#94A3B8"}
                    strokeWidth={isActive ? 2.2 : 1.4}
                  />
                  <circle cx={node.x + 14} cy={node.y + 18} r={4} fill={style.dot} />
                  <text
                    x={node.x + 24}
                    y={node.y + 22}
                    fontSize="11.5"
                    fontWeight="600"
                    fill="#0F172A"
                  >
                    {node.label}
                  </text>
                  <text
                    x={node.x + 12}
                    y={node.y + 41}
                    fontSize="9.5"
                    fontFamily="monospace"
                    fill="#475569"
                  >
                    {node.sublabel}
                  </text>
                  <text
                    x={node.x + 12}
                    y={node.y + 60}
                    fontSize="9.5"
                    fontFamily="monospace"
                    fontWeight="600"
                    fill={isActive ? "#047857" : "#0369A1"}
                  >
                    {node.measuredMetrics[0] ?? ""}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {activeNode && (
          <div className="min-w-0 lg:col-span-4 flex flex-col justify-between rounded-lg border border-slate-300 bg-slate-100/70 p-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={`inline-block rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${LAYER_STYLES[activeNode.layer].badge}`}
                  >
                    {activeNode.layer}
                  </span>
                  <h4 className="mt-1.5 text-base font-semibold text-slate-950">
                    {activeNode.label}
                  </h4>
                  <p className="font-mono text-xs text-slate-600">{activeNode.sublabel}</p>
                </div>
                <Cpu className="h-4 w-4 shrink-0 text-slate-500" />
              </div>

              <p className="text-xs leading-relaxed text-slate-700">{activeNode.role}</p>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                  <Activity className="h-3.5 w-3.5" />
                  Measured Telemetry
                </div>
                <ul className="space-y-1">
                  {activeNode.measuredMetrics.map((m) => (
                    <li
                      key={m}
                      className="rounded border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs font-medium text-slate-900"
                    >
                      {m}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-300 pt-3">
              <div className="flex flex-wrap gap-1.5">
                {activeNode.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-slate-800"
                  >
                    {tech}
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-slate-600">{activeNode.notes}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
