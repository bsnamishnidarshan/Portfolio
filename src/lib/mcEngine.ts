import {
  CITY_TOPOLOGIES,
  CityKey,
  CityTopology,
  ZoneBlueprint,
  diurnalDemandMultiplier,
} from "../data/city_topologies";

export type ShockProfile = "uniform" | "cbd_hotspot";

export interface SimulationRequest {
  city: CityKey;
  numPaths: number;
  rainSeverity: number;
  surgeMultiplier: number;
  riderDropout: number;
  hourOfDay: number;
  slaThresholdMin: number;
  seed: number;
  shockProfile: ShockProfile;
  riderOverrides?: number[];
}

export interface ZoneSimulationResult {
  zoneId: string;
  zoneName: string;
  tier: ZoneBlueprint["tier"];
  lat: number;
  lon: number;
  xKm: number;
  yKm: number;
  activeRiders: number;
  baseRiders: number;
  demandRate: number;
  breachProb: number;
  etaP10: number;
  etaP50: number;
  etaP90: number;
  etaP99: number;
  etaMean: number;
  var95: number;
  riderUtilization: number;
}

export interface EtaHistogramBin {
  minuteBin: number;
  label: string;
  count: number;
  sharePct: number;
}

export interface SimulationResult {
  engineUsed: "browser_web_worker" | "live_fastapi";
  city: CityKey;
  numPaths: number;
  durationMs: number;
  cityBreachProb: number;
  cityEtaP10: number;
  cityEtaP50: number;
  cityEtaP90: number;
  cityEtaP99: number;
  cityEtaMean: number;
  cityVar95: number;
  totalOrdersSimulated: number;
  zones: ZoneSimulationResult[];
  etaHistogram: EtaHistogramBin[];
}

export interface RiderMove {
  fromZoneId: string;
  fromZoneName: string;
  toZoneId: string;
  toZoneName: string;
  ridersMoved: number;
  travelTimeMin: number;
}

export interface ZoneRebalanceComparison {
  zoneId: string;
  zoneName: string;
  tier: ZoneBlueprint["tier"];
  demandRate: number;
  beforeRiders: number;
  afterRiders: number;
  riderDelta: number;
  beforeBreachProb: number;
  afterBreachProb: number;
  breachProbDelta: number;
  beforeExpectedBreaches: number;
  afterExpectedBreaches: number;
}

export interface RebalancePlanResult {
  solverMode: "browser_crn_greedy_lp" | "live_highs_milp";
  solveTimeMs: number;
  maxMovesBudget: number;
  totalRidersMoved: number;
  totalRidersConserved: number;
  beforeBreachProb: number;
  afterBreachProb: number;
  slaReductionPct: number;
  beforeExpectedBreaches: number;
  afterExpectedBreaches: number;
  ordersSavedPerHr: number;
  moves: RiderMove[];
  zoneComparisons: ZoneRebalanceComparison[];
  afterSimulation: SimulationResult;
}

// Physical constants mirrored verbatim from QuickSim/backend/app/sim_core/distributions.py
const HORIZON_MINUTES = 60.0;
const SUB_INTERVALS = 4;
const INTRA_HOUR_WEIGHTS = [0.82, 1.18, 1.14, 0.86];
const PREP_GAMMA_SHAPE = 3.2;
const PREP_GAMMA_BASE_SCALE = 0.92;
const ROAD_WINDING_FACTOR = 1.35;
const HANDOVER_FIXED_MIN = 0.8;
const RETURN_TRIP_RATIO = 0.85;
const HIST_NUM_BINS = 240;
const HIST_BIN_WIDTH_MIN = 0.25;
const MAX_RIDERS_CAP = 128;
const MAX_PICKERS_CAP = 32;
const MAX_ORDERS_PER_ZONE_PATH = 512;

const INV_32 = 1.0 / 4294967296.0;

class FastPathRng {
  private state: number;

  constructor(seed: number) {
    this.state = seed | 0;
  }

