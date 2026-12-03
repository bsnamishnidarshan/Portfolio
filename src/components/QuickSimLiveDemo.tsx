"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Cpu,
  Play,
  RefreshCw,
  Server,
  Sliders,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CITY_TOPOLOGIES, CityKey } from "@/data/city_topologies";
import { probeQuickSimApi } from "@/lib/liveApi";
import type {
  RebalancePlanResult,
  ShockProfile,
  SimulationRequest,
  SimulationResult,
  ZoneSimulationResult,
} from "@/lib/mcEngine";
import type { WorkerOutboundMessage } from "@/workers/mcWorker";

interface QuickSimLiveDemoProps {
  compact?: boolean;
}

function riskColor(prob: number): string {
  if (prob >= 0.5) return "#DC2626"; // red-600
  if (prob >= 0.3) return "#D97706"; // amber-600
  if (prob >= 0.15) return "#0284C7"; // sky-600
  return "#059669"; // emerald-600
}

function riskBadgeClass(prob: number): string {
  if (prob >= 0.5) return "border-red-200 bg-red-50 text-red-700";
  if (prob >= 0.3) return "border-amber-200 bg-amber-50 text-amber-800";
  if (prob >= 0.15) return "border-sky-200 bg-sky-50 text-sky-800";
  return "border-emerald-200 bg-emerald-50 text-emerald-800";
}