  private nextU32(): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  }

  uniform(): number {
    return (this.nextU32() + 0.5) * INV_32;
  }

  normal(): number {
    const u1 = this.uniform();
    const u2 = this.uniform();
    return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(6.283185307179586 * u2);
  }

  gamma(shape: number, scale: number): number {
    const d = shape - 1.0 / 3.0;
    const c = 1.0 / Math.sqrt(9.0 * d);
    for (;;) {
      const x = this.normal();
      let v = 1.0 + c * x;
      if (v <= 0.0) continue;
      v = v * v * v;
      const u = this.uniform();
      if (u < 1.0 - 0.0331 * x * x * x * x) {
        return d * v * scale;
      }
      if (Math.log(u) < 0.5 * x * x + d * (1.0 - v + Math.log(v))) {
        return d * v * scale;
      }
    }
  }

  poisson(lam: number): number {
    if (lam <= 0.0) return 0;
    if (lam < 30.0) {
      const limit = Math.exp(-lam);
      let k = 0;
      let p = 1.0;
      while (p > limit) {
        k += 1;
        p *= this.uniform();
      }
      return k - 1;
    }
    const slam = Math.sqrt(lam);
    const loglam = Math.log(lam);
    const b = 0.931 + 2.53 * slam;
    const a = -0.059 + 0.02483 * b;
    const invalpha = 1.1239 + 1.1328 / (b - 3.4);
    const vr = 0.9277 - 3.6224 / (b - 2.0);
    for (;;) {
      const u = this.uniform() - 0.5;
      const v = this.uniform();
      const us = 0.5 - Math.abs(u);
      const k = Math.floor((2.0 * a / us + b) * u + lam + 0.43);
      if (k < 0) continue;
      if (us >= 0.07 && v <= vr) return k;
      if (us < 0.013 && v > us) continue;
      if (
        Math.log(v) + Math.log(invalpha) - Math.log(a / (us * us) + b) <=
        -lam + k * loglam - lgammaInt(k + 1)
      ) {
        return k;
      }
    }
  }
}

function lgammaInt(n: number): number {
  // Stirling / exact small values for log((n-1)!)
  if (n <= 1) return 0.0;
  if (n < 12) {
    let acc = 0.0;
    for (let i = 2; i < n; i++) acc += Math.log(i);
    return acc;
  }
  const x = n - 1;
  return (x + 0.5) * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI) + 1 / (12 * x);
}

function makePathRng(seed: number, pathIdx: number): FastPathRng {
  let h = (Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul((pathIdx + 1) | 0, 0x85ebca77)) | 0;
  h = Math.imul(h ^ (h >>> 16), 0x27d4eb2d);
  h = h ^ (h >>> 15);
  return new FastPathRng(h);
}

export function computeEffectiveZoneRates(
  topology: CityTopology,
  req: SimulationRequest
): {
  effectiveLambda: Float64Array;
  effectiveRiders: Int32Array;
  effectiveBaseSpeed: Float64Array;
  prepScale: number;
} {
  const n = topology.zones.length;
  const diurnal = diurnalDemandMultiplier(req.hourOfDay);
  const effectiveLambda = new Float64Array(n);
  const effectiveRiders = new Int32Array(n);
  const effectiveBaseSpeed = new Float64Array(n);

  let surgeSum = 0;
  for (let i = 0; i < n; i++) {
    const z = topology.zones[i];
    const ridersRaw = req.riderOverrides ? req.riderOverrides[i] : z.baseRiders;
    let surge = req.surgeMultiplier;
    let rain = req.rainSeverity;
    let dropout = req.riderDropout;

    if (req.shockProfile === "cbd_hotspot") {
      if (z.tier.includes("CBD") || z.tier.includes("Tech")) {
        surge = req.surgeMultiplier;
        rain = req.rainSeverity;
        dropout = req.riderDropout;
      } else if (z.tier.includes("Residential")) {
        surge = 1.0 + 0.3 * (req.surgeMultiplier - 1.0);
        rain = 0.45 * req.rainSeverity;
        dropout = 0.35 * req.riderDropout;
      } else {
        surge = req.surgeMultiplier >= 1.0 ? 0.9 : req.surgeMultiplier;
        rain = 0.2 * req.rainSeverity;
        dropout = 0.0;
      }
    }

    surgeSum += surge;
    const rainDemandLift = 1.0 + 0.18 * rain;
    effectiveLambda[i] = z.baseDemandPerHr * diurnal * surge * rainDemandLift;
    effectiveRiders[i] = Math.max(1, Math.round(ridersRaw * (1.0 - dropout)));
    const rainSpeedPenalty = 1.0 + 0.45 * rain;
    effectiveBaseSpeed[i] = z.baseSpeedKmh / (z.congestionFactor * rainSpeedPenalty);
  }

  const meanSurge = surgeSum / Math.max(1, n);
  const prepScale = PREP_GAMMA_BASE_SCALE * (1.0 + 0.16 * Math.max(0.0, meanSurge - 1.0));
  return { effectiveLambda, effectiveRiders, effectiveBaseSpeed, prepScale };
}

function percentilesFromHistogram(hist: Float64Array): {
  p10: number;
  p50: number;
  p90: number;
  p99: number;
  var95: number;
} {
  let total = 0.0;
  for (let i = 0; i < hist.length; i++) total += hist[i];
  if (total <= 0.0) {
    return { p10: 0, p50: 0, p90: 0, p99: 0, var95: 0 };
  }

  const cdf = new Float64Array(hist.length);
  let run = 0;
  for (let i = 0; i < hist.length; i++) {
    run += hist[i];
    cdf[i] = run / total;
  }

  const quantile = (q: number): number => {
    let idx = 0;
    while (idx < cdf.length - 1 && cdf[idx] < q) idx++;
    const prev = idx > 0 ? cdf[idx - 1] : 0.0;
    const curr = cdf[idx];
    const frac = (q - prev) / Math.max(curr - prev, 1e-12);
    const val = (idx + Math.max(0.0, Math.min(1.0, frac))) * HIST_BIN_WIDTH_MIN;
    return Number(val.toFixed(3));
  };

  return {
    p10: quantile(0.1),
    p50: quantile(0.5),
    p90: quantile(0.9),
    p99: quantile(0.99),
    var95: quantile(0.95),
  };
}

function buildCompactHistogram(cityHist: Float64Array, totalOrders: number): EtaHistogramBin[] {
  // Group 0.25-min bins into 1.0-min buckets from 0..34 min (plus 35+ tail) for crisp charts
  const out: EtaHistogramBin[] = [];
  const maxMin = 35;
  for (let m = 0; m < maxMin; m++) {
    let count = 0;
    for (let sub = 0; sub < 4; sub++) {
      count += cityHist[m * 4 + sub];
    }
    out.push({
      minuteBin: m,
      label: `${m}m`,
      count: Math.round(count),
      sharePct: Number(((count / Math.max(1, totalOrders)) * 100).toFixed(2)),
    });
  }
  let tail = 0;
  for (let idx = maxMin * 4; idx < HIST_NUM_BINS; idx++) {
    tail += cityHist[idx];
  }
  out.push({
    minuteBin: maxMin,
    label: `${maxMin}m+`,
    count: Math.round(tail),
    sharePct: Number(((tail / Math.max(1, totalOrders)) * 100).toFixed(2)),
  });
  return out;
}