export function QuickSimLiveDemo({ compact = false }: QuickSimLiveDemoProps) {
  const [city, setCity] = useState<CityKey>("bengaluru");
  const [shockProfile, setShockProfile] = useState<ShockProfile>("cbd_hotspot");
  const [rainSeverity, setRainSeverity] = useState<number>(0.25);
  const [surgeMultiplier, setSurgeMultiplier] = useState<number>(1.35);
  const [riderDropout, setRiderDropout] = useState<number>(0.1);
  const [numPaths, setNumPaths] = useState<number>(compact ? 5000 : 10000);
  const [hourOfDay, setHourOfDay] = useState<number>(20);

  const [liveApiUrl, setLiveApiUrl] = useState<string | null>(null);
  const [liveApiReachable, setLiveApiReachable] = useState(false);

  const [running, setRunning] = useState(false);
  const [rebalancing, setRebalancing] = useState(false);
  const [progress, setProgress] = useState<{ completed: number; total: number } | null>(null);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [rebalancePlan, setRebalancePlan] = useState<RebalancePlanResult | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [workerError, setWorkerError] = useState<string | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(0);
  const autoRanRef = useRef(false);

  useEffect(() => {
    let active = true;
    probeQuickSimApi().then((res) => {
      if (!active) return;
      setLiveApiReachable(res.reachable);
      setLiveApiUrl(res.baseUrl);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const worker = new Worker(new URL("../workers/mcWorker.ts", import.meta.url));
    workerRef.current = worker;

    worker.onmessage = (ev: MessageEvent<WorkerOutboundMessage>) => {
      const msg = ev.data;
      if (msg.requestId !== reqIdRef.current) return;
      if (msg.type === "progress") {
        setProgress({ completed: msg.completed, total: msg.total });
      } else if (msg.type === "simulate_result") {
        setSimResult(msg.result);
        setRunning(false);
        setProgress(null);
      } else if (msg.type === "rebalance_result") {
        setRebalancePlan(msg.result);
        setSimResult(msg.result.afterSimulation);
        setRebalancing(false);
      } else if (msg.type === "error") {
        setWorkerError(msg.message);
        setRunning(false);
        setRebalancing(false);
      }
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const buildRequest = useCallback((): SimulationRequest => {
    return {
      city,
      numPaths: compact ? 5000 : numPaths,
      rainSeverity,
      surgeMultiplier,
      riderDropout,
      hourOfDay,
      slaThresholdMin: 15,
      seed: 42,
      shockProfile,
    };
  }, [city, compact, hourOfDay, numPaths, rainSeverity, riderDropout, shockProfile, surgeMultiplier]);

  const runWorkerSim = useCallback(() => {
    if (!workerRef.current) return;
    setWorkerError(null);
    setRebalancePlan(null);
    setRunning(true);
    setProgress({ completed: 0, total: compact ? 5000 : numPaths });
    reqIdRef.current += 1;
    workerRef.current.postMessage({
      type: "simulate",
      requestId: reqIdRef.current,
      payload: buildRequest(),
    });
  }, [buildRequest, compact, numPaths]);

  const runWorkerRebalance = useCallback(() => {
    if (!workerRef.current) return;
    setWorkerError(null);
    setRebalancing(true);
    reqIdRef.current += 1;
    workerRef.current.postMessage({
      type: "rebalance",
      requestId: reqIdRef.current,
      payload: {
        simulation: buildRequest(),
        maxMoves: 24,
      },
    });
  }, [buildRequest]);

  useEffect(() => {
    if (!autoRanRef.current && workerRef.current) {
      autoRanRef.current = true;
      runWorkerSim();
    }
  }, [runWorkerSim]);

  const topology = CITY_TOPOLOGIES[city];
  const displayZones: ZoneSimulationResult[] = useMemo(() => {
    if (simResult && simResult.city === city) return simResult.zones;
    return topology.zones.map((z) => ({
      zoneId: z.zoneId,
      zoneName: z.name,
      tier: z.tier,
      lat: z.lat,
      lon: z.lon,
      xKm: z.xKm,
      yKm: z.yKm,
      activeRiders: z.baseRiders,
      baseRiders: z.baseRiders,
      demandRate: z.baseDemandPerHr,
      breachProb: 0,
      etaP10: 0,
      etaP50: 0,
      etaP90: 0,
      etaP99: 0,
      etaMean: 0,
      var95: 0,
      riderUtilization: 0,
    }));
  }, [city, simResult, topology.zones]);

  const activeZone =
    displayZones.find((z) => z.zoneId === selectedZoneId) ?? displayZones[0];

  const spatialBounds = useMemo(() => {
    const xs = topology.zones.map((z) => z.xKm);
    const ys = topology.zones.map((z) => z.yKm);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    return {
      minX,
      spanX: Math.max(1, maxX - minX),
      minY,
      spanY: Math.max(1, maxY - minY),
    };
  }, [topology.zones]);

  const projectPoint = (xKm: number, yKm: number) => {
    const padX = 46;
    const padY = 34;
    const w = 440 - padX * 2;
    const h = 300 - padY * 2;
    const px = padX + ((xKm - spatialBounds.minX) / spatialBounds.spanX) * w;
    const py = 300 - padY - ((yKm - spatialBounds.minY) / spatialBounds.spanY) * h;
    return { px, py };
  };

  return (
    <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm sm:p-5">
      {/* Header + Honest Mode Badge */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-emerald-700" />
          <h3 className="text-sm font-semibold text-slate-950">
            {compact
              ? "Live Embedded Simulator (5,000-Path Web Worker)"
              : "QuickSim Interactive Monte Carlo & Fleet Rebalancer"}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
              Browser Sandbox Mode (Web Worker)
            </span>
          )}
        </div>
      </div>

      {/* Scenario Controls */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="rounded-lg border border-slate-300 bg-slate-100/80 p-2.5">
          <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-600">
            City Topology (16 Zones)
          </label>
          <select
            value={city}
            onChange={(e) => {
              setCity(e.target.value as CityKey);
              setSelectedZoneId(null);
            }}
            className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
          >
            <option value="bengaluru">Bengaluru (BLR)</option>
            <option value="chennai">Chennai (CHN)</option>
            <option value="mumbai">Mumbai (BOM)</option>
          </select>
        </div>

        <div className="rounded-lg border border-slate-300 bg-slate-100/80 p-2.5">
          <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-600">
            Shock Profile
          </label>
          <div className="grid grid-cols-2 gap-1">
            {(["cbd_hotspot", "uniform"] as const).map((prof) => (
              <button
                key={prof}
                type="button"
                onClick={() => setShockProfile(prof)}
                className={`rounded px-2 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                  shockProfile === prof
                    ? "border border-slate-900 bg-slate-900 text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:text-slate-950"
                }`}
              >
                {prof === "cbd_hotspot" ? "CBD Hotspot" : "Uniform"}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-300 bg-slate-100/80 p-2.5">
          <div className="mb-1 flex justify-between font-mono text-[10px] font-semibold text-slate-600">
            <span>RAIN SEVERITY</span>
            <span className="text-sky-800">{Math.round(rainSeverity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={rainSeverity}
            onChange={(e) => setRainSeverity(Number(e.target.value))}
            className="w-full accent-sky-700 cursor-pointer"
          />
        </div>

        <div className="rounded-lg border border-slate-300 bg-slate-100/80 p-2.5">
          <div className="mb-1 flex justify-between font-mono text-[10px] font-semibold text-slate-600">
            <span>DEMAND SURGE</span>
            <span className="text-emerald-800">{surgeMultiplier.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.8}
            max={2.5}
            step={0.05}
            value={surgeMultiplier}
            onChange={(e) => setSurgeMultiplier(Number(e.target.value))}
            className="w-full accent-emerald-700 cursor-pointer"
          />
        </div>

        {!compact && (
          <>
            <div className="rounded-lg border border-slate-300 bg-slate-100/80 p-2.5">
              <div className="mb-1 flex justify-between font-mono text-[10px] font-semibold text-slate-600">
                <span>RIDER DROPOUT</span>
                <span className="text-slate-900">{Math.round(riderDropout * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.4}
                step={0.02}
                value={riderDropout}
                onChange={(e) => setRiderDropout(Number(e.target.value))}
                className="w-full accent-slate-800 cursor-pointer"
              />
            </div>

            <div className="rounded-lg border border-slate-300 bg-slate-100/80 p-2.5">
              <div className="mb-1 flex justify-between font-mono text-[10px] font-semibold text-slate-600">
                <span>MC PATHS / HOUR</span>
                <span className="text-slate-900">
                  {numPaths.toLocaleString()} · {hourOfDay}:00
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={1000}
                  max={25000}
                  step={1000}
                  value={numPaths}
                  onChange={(e) => setNumPaths(Number(e.target.value))}
                  className="w-2/3 accent-slate-800 cursor-pointer"
                />
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={hourOfDay}
                  onChange={(e) =>
                    setHourOfDay(Math.max(0, Math.min(23, Number(e.target.value) || 0)))
                  }
                  className="w-1/3 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-900"
                  title="Hour of day (0-23)"
                />
              </div>
            </div>
          </>
        )}

        {compact && (
          <div className="sm:col-span-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={runWorkerSim}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {running ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5 text-emerald-400" />
              )}
              {running ? "Simulating 5k paths..." : "Run 5k-Path MC"}
            </button>
            <Link
              href="/projects/quicksim"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-50 transition-colors"
            >
              Full 25k + Rebalancer
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>

      {!compact && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={runWorkerSim}
              disabled={running || rebalancing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {running ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5 text-emerald-400" />
              )}
              {running
                ? `Running ${progress?.completed.toLocaleString() ?? 0}/${(progress?.total ?? numPaths).toLocaleString()}`
                : `Run ${numPaths.toLocaleString()} MC Paths`}
            </button>

            <button
              type="button"
              onClick={runWorkerRebalance}
              disabled={running || rebalancing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-emerald-400 hover:bg-emerald-50/40 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {rebalancing ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sliders className="h-3.5 w-3.5 text-emerald-700" />
              )}
              {rebalancing
                ? "Optimizing Fleet (CRN)..."
                : "One-Click Fleet Rebalancer (Max 24 Moves)"}
            </button>
          </div>

          {simResult && (
            <span className="font-mono text-xs text-slate-500">
              Simulated{" "}
              <span className="font-semibold text-slate-800">
                {simResult.totalOrdersSimulated.toLocaleString()}
              </span>{" "}
              orders in{" "}
              <span className="font-semibold text-emerald-700">{simResult.durationMs} ms</span>
            </span>
          )}
        </div>
      )}

      {workerError && (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 font-mono text-xs text-red-700">
          Worker Error: {workerError}
        </div>
      )}

      {/* Telemetry Summary KPIs */}
      {simResult && (
        <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <div className="rounded-lg border border-slate-300 bg-slate-100/70 p-3">
            <div className="font-mono text-[10px] font-semibold uppercase text-slate-600">
              City SLA Breach (&gt;15m)
            </div>
            <div
              className={`mt-1 font-mono text-lg font-bold ${
                simResult.cityBreachProb >= 0.4
                  ? "text-red-700"
                  : simResult.cityBreachProb >= 0.25
                    ? "text-amber-700"
                    : "text-emerald-700"
              }`}
            >
              {(simResult.cityBreachProb * 100).toFixed(2)}%
            </div>
          </div>
          <div className="rounded-lg border border-slate-300 bg-slate-100/70 p-3">
            <div className="font-mono text-[10px] font-semibold uppercase text-slate-600">
              Median ETA (P50)
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-slate-950">
              {simResult.cityEtaP50.toFixed(2)}m
            </div>
          </div>
          <div className="rounded-lg border border-slate-300 bg-slate-100/70 p-3">
            <div className="font-mono text-[10px] font-semibold uppercase text-slate-600">
              Tail ETA (P90)
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-sky-800">
              {simResult.cityEtaP90.toFixed(2)}m
            </div>
          </div>
          <div className="rounded-lg border border-slate-300 bg-slate-100/70 p-3">
            <div className="font-mono text-[10px] font-semibold uppercase text-slate-600">
              VaR 95% ETA
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-slate-900">
              {simResult.cityVar95.toFixed(2)}m
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-lg border border-slate-300 bg-slate-100/70 p-3">
            <div className="font-mono text-[10px] font-semibold uppercase text-slate-600">
              Orders Simulated
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-emerald-800">
              {(simResult.totalOrdersSimulated / 1000).toFixed(1)}k
            </div>
          </div>
        </div>
      )}

      {/* Rebalance Result Banner */}
      {rebalancePlan && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-700" />
              <span className="text-sm font-semibold text-slate-900">
                Fleet Rebalance Verified ({rebalancePlan.totalRidersMoved} riders relocated,{" "}
                {rebalancePlan.totalRidersConserved} fleet conserved)
              </span>
            </div>
            <span className="font-mono text-xs text-slate-700">
              {(rebalancePlan.beforeBreachProb * 100).toFixed(2)}% -&gt;{" "}
              {(rebalancePlan.afterBreachProb * 100).toFixed(2)}% (
              <strong className="text-emerald-800">-{rebalancePlan.slaReductionPct}%</strong> ·{" "}
              {rebalancePlan.ordersSavedPerHr} orders/hr saved)
            </span>
          </div>

          {rebalancePlan.moves.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {rebalancePlan.moves.slice(0, 8).map((mv) => (
                <span
                  key={`${mv.fromZoneId}-${mv.toZoneId}`}
                  className="rounded border border-emerald-200 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-700"
                >
                  {mv.fromZoneId} -&gt; {mv.toZoneId}:{" "}
                  <span className="font-semibold text-emerald-700">+{mv.ridersMoved}</span>{" "}
                  <span className="text-slate-400">({mv.travelTimeMin}m)</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Spatial Zone Grid / Map + ETA Distribution */}
      {compact ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
          {displayZones.map((z) => (
            <div
              key={z.zoneId}
              className="rounded-lg border border-slate-300 bg-slate-50 p-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold text-slate-800">
                  {z.zoneId}
                </span>
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: riskColor(z.breachProb) }}
                />
              </div>
              <div className="truncate text-[10px] text-slate-600" title={z.zoneName}>
                {z.zoneName}
              </div>
              <div className="mt-1 flex items-baseline justify-between font-mono text-[11px]">
                <span className="font-bold" style={{ color: riskColor(z.breachProb) }}>
                  {(z.breachProb * 100).toFixed(1)}%
                </span>
                <span className="text-slate-600">{z.etaP50.toFixed(1)}m</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Interactive 16-Zone Arterial Spatial Map */}
          <div className="min-w-0 lg:col-span-6 rounded-lg border border-slate-300 bg-slate-100/80 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-slate-900">
                {topology.name}
              </span>
              <span className="font-mono text-[10px] text-slate-600">
                Click zone hub to inspect
              </span>
            </div>

            <svg viewBox="0 0 440 300" className="w-full h-auto rounded border border-slate-200 bg-white">
              {topology.edges.map((edge) => {
                const a = topology.zones[edge.sourceIdx];
                const b = topology.zones[edge.targetIdx];
                const pa = projectPoint(a.xKm, a.yKm);
                const pb = projectPoint(b.xKm, b.yKm);
                return (
                  <line
                    key={`${edge.sourceId}-${edge.targetId}`}
                    x1={pa.px}
                    y1={pa.py}
                    x2={pb.px}
                    y2={pb.py}
                    stroke="#94A3B8"
                    strokeWidth={1.3}
                  />
                );
              })}

              {displayZones.map((z) => {
                const { px, py } = projectPoint(z.xKm, z.yKm);
                const isSel = activeZone?.zoneId === z.zoneId;
                const fill = riskColor(z.breachProb);
                return (
                  <g
                    key={z.zoneId}
                    onClick={() => setSelectedZoneId(z.zoneId)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={px}
                      cy={py}
                      r={isSel ? 13 : 10}
                      fill={fill}
                      fillOpacity={0.18}
                      stroke={fill}
                      strokeWidth={isSel ? 2.5 : 1.6}
                    />
                    <circle cx={px} cy={py} r={4} fill={fill} />
                    <text
                      x={px}
                      y={py - 14}
                      textAnchor="middle"
                      fontSize="9"
                      fontFamily="monospace"
                      fontWeight="600"
                      fill="#1E293B"
                    >
                      {z.zoneId}
                    </text>
                  </g>
                );
              })}
            </svg>

            {activeZone && (
              <div className="mt-2 rounded-lg border border-slate-300 bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-sky-800">
                      {activeZone.zoneId}
                    </span>{" "}
                    <span className="text-sm font-semibold text-slate-950">
                      {activeZone.zoneName}
                    </span>
                    <span className="ml-2 rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700">
                      {activeZone.tier}
                    </span>
                  </div>
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-xs font-semibold ${riskBadgeClass(activeZone.breachProb)}`}
                  >
                    {(activeZone.breachProb * 100).toFixed(1)}% breach
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2 font-mono text-[11px] text-slate-700">
                  <div>
                    Riders: <span className="font-semibold text-slate-950">{activeZone.activeRiders}</span>
                  </div>
                  <div>
                    Demand: <span className="font-semibold text-slate-950">{activeZone.demandRate}/hr</span>
                  </div>
                  <div>
                    P50/P90:{" "}
                    <span className="font-semibold text-emerald-800">
                      {activeZone.etaP50.toFixed(1)}/{activeZone.etaP90.toFixed(1)}m
                    </span>
                  </div>
                  <div>
                    Util:{" "}
                    <span className="font-semibold text-sky-800">
                      {(activeZone.riderUtilization * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ETA Distribution Chart + Rebalance Zone Diff */}
          <div className="min-w-0 lg:col-span-6 flex flex-col gap-3">
            <div className="rounded-lg border border-slate-300 bg-slate-100/80 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-slate-900">
                  Order-Level ETA Distribution (15m SLA Threshold)
                </span>
                <span className="font-mono text-[10px] text-slate-600">
                  P10: {simResult?.cityEtaP10.toFixed(1) ?? "—"}m · P99:{" "}
                  {simResult?.cityEtaP99.toFixed(1) ?? "—"}m
                </span>
              </div>
              <div className="h-52 w-full rounded border border-slate-200 bg-white p-1">
                {simResult && (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={simResult.etaHistogram.slice(0, 32)}
                      margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: "#475569", fontSize: 10 }}
                        interval={3}
                      />
                      <YAxis
                        tick={{ fill: "#475569", fontSize: 10 }}
                        unit="%"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#FFFFFF",
                          borderColor: "#94A3B8",
                          color: "#0F172A",
                          fontSize: "11px",
                        }}
                      />
                      <ReferenceLine
                        x="15m"
                        stroke="#DC2626"
                        strokeDasharray="4 4"
                        label={{ value: "SLA 15m", fill: "#DC2626", fontSize: 10 }}
                      />
                      <Bar dataKey="sharePct" name="Order Share %" radius={[3, 3, 0, 0]}>
                        {simResult.etaHistogram.slice(0, 32).map((entry) => (
                          <Cell
                            key={entry.minuteBin}
                            fill={entry.minuteBin >= 15 ? "#E11D48" : "#059669"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="max-h-56 overflow-auto rounded-lg border border-slate-300 bg-white">
              <table className="w-full text-left font-mono text-[11px]">
                <thead className="sticky top-0 bg-slate-100 text-slate-700 border-b border-slate-300">
                  <tr>
                    <th className="px-2.5 py-2">Zone</th>
                    <th className="px-2 py-2">Riders</th>
                    <th className="px-2 py-2">Demand</th>
                    <th className="px-2 py-2">Breach %</th>
                    <th className="px-2 py-2">P50 / P90</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-900">
                  {displayZones.map((z) => {
                    const comp = rebalancePlan?.zoneComparisons.find(
                      (c) => c.zoneId === z.zoneId
                    );
                    return (
                      <tr
                        key={z.zoneId}
                        onClick={() => setSelectedZoneId(z.zoneId)}
                        className={`cursor-pointer even:bg-slate-50/70 hover:bg-sky-50/50 ${
                          activeZone?.zoneId === z.zoneId ? "bg-sky-50/80" : ""
                        }`}
                      >
                        <td className="px-2.5 py-1.5">
                          <span className="font-semibold text-sky-800">{z.zoneId}</span>{" "}
                          <span className="text-slate-700">{z.zoneName.split(" ")[0]}</span>
                        </td>
                        <td className="px-2.5 py-1.5">
                          {z.activeRiders}
                          {comp && comp.riderDelta !== 0 && (
                            <span
                              className={`ml-1 ${
                                comp.riderDelta > 0 ? "text-emerald-700" : "text-amber-700"
                              }`}
                            >
                              ({comp.riderDelta > 0 ? `+${comp.riderDelta}` : comp.riderDelta})
                            </span>
                          )}
                        </td>
                        <td className="px-2.5 py-1.5 text-slate-700">{z.demandRate.toFixed(0)}</td>
                        <td
                          className="px-2.5 py-1.5 font-semibold"
                          style={{ color: riskColor(z.breachProb) }}
                        >
                          {(z.breachProb * 100).toFixed(1)}%
                        </td>
                        <td className="px-2.5 py-1.5 text-slate-700">
                          {z.etaP50.toFixed(1)}m / {z.etaP90.toFixed(1)}m
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