export function runSimulation(
  req: SimulationRequest,
  onProgress?: (completed: number, total: number, interimBreachProb: number) => void
): SimulationResult {
  const t0 = performance.now();
  const topology = CITY_TOPOLOGIES[req.city];
  const nZones = topology.zones.length;
  const { effectiveLambda, effectiveRiders, effectiveBaseSpeed, prepScale } =
    computeEffectiveZoneRates(topology, req);

  const trafficSigma = 0.14 + 0.12 * req.rainSeverity;
  const subDuration = HORIZON_MINUTES / SUB_INTERVALS;
  const numPaths = Math.max(100, Math.min(25_000, Math.trunc(req.numPaths)));

  const zoneHist = Array.from({ length: nZones }, () => new Float64Array(HIST_NUM_BINS));
  const zoneOrders = new Float64Array(nZones);
  const zoneBreaches = new Float64Array(nZones);
  const zoneEtaSum = new Float64Array(nZones);
  const zoneBusySum = new Float64Array(nZones);

  const riderFree = new Float64Array(MAX_RIDERS_CAP);
  const pickerFree = new Float64Array(MAX_PICKERS_CAP);
  const arrivals = new Float64Array(MAX_ORDERS_PER_ZONE_PATH);

  const progressInterval = Math.max(250, Math.floor(numPaths / 10));

  for (let p = 0; p < numPaths; p++) {
    const rng = makePathRng(req.seed, p);
    const zTraffic = rng.normal();
    const xiTraffic = Math.exp(trafficSigma * zTraffic);

    for (let z = 0; z < nZones; z++) {
      const zSpec = topology.zones[z];
      const nRiders = Math.min(MAX_RIDERS_CAP, effectiveRiders[z]);
      const nPickers = Math.min(MAX_PICKERS_CAP, zSpec.basePickers);

      for (let ri = 0; ri < nRiders; ri++) riderFree[ri] = 0.0;
      for (let pi = 0; pi < nPickers; pi++) pickerFree[pi] = 0.0;

      const zoneSpeed = effectiveBaseSpeed[z] / xiTraffic;
      const zoneRad = zSpec.radiusKm;
      const lamHr = effectiveLambda[z];

      let nArr = 0;
      for (let bIdx = 0; bIdx < SUB_INTERVALS; bIdx++) {
        const lamBucket = (lamHr / SUB_INTERVALS) * INTRA_HOUR_WEIGHTS[bIdx];
        const k = rng.poisson(lamBucket);
        const tStart = bIdx * subDuration;
        for (let i = 0; i < k; i++) {
          const u = rng.uniform();
          if (nArr < MAX_ORDERS_PER_ZONE_PATH) {
            arrivals[nArr] = tStart + u * subDuration;
            nArr += 1;
          }
        }
      }

      // Insertion sort arrivals
      for (let i = 1; i < nArr; i++) {
        const key = arrivals[i];
        let j = i - 1;
        while (j >= 0 && arrivals[j] > key) {
          arrivals[j + 1] = arrivals[j];
          j -= 1;
        }
        arrivals[j + 1] = key;
      }

      let localBreaches = 0;
      let localEtaSum = 0.0;
      let localBusySum = 0.0;
      const zHist = zoneHist[z];

      for (let oi = 0; oi < nArr; oi++) {
        const tArr = arrivals[oi];

        let pIdx = 0;
        let minP = pickerFree[0];
        for (let pi = 1; pi < nPickers; pi++) {
          if (pickerFree[pi] < minP) {
            minP = pickerFree[pi];
            pIdx = pi;
          }
        }
        const prepStart = tArr > minP ? tArr : minP;
        const prepTime = rng.gamma(PREP_GAMMA_SHAPE, prepScale);
        const readyTime = prepStart + prepTime;
        pickerFree[pIdx] = readyTime;

        let rIdx = 0;
        let minR = riderFree[0];
        for (let ri = 1; ri < nRiders; ri++) {
          if (riderFree[ri] < minR) {
            minR = riderFree[ri];
            rIdx = ri;
          }
        }
        const dispatchTime = readyTime > minR ? readyTime : minR;

        const uDist = rng.uniform();
        const dist = (0.35 + 0.65 * uDist) * zoneRad * ROAD_WINDING_FACTOR;
        const zMicro = rng.normal();
        const microJitter = Math.exp(0.15 * zMicro);

        const outMin = (dist / zoneSpeed) * 60.0 * microJitter + HANDOVER_FIXED_MIN;
        const retMin = RETURN_TRIP_RATIO * outMin;
        riderFree[rIdx] = dispatchTime + outMin + retMin;

        const eta = dispatchTime - tArr + outMin;
        localEtaSum += eta;
        localBusySum += outMin + retMin;
        if (eta > req.slaThresholdMin) {
          localBreaches += 1;
        }

        let b = Math.floor(eta / HIST_BIN_WIDTH_MIN);
        if (b < 0) b = 0;
        else if (b >= HIST_NUM_BINS) b = HIST_NUM_BINS - 1;
        zHist[b] += 1.0;
      }

      zoneOrders[z] += nArr;
      zoneBreaches[z] += localBreaches;
      zoneEtaSum[z] += localEtaSum;
      zoneBusySum[z] += localBusySum;
    }

    if (onProgress && ((p + 1) % progressInterval === 0 || p + 1 === numPaths)) {
      let curOrders = 0;
      let curBreaches = 0;
      for (let z = 0; z < nZones; z++) {
        curOrders += zoneOrders[z];
        curBreaches += zoneBreaches[z];
      }
      onProgress(p + 1, numPaths, Number((curBreaches / Math.max(1, curOrders)).toFixed(5)));
    }
  }

  const cityHist = new Float64Array(HIST_NUM_BINS);
  let totalOrders = 0;
  let totalBreaches = 0;
  let totalEtaSum = 0;

  const zones: ZoneSimulationResult[] = topology.zones.map((zSpec, z) => {
    const orders = zoneOrders[z];
    const breaches = zoneBreaches[z];
    const nRiders = effectiveRiders[z];
    totalOrders += orders;
    totalBreaches += breaches;
    totalEtaSum += zoneEtaSum[z];

    const zHist = zoneHist[z];
    for (let b = 0; b < HIST_NUM_BINS; b++) cityHist[b] += zHist[b];

    const q = percentilesFromHistogram(zHist);
    const util = Math.min(
      1.0,
      zoneBusySum[z] / Math.max(1.0, numPaths * nRiders * HORIZON_MINUTES)
    );
    return {
      zoneId: zSpec.zoneId,
      zoneName: zSpec.name,
      tier: zSpec.tier,
      lat: zSpec.lat,
      lon: zSpec.lon,
      xKm: zSpec.xKm,
      yKm: zSpec.yKm,
      activeRiders: nRiders,
      baseRiders: req.riderOverrides ? req.riderOverrides[z] : zSpec.baseRiders,
      demandRate: Number(effectiveLambda[z].toFixed(3)),
      breachProb: Number((breaches / Math.max(1, orders)).toFixed(5)),
      etaP10: q.p10,
      etaP50: q.p50,
      etaP90: q.p90,
      etaP99: q.p99,
      etaMean: Number((zoneEtaSum[z] / Math.max(1, orders)).toFixed(3)),
      var95: q.var95,
      riderUtilization: Number(util.toFixed(4)),
    };
  });

  const cQ = percentilesFromHistogram(cityHist);
  const durationMs = Number((performance.now() - t0).toFixed(2));

  return {
    engineUsed: "browser_web_worker",
    city: req.city,
    numPaths,
    durationMs,
    cityBreachProb: Number((totalBreaches / Math.max(1, totalOrders)).toFixed(5)),
    cityEtaP10: cQ.p10,
    cityEtaP50: cQ.p50,
    cityEtaP90: cQ.p90,
    cityEtaP99: cQ.p99,
    cityEtaMean: Number((totalEtaSum / Math.max(1, totalOrders)).toFixed(3)),
    cityVar95: cQ.var95,
    totalOrdersSimulated: Math.round(totalOrders),
    zones,
    etaHistogram: buildCompactHistogram(cityHist, totalOrders),
  };
}

function evaluateSingleZoneCurve(
  topology: CityTopology,
  zoneIdx: number,
  candidateRiders: number[],
  req: SimulationRequest,
  nPaths = 180
): number[] {
  const { effectiveLambda, effectiveBaseSpeed, prepScale } = computeEffectiveZoneRates(
    topology,
    req
  );
  const zSpec = topology.zones[zoneIdx];
  const lamHr = effectiveLambda[zoneIdx];
  const baseSpeed = effectiveBaseSpeed[zoneIdx];
  const trafficSigma = 0.14 + 0.12 * req.rainSeverity;
  const subDuration = HORIZON_MINUTES / SUB_INTERVALS;
  const nPickers = Math.min(MAX_PICKERS_CAP, zSpec.basePickers);

  let dropRate = req.riderDropout;
  if (req.shockProfile === "cbd_hotspot") {
    if (zSpec.tier.includes("CBD") || zSpec.tier.includes("Tech")) {
      dropRate = req.riderDropout;
    } else if (zSpec.tier.includes("Residential")) {
      dropRate = 0.35 * req.riderDropout;
    } else {
      dropRate = 0.0;
    }
  }

  const riderFree = new Float64Array(MAX_RIDERS_CAP);
  const pickerFree = new Float64Array(MAX_PICKERS_CAP);
  const arrivals = new Float64Array(MAX_ORDERS_PER_ZONE_PATH);

  const probs: number[] = [];
  for (const rRaw of candidateRiders) {
    const nRiders = Math.min(MAX_RIDERS_CAP, Math.max(1, Math.round(rRaw * (1.0 - dropRate))));
    let totOrders = 0;
    let totBreaches = 0;

    for (let p = 0; p < nPaths; p++) {
      // Common Random Numbers (CRN) across candidate rider counts
      const rng = makePathRng(req.seed + zoneIdx * 101, p);
      const zTraffic = rng.normal();
      const xiTraffic = Math.exp(trafficSigma * zTraffic);
      const zoneSpeed = baseSpeed / xiTraffic;

      for (let ri = 0; ri < nRiders; ri++) riderFree[ri] = 0.0;
      for (let pi = 0; pi < nPickers; pi++) pickerFree[pi] = 0.0;

      let nArr = 0;
      for (let bIdx = 0; bIdx < SUB_INTERVALS; bIdx++) {
        const lamBucket = (lamHr / SUB_INTERVALS) * INTRA_HOUR_WEIGHTS[bIdx];
        const k = rng.poisson(lamBucket);
        const tStart = bIdx * subDuration;
        for (let i = 0; i < k; i++) {
          const u = rng.uniform();
          if (nArr < MAX_ORDERS_PER_ZONE_PATH) {
            arrivals[nArr] = tStart + u * subDuration;
            nArr += 1;
          }
        }
      }
      for (let i = 1; i < nArr; i++) {
        const key = arrivals[i];
        let j = i - 1;
        while (j >= 0 && arrivals[j] > key) {
          arrivals[j + 1] = arrivals[j];
          j -= 1;
        }
        arrivals[j + 1] = key;
      }

      for (let oi = 0; oi < nArr; oi++) {
        const tArr = arrivals[oi];
        let pIdx = 0;
        let minP = pickerFree[0];
        for (let pi = 1; pi < nPickers; pi++) {
          if (pickerFree[pi] < minP) {
            minP = pickerFree[pi];
            pIdx = pi;
          }
        }
        const prepStart = tArr > minP ? tArr : minP;
        const readyTime = prepStart + rng.gamma(PREP_GAMMA_SHAPE, prepScale);
        pickerFree[pIdx] = readyTime;

        let rIdx = 0;
        let minR = riderFree[0];
        for (let ri = 1; ri < nRiders; ri++) {
          if (riderFree[ri] < minR) {
            minR = riderFree[ri];
            rIdx = ri;
          }
        }
        const dispatchTime = readyTime > minR ? readyTime : minR;
        const dist = (0.35 + 0.65 * rng.uniform()) * zSpec.radiusKm * ROAD_WINDING_FACTOR;
        const microJitter = Math.exp(0.15 * rng.normal());
        const outMin = (dist / zoneSpeed) * 60.0 * microJitter + HANDOVER_FIXED_MIN;
        riderFree[rIdx] = dispatchTime + outMin * (1.0 + RETURN_TRIP_RATIO);

        const eta = dispatchTime - tArr + outMin;
        totOrders += 1;
        if (eta > req.slaThresholdMin) totBreaches += 1;
      }
    }

    const prob = totBreaches / Math.max(1, totOrders);
    // Enforce monotone non-increasing curve
    probs.push(probs.length > 0 ? Math.min(probs[probs.length - 1], prob) : prob);
  }
  return probs;
}

export function optimizeFleetRebalance(
  req: SimulationRequest,
  maxMoves = 24,
  minZoneRiders = 6,
  maxRelocationMin = 45.0
): RebalancePlanResult {
  const t0 = performance.now();
  const topology = CITY_TOPOLOGIES[req.city];
  const n = topology.zones.length;
  const { effectiveLambda } = computeEffectiveZoneRates(topology, req);

  const origRiders = topology.zones.map((z) => z.baseRiders);
  const currentRiders = [...origRiders];

  const zoneCandidates: number[][] = [];
  const zoneCurves: number[][] = [];
  for (let z = 0; z < n; z++) {
    const lo = Math.min(origRiders[z], minZoneRiders);
    const hi = Math.max(origRiders[z], topology.zones[z].maxRiders);
    const cands: number[] = [];
    for (let r = lo; r <= hi; r++) cands.push(r);
    zoneCandidates.push(cands);
    zoneCurves.push(evaluateSingleZoneCurve(topology, z, cands, req, 160));
  }

  const curveCost = (z: number, r: number): number => {
    const idx = zoneCandidates[z].indexOf(r);
    const prob = zoneCurves[z][Math.max(0, idx)];
    return effectiveLambda[z] * prob;
  };

  // Marginal steepest-descent swap optimizer (exact flow conservation + capacity + relocation time)
  const moveMatrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  let movesUsed = 0;

  while (movesUsed < maxMoves) {
    let bestGain = 1e-4;
    let bestSrc = -1;
    let bestDst = -1;

    for (let src = 0; src < n; src++) {
      if (currentRiders[src] <= zoneCandidates[src][0]) continue;
      const srcPenalty =
        curveCost(src, currentRiders[src] - 1) - curveCost(src, currentRiders[src]);

      for (let dst = 0; dst < n; dst++) {
        if (src === dst) continue;
        if (currentRiders[dst] >= topology.zones[dst].maxRiders) continue;
        const tt = topology.travelTimeMin[src][dst];
        if (tt > maxRelocationMin) continue;

        const dstBenefit =
          curveCost(dst, currentRiders[dst]) - curveCost(dst, currentRiders[dst] + 1);
        const tieBreaker = 0.005 * (tt / 10.0);
        const netGain = dstBenefit - srcPenalty - tieBreaker;
        if (netGain > bestGain) {
          bestGain = netGain;
          bestSrc = src;
          bestDst = dst;
        }
      }
    }

    if (bestSrc === -1 || bestDst === -1) break;
    currentRiders[bestSrc] -= 1;
    currentRiders[bestDst] += 1;
    moveMatrix[bestSrc][bestDst] += 1;
    movesUsed += 1;
  }

  // Verify before & after with full MC simulation at requested paths (capped cleanly for fast UX)
  const verifyPaths = Math.min(req.numPaths, 5000);
  const beforeSim = runSimulation({ ...req, numPaths: verifyPaths, riderOverrides: origRiders });
  const afterSim = runSimulation({ ...req, numPaths: verifyPaths, riderOverrides: currentRiders });

  let beforeExpTotal = 0;
  let afterExpTotal = 0;
  let totalLam = 0;

  const zoneComparisons: ZoneRebalanceComparison[] = topology.zones.map((z, idx) => {
    const lam = effectiveLambda[idx];
    const bProb = beforeSim.zones[idx].breachProb;
    const aProb = afterSim.zones[idx].breachProb;
    const bExp = lam * bProb;
    const aExp = lam * aProb;
    totalLam += lam;
    beforeExpTotal += bExp;
    afterExpTotal += aExp;
    return {
      zoneId: z.zoneId,
      zoneName: z.name,
      tier: z.tier,
      demandRate: Number(lam.toFixed(2)),
      beforeRiders: origRiders[idx],
      afterRiders: currentRiders[idx],
      riderDelta: currentRiders[idx] - origRiders[idx],
      beforeBreachProb: bProb,
      afterBreachProb: aProb,
      breachProbDelta: Number((aProb - bProb).toFixed(5)),
      beforeExpectedBreaches: Number(bExp.toFixed(3)),
      afterExpectedBreaches: Number(aExp.toFixed(3)),
    };
  });

  const moves: RiderMove[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (moveMatrix[i][j] > 0) {
        moves.push({
          fromZoneId: topology.zones[i].zoneId,
          fromZoneName: topology.zones[i].name,
          toZoneId: topology.zones[j].zoneId,
          toZoneName: topology.zones[j].name,
          ridersMoved: moveMatrix[i][j],
          travelTimeMin: topology.travelTimeMin[i][j],
        });
      }
    }
  }
  moves.sort((a, b) => b.ridersMoved - a.ridersMoved);

  const beforeProb = beforeExpTotal / Math.max(1e-6, totalLam);
  const afterProb = afterExpTotal / Math.max(1e-6, totalLam);
  const reductionPct =
    beforeExpTotal > 1e-9 ? ((beforeExpTotal - afterExpTotal) / beforeExpTotal) * 100.0 : 0.0;

  return {
    solverMode: "browser_crn_greedy_lp",
    solveTimeMs: Number((performance.now() - t0).toFixed(2)),
    maxMovesBudget: maxMoves,
    totalRidersMoved: movesUsed,
    totalRidersConserved: currentRiders.reduce((a, b) => a + b, 0),
    beforeBreachProb: Number(beforeProb.toFixed(5)),
    afterBreachProb: Number(afterProb.toFixed(5)),
    slaReductionPct: Number(reductionPct.toFixed(2)),
    beforeExpectedBreaches: Number(beforeExpTotal.toFixed(2)),
    afterExpectedBreaches: Number(afterExpTotal.toFixed(2)),
    ordersSavedPerHr: Number(Math.max(0, beforeExpTotal - afterExpTotal).toFixed(2)),
    moves,
    zoneComparisons,
    afterSimulation: afterSim,
  };
}
